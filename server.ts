import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { z } from 'zod';
import {
  awardLoyaltyForOrder,
  canTransitionOrder,
  canTransitionReservation,
  computeBusinessAnalytics,
  createKitchenTicketsForOrder,
  deductStockForOrder,
  getDb,
  hasReservationConflict,
  logAudit,
  postBalancedJournal,
  resetDemoDb,
  saveDb,
  uid,
} from './server/db.ts';
import { generateIntelligenceReport } from './server/gemini.ts';
import type { Order, Role } from './src/shared/types.ts';

dotenv.config();

const app = express();
app.use(express.json({ limit: '5mb' }));

// Simple demo session token store (in production replace with signed JWT/HTTP-only session)
const sessions = new Map<string, { id: string; name: string; email: string; role: Role; branchId?: string; customerId?: string }>();

function getActor(req: express.Request) {
  const token = req.headers.authorization?.replace('Bearer ', '').trim();
  if (token && sessions.has(token)) return sessions.get(token)!;
  return { id: 'guest', name: 'Guest Visitor', email: 'guest@local', role: 'customer' as Role };
}

function requireStaff(req: express.Request, res: express.Response, next: express.NextFunction) {
  const actor = getActor(req);
  if (actor.role === 'customer') {
    return res.status(403).json({ error: 'Vui lòng đăng nhập tài khoản quản trị Malay House 360.' });
  }
  next();
}

// ==========================================
// 1. PUBLIC BOOTSTRAP & READ ENDPOINTS
// ==========================================
app.get('/api/bootstrap', (_req, res) => {
  const db = getDb();
  res.json({
    cms: db.cms,
    branches: db.branches,
    categories: db.categories,
    menuItems: db.menuItems,
    eventPackages: db.eventPackages,
    promotions: db.promotions.filter((p) => p.isActive),
    culturalRegions: db.culturalRegions,
    journalArticles: db.journalArticles,
    tablesPublic: db.tables.map((t) => ({
      id: t.id,
      branchId: t.branchId,
      code: t.code,
      floor: t.floor,
      zone: t.zone,
      capacity: t.capacity,
      status: t.status,
      qrCode: t.qrCode,
    })),
    demoNote: db.demoNote,
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ==========================================
// 2. AUTH & DEMO ROLE ACCESS
// ==========================================
app.post('/api/auth/demo-login', (req, res) => {
  const schema = z.object({
    role: z.enum([
      'owner',
      'general_manager',
      'branch_manager',
      'accountant',
      'cashier',
      'chef',
      'waiter',
      'warehouse_staff',
      'marketing',
      'consulting_partner',
      'platform_admin',
      'customer',
    ]),
    name: z.string().min(1).max(80).optional(),
    customerId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dữ liệu đăng nhập không hợp lệ.' });

  const db = getDb();
  const token = uid('sess');
  const cust = parsed.data.role === 'customer' ? db.customers.find((c) => c.id === (parsed.data.customerId || 'cust-1')) || db.customers[0] : undefined;
  const user = {
    id: cust ? cust.id : uid('usr'),
    name: parsed.data.name || (cust ? cust.fullName : `Malay House ${parsed.data.role.replace('_', ' ')} (Demo)`),
    email: cust ? cust.email : `${parsed.data.role}@demo.malayhouse.local`,
    role: parsed.data.role as Role,
    branchId: 'br-q1',
    customerId: cust?.id,
  };
  sessions.set(token, user);
  logAudit(db, user.name, user.role, 'DEMO_LOGIN', 'AUTH', user.id, `Đăng nhập chế độ Demo vai trò ${user.role}`);
  saveDb(db);
  res.json({ token, user, customer: cust });
});

app.post('/api/auth/logout', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '').trim();
  if (token) sessions.delete(token);
  res.json({ ok: true });
});

app.get('/api/customer/me', (req, res) => {
  const db = getDb();
  const actor = getActor(req);
  const custId = actor.customerId || String(req.query.customerId || 'cust-1');
  const customer = db.customers.find((c) => c.id === custId);
  if (!customer) return res.status(404).json({ error: 'Không tìm thấy hồ sơ thành viên.' });
  res.json({
    customer,
    orders: db.orders.filter((o) => o.customerId === customer.id).slice(0, 20),
    reservations: db.reservations.filter((r) => r.customerId === customer.id || r.customerPhone === customer.phone),
    loyaltyTransactions: db.loyaltyTransactions.filter((t) => t.customerId === customer.id),
    giftCards: db.giftCards,
    promotions: db.promotions.filter((p) => p.isActive),
  });
});

// ==========================================
// 3. SMART RESERVATIONS (TRANSACTIONAL DOUBLE-BOOKING CHECK)
// ==========================================
app.get('/api/reservations/availability', (req, res) => {
  const db = getDb();
  const branchId = String(req.query.branchId || 'br-q1');
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));
  const partySize = Number(req.query.partySize || 2);
  const zone = String(req.query.zone || 'any');

  const slots = ['11:00', '11:30', '12:00', '12:30', '13:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30'];
  const candidateTables = db.tables.filter(
    (t) => t.branchId === branchId && t.capacity >= partySize && (zone === 'any' || t.zone === zone) && t.status !== 'unavailable'
  );

  const result = slots.map((time) => {
    const freeTables = candidateTables.filter(
      (t) => !hasReservationConflict(db, { branchId, date, time, durationMin: 90, tableId: t.id })
    );
    return {
      time,
      available: freeTables.length > 0,
      freeTableCount: freeTables.length,
    };
  });
  res.json({ branchId, date, partySize, zone, slots: result });
});

app.get('/api/reservations/lookup', (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ reservations: [] });
  const matches = db.reservations.filter(
    (r) => r.code.toLowerCase() === q || r.customerPhone.replace(/\s/g, '').includes(q.replace(/\s/g, ''))
  );
  res.json({ reservations: matches });
});

app.post('/api/reservations', (req, res) => {
  const schema = z.object({
    branchId: z.string(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().regex(/^\d{2}:\d{2}$/),
    partySize: z.number().int().min(1).max(30),
    seatingZone: z.enum(['indoor', 'outdoor', 'vip', 'any']).default('any'),
    customerName: z.string().min(2).max(100),
    customerPhone: z.string().min(7).max(20),
    customerEmail: z.string().email().optional().or(z.literal('')),
    occasion: z.string().max(100).optional(),
    specialRequests: z.string().max(500).optional(),
    customerId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Vui lòng kiểm tra lại thông tin đặt bàn.' });

  const db = getDb();
  const data = parsed.data;
  const candidateTables = db.tables
    .filter(
      (t) =>
        t.branchId === data.branchId &&
        t.capacity >= data.partySize &&
        (data.seatingZone === 'any' || t.zone === data.seatingZone) &&
        t.status !== 'unavailable'
    )
    .sort((a, b) => a.capacity - b.capacity);

  const chosenTable = candidateTables.find(
    (t) => !hasReservationConflict(db, { branchId: data.branchId, date: data.date, time: data.time, durationMin: 90, tableId: t.id })
  );

  if (!chosenTable && candidateTables.length > 0) {
    return res.status(409).json({ error: 'Khung giờ này đã kín bàn phù hợp. Vui lòng chọn giờ khác hoặc khu vực khác.' });
  }

  const reservation = {
    id: uid('res'),
    code: `MHB-${Math.floor(1000 + Math.random() * 9000)}`,
    branchId: data.branchId,
    date: data.date,
    time: data.time,
    durationMin: data.partySize >= 8 ? 120 : 90,
    partySize: data.partySize,
    seatingZone: data.seatingZone,
    tableId: chosenTable?.id,
    status: (data.seatingZone === 'vip' || data.partySize >= 8 ? 'pending' : 'confirmed') as 'pending' | 'confirmed',
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    customerEmail: data.customerEmail || undefined,
    occasion: data.occasion,
    specialRequests: data.specialRequests,
    depositRequired: data.seatingZone === 'vip' ? 1000000 : 0,
    depositPaid: 0,
    customerId: data.customerId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.reservations.unshift(reservation);
  logAudit(db, data.customerName, 'customer', 'CREATE_RESERVATION', 'RESERVATION', reservation.code, `Đặt bàn ${data.date} ${data.time} (${data.partySize} khách)`);
  saveDb(db);
  res.status(201).json({ reservation });
});

app.patch('/api/reservations/:id/status', (req, res) => {
  const schema = z.object({
    status: z.enum(['requested', 'pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no_show']),
    tableId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Trạng thái đặt bàn không hợp lệ.' });

  const db = getDb();
  const r = db.reservations.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'Không tìm thấy lịch đặt bàn.' });

  if (!canTransitionReservation(r.status, parsed.data.status)) {
    return res.status(400).json({ error: `Không thể chuyển từ "${r.status}" sang "${parsed.data.status}".` });
  }

  r.status = parsed.data.status;
  if (parsed.data.tableId) r.tableId = parsed.data.tableId;
  r.updatedAt = new Date().toISOString();

  // Sync table status when seated / completed
  if (r.tableId) {
    const tbl = db.tables.find((t) => t.id === r.tableId);
    if (tbl) {
      if (r.status === 'seated') {
        tbl.status = 'occupied';
        tbl.activeSessionToken = uid('SESS');
      } else if (r.status === 'confirmed' && tbl.status === 'available') {
        tbl.status = 'reserved';
      } else if (r.status === 'completed') {
        tbl.status = 'cleaning';
        tbl.activeSessionToken = undefined;
      }
    }
  }

  const actor = getActor(req);
  logAudit(db, actor.name, actor.role, 'UPDATE_RESERVATION', 'RESERVATION', r.code, `Chuyển trạng thái sang ${r.status}`);
  saveDb(db);
  res.json({ reservation: r });
});

// ==========================================
// 4. UNIFIED ORDERING ENGINE (SERVER-SIDE PRICING + IDEMPOTENCY)
// ==========================================
app.get('/api/orders/track/:orderNumber', (req, res) => {
  const db = getDb();
  const order = db.orders.find((o) => o.orderNumber.toUpperCase() === req.params.orderNumber.toUpperCase() || o.id === req.params.orderNumber);
  if (!order) return res.status(404).json({ error: 'Không tìm thấy mã đơn hàng.' });
  const tickets = db.kitchenTickets.filter((k) => k.orderId === order.id);
  res.json({ order, kitchenTickets: tickets });
});

app.post('/api/orders', (req, res) => {
  const schema = z.object({
    idempotencyKey: z.string().optional(),
    branchId: z.string(),
    channel: z.enum(['website', 'pwa', 'pos', 'qr_table', 'takeaway', 'delivery', 'pre_order', 'catering', 'staff_assisted']),
    tableId: z.string().optional(),
    tableSessionToken: z.string().optional(),
    customerId: z.string().optional(),
    customerName: z.string().min(1).max(100),
    customerPhone: z.string().min(6).max(25),
    deliveryAddress: z.string().max(300).optional(),
    deliveryZone: z.string().max(100).optional(),
    scheduledSlot: z.string().max(50).optional(),
    voucherCode: z.string().max(40).optional(),
    loyaltyPointsToRedeem: z.number().int().min(0).default(0),
    paymentMethod: z.enum(['cash', 'card', 'bank_qr', 'e_wallet', 'corporate_credit', 'gift_card', 'cod']).default('bank_qr'),
    payNow: z.boolean().default(true),
    note: z.string().max(400).optional(),
    items: z
      .array(
        z.object({
          menuItemId: z.string(),
          qty: z.number().int().min(1).max(50),
          variantId: z.string().optional(),
          modifierIds: z.array(z.string()).optional(),
          note: z.string().max(200).optional(),
          participantName: z.string().max(60).optional(),
        })
      )
      .min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dữ liệu đơn hàng không hợp lệ.' });

  const db = getDb();
  const input = parsed.data;

  // Idempotency guard
  if (input.idempotencyKey) {
    const existing = db.orders.find((o) => o.idempotencyKey === input.idempotencyKey);
    if (existing) return res.json({ order: existing, deduplicated: true });
  }

  const branch = db.branches.find((b) => b.id === input.branchId);
  if (!branch) return res.status(400).json({ error: 'Chi nhánh không tồn tại.' });

  // Server-side authoritative pricing calculation
  const orderItems: Order['items'] = [];
  for (const raw of input.items) {
    const product = db.menuItems.find((m) => m.id === raw.menuItemId);
    if (!product || !product.isAvailable) {
      return res.status(400).json({ error: `Món "${product?.name || raw.menuItemId}" hiện không khả dụng.` });
    }
    const variant = raw.variantId ? product.variants.find((v) => v.id === raw.variantId) : product.variants[0];
    const mods = (raw.modifierIds || [])
      .map((mid) => product.modifiers.find((m) => m.id === mid))
      .filter((m): m is NonNullable<typeof m> => !!m);

    const unitPrice = product.price + (variant?.priceDelta || 0) + mods.reduce((s, m) => s + m.priceDelta, 0);
    orderItems.push({
      id: uid('oi'),
      menuItemId: product.id,
      name: product.name,
      unitPrice,
      unitCost: product.cost,
      qty: raw.qty,
      variantName: variant?.name,
      modifiers: mods.map((m) => m.name),
      note: raw.note,
      station: product.station,
      participantName: raw.participantName,
      status: 'pending',
    });
  }

  const subtotal = orderItems.reduce((s, x) => s + x.unitPrice * x.qty, 0);

  if (input.channel === 'delivery' && subtotal < branch.minDeliveryOrder) {
    return res.status(400).json({
      error: `Đơn giao hàng tối thiểu tại chi nhánh này là ${branch.minDeliveryOrder.toLocaleString('vi-VN')}đ.`,
    });
  }

  // Promo voucher check
  let discountAmount = 0;
  let appliedVoucher: string | undefined;
  if (input.voucherCode) {
    const promo = db.promotions.find((p) => p.code.toUpperCase() === input.voucherCode!.toUpperCase() && p.isActive);
    if (!promo) return res.status(400).json({ error: 'Mã ưu đãi không tồn tại hoặc đã hết hạn.' });
    if (subtotal < promo.minOrder) {
      return res.status(400).json({ error: `Mã ${promo.code} áp dụng cho đơn từ ${promo.minOrder.toLocaleString('vi-VN')}đ.` });
    }
    discountAmount = promo.discountType === 'percent' ? Math.round((subtotal * promo.discountValue) / 100) : promo.discountValue;
    promo.usageCount += 1;
    appliedVoucher = promo.code;
  }

  // Loyalty redemption check
  let loyaltyDiscount = 0;
  let redeemedPts = 0;
  if (input.loyaltyPointsToRedeem > 0 && input.customerId) {
    const cust = db.customers.find((c) => c.id === input.customerId);
    if (cust && cust.pointsBalance >= input.loyaltyPointsToRedeem) {
      redeemedPts = input.loyaltyPointsToRedeem;
      loyaltyDiscount = Math.min(subtotal - discountAmount, redeemedPts * 1000);
      cust.pointsBalance -= redeemedPts;
      db.loyaltyTransactions.unshift({
        id: uid('ltx'),
        customerId: cust.id,
        type: 'redeem',
        pointsDelta: -redeemedPts,
        referenceId: 'PENDING',
        note: 'Đổi điểm thanh toán đơn hàng',
        createdAt: new Date().toISOString(),
      });
    }
  }

  const deliveryFee = input.channel === 'delivery' ? branch.baseDeliveryFee : 0;
  const taxable = Math.max(0, subtotal - discountAmount - loyaltyDiscount);
  const taxAmount = Math.round(taxable * 0.08);
  const totalAmount = taxable + deliveryFee + taxAmount;

  const actor = getActor(req);
  const order: Order = {
    id: uid('ord'),
    orderNumber: `MH-${26200 + db.orders.length + 1}`,
    idempotencyKey: input.idempotencyKey,
    branchId: input.branchId,
    channel: input.channel,
    status: input.payNow ? 'confirmed' : 'pending',
    tableId: input.tableId,
    customerId: input.customerId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    deliveryAddress: input.deliveryAddress,
    deliveryZone: input.deliveryZone,
    scheduledSlot: input.scheduledSlot,
    items: orderItems,
    subtotal,
    discountAmount,
    voucherCode: appliedVoucher,
    loyaltyPointsRedeemed: redeemedPts,
    loyaltyDiscount,
    deliveryFee,
    taxAmount,
    totalAmount,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.payNow && input.paymentMethod !== 'cod' ? 'paid' : 'unpaid',
    stockDeducted: false,
    journalPosted: false,
    loyaltyAwarded: false,
    note: input.note,
    createdBy: actor.name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Persist order + trigger KDS routing + stock deduction + balanced journal + loyalty
  db.orders.unshift(order);
  const tickets = createKitchenTicketsForOrder(db, order);
  deductStockForOrder(db, order, actor.name);

  if (order.tableId) {
    const tbl = db.tables.find((t) => t.id === order.tableId);
    if (tbl) {
      tbl.status = 'dining';
      tbl.activeOrderId = order.id;
    }
  }

  if (order.paymentStatus === 'paid') {
    const cogsTotal = order.items.reduce((s, x) => s + x.unitCost * x.qty, 0);
    const revenueAcc = ['delivery', 'takeaway'].includes(order.channel) ? '4120' : '4110';
    const assetAcc = order.paymentMethod === 'cash' ? '1110' : order.paymentMethod === 'corporate_credit' ? '1310' : '1120';
    postBalancedJournal(db, {
      branchId: order.branchId,
      description: `Ghi nhận doanh thu đơn ${order.orderNumber} (${order.channel})`,
      referenceType: 'ORDER_PAYMENT',
      referenceId: order.orderNumber,
      lines: [
        { accountCode: assetAcc, debit: order.totalAmount, credit: 0 },
        { accountCode: revenueAcc, debit: 0, credit: taxable },
        { accountCode: '2210', debit: 0, credit: taxAmount + deliveryFee },
      ],
      createdBy: actor.name,
    });
    if (cogsTotal > 0) {
      postBalancedJournal(db, {
        branchId: order.branchId,
        description: `Kết chuyển giá vốn đơn ${order.orderNumber}`,
        referenceType: 'ORDER_COGS',
        referenceId: order.orderNumber,
        lines: [
          { accountCode: '5110', debit: cogsTotal, credit: 0 },
          { accountCode: '1520', debit: 0, credit: cogsTotal },
        ],
        createdBy: actor.name,
      });
    }
    order.journalPosted = true;
    awardLoyaltyForOrder(db, order);
  }

  logAudit(db, actor.name, actor.role, 'CREATE_ORDER', 'ORDER', order.orderNumber, `Tạo đơn ${order.channel} · ${order.totalAmount.toLocaleString('vi-VN')}đ`);
  saveDb(db);
  res.status(201).json({ order, kitchenTickets: tickets });
});

app.patch('/api/orders/:id/status', (req, res) => {
  const schema = z.object({
    status: z.enum(['pending', 'confirmed', 'preparing', 'ready', 'served', 'out_for_delivery', 'completed', 'cancelled', 'refunded']),
    refundReason: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });

  const db = getDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });

  if (!canTransitionOrder(order.status, parsed.data.status)) {
    return res.status(400).json({ error: `Không thể chuyển đơn từ "${order.status}" sang "${parsed.data.status}".` });
  }

  const actor = getActor(req);
  order.status = parsed.data.status;
  order.updatedAt = new Date().toISOString();

  if (parsed.data.status === 'completed' && order.paymentStatus === 'unpaid') {
    order.paymentStatus = 'paid';
    awardLoyaltyForOrder(db, order);
  }

  // Refund reversal workflow (never auto-returns cooked food to inventory!)
  if (parsed.data.status === 'refunded' && order.paymentStatus !== 'refunded') {
    order.paymentStatus = 'refunded';
    postBalancedJournal(db, {
      branchId: order.branchId,
      description: `Bút toán đảo hoàn tiền đơn ${order.orderNumber}: ${parsed.data.refundReason || 'Yêu cầu khách hàng'}`,
      referenceType: 'ORDER_REFUND',
      referenceId: order.orderNumber,
      lines: [
        { accountCode: '4110', debit: order.totalAmount, credit: 0 },
        { accountCode: order.paymentMethod === 'cash' ? '1110' : '1120', debit: 0, credit: order.totalAmount },
      ],
      createdBy: actor.name,
    });
    if (order.loyaltyAwarded && order.customerId) {
      const cust = db.customers.find((c) => c.id === order.customerId);
      const pts = Math.max(1, Math.floor(order.subtotal / 10000));
      if (cust) {
        cust.pointsBalance = Math.max(0, cust.pointsBalance - pts);
        db.loyaltyTransactions.unshift({
          id: uid('ltx'),
          customerId: cust.id,
          type: 'reversal',
          pointsDelta: -pts,
          referenceId: order.orderNumber,
          note: 'Thu hồi điểm do hoàn tiền đơn hàng',
          createdAt: new Date().toISOString(),
        });
      }
    }
  }

  logAudit(db, actor.name, actor.role, 'UPDATE_ORDER_STATUS', 'ORDER', order.orderNumber, `Chuyển sang ${order.status}`);
  saveDb(db);
  res.json({ order });
});

// ==========================================
// 5. GROUP ORDERING SESSIONS
// ==========================================
app.post('/api/group-sessions', (req, res) => {
  const schema = z.object({ branchId: z.string(), hostName: z.string().min(1).max(80) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Thông tin nhóm không hợp lệ.' });
  const db = getDb();
  const session = {
    id: uid('grp'),
    token: `MHGRP-${uid('').slice(1, 7).toUpperCase()}`,
    branchId: parsed.data.branchId,
    hostName: parsed.data.hostName,
    status: 'open' as const,
    expiresAt: new Date(Date.now() + 4 * 3600000).toISOString(),
    items: [],
    createdAt: new Date().toISOString(),
  };
  db.groupSessions.unshift(session);
  saveDb(db);
  res.status(201).json({ session });
});

app.get('/api/group-sessions/:token', (req, res) => {
  const db = getDb();
  const s = db.groupSessions.find((x) => x.token === req.params.token.toUpperCase());
  if (!s) return res.status(404).json({ error: 'Phiên đặt nhóm không tồn tại hoặc đã hết hạn.' });
  res.json({ session: s });
});

app.post('/api/group-sessions/:token/items', (req, res) => {
  const schema = z.object({
    participantName: z.string().min(1).max(60),
    menuItemId: z.string(),
    qty: z.number().int().min(1).max(20),
    note: z.string().max(150).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Món thêm vào nhóm không hợp lệ.' });
  const db = getDb();
  const s = db.groupSessions.find((x) => x.token === req.params.token.toUpperCase());
  if (!s || s.status !== 'open') return res.status(400).json({ error: 'Phiên đặt nhóm đã khóa.' });
  const product = db.menuItems.find((m) => m.id === parsed.data.menuItemId);
  if (!product) return res.status(404).json({ error: 'Không tìm thấy món.' });

  s.items.push({
    id: uid('gi'),
    participantName: parsed.data.participantName,
    menuItemId: product.id,
    name: product.name,
    price: product.price,
    qty: parsed.data.qty,
    note: parsed.data.note,
  });
  saveDb(db);
  res.json({ session: s });
});

// ==========================================
// 6. EVENT INQUIRIES, TABLE REQUESTS & SUPPORT TICKETS
// ==========================================
app.post('/api/events/inquiries', (req, res) => {
  const schema = z.object({
    branchId: z.string(),
    eventType: z.string().min(2),
    eventDate: z.string(),
    guestCount: z.number().int().min(2).max(300),
    venuePreference: z.string().optional(),
    budgetPerGuest: z.number().min(100000),
    packageId: z.string().optional(),
    seatingArrangement: z.string().optional(),
    decorNeeds: z.string().optional(),
    equipmentNeeds: z.string().optional(),
    specialRequests: z.string().optional(),
    customerName: z.string().min(2),
    customerPhone: z.string().min(6),
    customerEmail: z.string().email(),
    companyName: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin sự kiện.' });

  const db = getDb();
  const d = parsed.data;
  const quotedTotal = d.guestCount * d.budgetPerGuest;
  const inquiry = {
    id: uid('evi'),
    code: `EVT-${2610 + db.eventInquiries.length}`,
    branchId: d.branchId,
    eventType: d.eventType,
    eventDate: d.eventDate,
    guestCount: d.guestCount,
    venuePreference: d.venuePreference || 'Sảnh chính / Tư vấn sau',
    budgetPerGuest: d.budgetPerGuest,
    packageId: d.packageId,
    seatingArrangement: d.seatingArrangement,
    decorNeeds: d.decorNeeds,
    equipmentNeeds: d.equipmentNeeds,
    specialRequests: d.specialRequests,
    customerName: d.customerName,
    customerPhone: d.customerPhone,
    customerEmail: d.customerEmail,
    companyName: d.companyName,
    status: 'inquiry' as const,
    quotedTotal,
    depositAmount: Math.round(quotedTotal * 0.3),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.eventInquiries.unshift(inquiry);
  logAudit(db, d.customerName, 'customer', 'CREATE_EVENT_INQUIRY', 'EVENT', inquiry.code, `Yêu cầu tiệc ${d.guestCount} khách (${d.eventDate})`);
  saveDb(db);
  res.status(201).json({ inquiry });
});

app.post('/api/table-requests', (req, res) => {
  const schema = z.object({
    tableId: z.string(),
    branchId: z.string(),
    type: z.enum(['waiter', 'water', 'utensils', 'bill', 'feedback']),
    note: z.string().max(250).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Yêu cầu tại bàn không hợp lệ.' });
  const db = getDb();
  const tr = {
    id: uid('tr'),
    ...parsed.data,
    status: 'open' as const,
    createdAt: new Date().toISOString(),
  };
  db.tableRequests.unshift(tr);
  saveDb(db);
  res.status(201).json({ tableRequest: tr });
});

app.post('/api/support-tickets', (req, res) => {
  const schema = z.object({
    customerName: z.string().min(2),
    customerContact: z.string().min(5),
    category: z.enum(['inquiry', 'reservation', 'order', 'event', 'complaint', 'refund']).default('inquiry'),
    subject: z.string().min(3),
    message: z.string().min(5),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Vui lòng điền đủ nội dung liên hệ.' });
  const db = getDb();
  const ticket = {
    id: uid('tkt'),
    ticketNo: `CS-${1050 + db.supportTickets.length}`,
    ...parsed.data,
    priority: parsed.data.category === 'complaint' || parsed.data.category === 'refund' ? ('high' as const) : ('medium' as const),
    status: 'open' as const,
    createdAt: new Date().toISOString(),
  };
  db.supportTickets.unshift(ticket);
  saveDb(db);
  res.status(201).json({ ticket });
});

// ==========================================
// 7. MALAY HOUSE 360 (MANAGEMENT OS ENDPOINTS)
// ==========================================
app.get('/api/admin/overview', requireStaff, (req, res) => {
  const db = getDb();
  const branchId = String(req.query.branchId || 'all');
  res.json({
    analytics: computeBusinessAnalytics(db, branchId),
    db,
  });
});

app.patch('/api/admin/kds/:id', requireStaff, (req, res) => {
  const schema = z.object({ status: z.enum(['new', 'accepted', 'preparing', 'ready', 'served', 'cancelled']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Trạng thái phiếu bếp không hợp lệ.' });
  const db = getDb();
  const ticket = db.kitchenTickets.find((t) => t.id === req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Không tìm thấy phiếu bếp.' });
  ticket.status = parsed.data.status;
  ticket.updatedAt = new Date().toISOString();

  // Sync back to linked order status
  const ord = db.orders.find((o) => o.id === ticket.orderId);
  if (ord && ord.status !== 'completed' && ord.status !== 'refunded') {
    if (ticket.status === 'preparing') ord.status = 'preparing';
    else if (ticket.status === 'ready') ord.status = 'ready';
    else if (ticket.status === 'served') ord.status = 'served';
    ord.updatedAt = new Date().toISOString();
  }
  saveDb(db);
  res.json({ ticket, order: ord });
});

app.patch('/api/admin/tables/:id', requireStaff, (req, res) => {
  const db = getDb();
  const tbl = db.tables.find((t) => t.id === req.params.id);
  if (!tbl) return res.status(404).json({ error: 'Không tìm thấy bàn.' });
  const { status, x, y, assignedWaiter } = req.body;
  if (status) tbl.status = status;
  if (typeof x === 'number') tbl.x = Math.max(10, Math.min(720, Math.round(x)));
  if (typeof y === 'number') tbl.y = Math.max(10, Math.min(460, Math.round(y)));
  if (assignedWaiter !== undefined) tbl.assignedWaiter = assignedWaiter;
  saveDb(db);
  res.json({ table: tbl });
});

app.patch('/api/admin/table-requests/:id', requireStaff, (req, res) => {
  const db = getDb();
  const tr = db.tableRequests.find((t) => t.id === req.params.id);
  if (!tr) return res.status(404).json({ error: 'Không tìm thấy yêu cầu.' });
  tr.status = req.body.status || 'completed';
  if (tr.status === 'completed') tr.completedAt = new Date().toISOString();
  saveDb(db);
  res.json({ tableRequest: tr });
});

app.post('/api/admin/shifts/toggle', requireStaff, (req, res) => {
  const db = getDb();
  const actor = getActor(req);
  const openShift = db.shifts.find((s) => s.status === 'open');
  if (openShift) {
    openShift.status = 'closed';
    openShift.closedAt = new Date().toISOString();
    openShift.actualCash = Number(req.body.actualCash ?? openShift.expectedCash);
    openShift.note = req.body.note || 'Đóng ca đối soát két';
    logAudit(db, actor.name, actor.role, 'CLOSE_SHIFT', 'SHIFT', openShift.id, `Chốt két thực tế: ${openShift.actualCash}`);
    saveDb(db);
    return res.json({ shift: openShift });
  }
  const shift = {
    id: uid('sh'),
    branchId: req.body.branchId || 'br-q1',
    openedBy: actor.name,
    openedAt: new Date().toISOString(),
    openingCash: Number(req.body.openingCash || 3000000),
    expectedCash: Number(req.body.openingCash || 3000000),
    status: 'open' as const,
    note: req.body.note || 'Mở ca bán hàng mới',
  };
  db.shifts.unshift(shift);
  logAudit(db, actor.name, actor.role, 'OPEN_SHIFT', 'SHIFT', shift.id, `Tiền đầu ca: ${shift.openingCash}`);
  saveDb(db);
  res.json({ shift });
});

app.post('/api/admin/stock-movements', requireStaff, (req, res) => {
  const schema = z.object({
    ingredientId: z.string(),
    branchId: z.string().default('br-q1'),
    type: z.enum(['receipt', 'issue', 'waste', 'damage', 'adjustment']),
    qty: z.number().positive(),
    note: z.string().min(2),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dữ liệu nhập/xuất kho không hợp lệ.' });
  const db = getDb();
  const ing = db.ingredients.find((i) => i.id === parsed.data.ingredientId);
  if (!ing) return res.status(404).json({ error: 'Không tìm thấy nguyên liệu.' });
  const delta = parsed.data.type === 'receipt' ? parsed.data.qty : -parsed.data.qty;
  ing.stockQty = Number(Math.max(0, ing.stockQty + delta).toFixed(3));
  const actor = getActor(req);
  const mv = {
    id: uid('sm'),
    ingredientId: ing.id,
    branchId: parsed.data.branchId,
    type: parsed.data.type,
    qtyDelta: delta,
    unitCost: ing.unitCost,
    referenceType: 'MANUAL',
    referenceId: uid('REF'),
    note: parsed.data.note,
    createdBy: actor.name,
    createdAt: new Date().toISOString(),
  };
  db.stockMovements.unshift(mv);
  saveDb(db);
  res.status(201).json({ movement: mv, ingredient: ing });
});

app.post('/api/admin/purchase-orders', requireStaff, (req, res) => {
  const schema = z.object({
    supplierId: z.string(),
    branchId: z.string().default('br-q1'),
    ingredientId: z.string(),
    qty: z.number().positive(),
    note: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dữ liệu phiếu mua hàng không hợp lệ.' });
  const db = getDb();
  const ing = db.ingredients.find((i) => i.id === parsed.data.ingredientId);
  if (!ing) return res.status(404).json({ error: 'Không tìm thấy nguyên liệu.' });
  const actor = getActor(req);
  const po = {
    id: uid('po'),
    poNumber: `PO-${2604 + db.purchaseOrders.length}`,
    supplierId: parsed.data.supplierId,
    branchId: parsed.data.branchId,
    status: 'requested' as const,
    items: [{ ingredientId: ing.id, qty: parsed.data.qty, unitCost: ing.unitCost, receivedQty: 0 }],
    totalAmount: Math.round(parsed.data.qty * ing.unitCost),
    note: parsed.data.note || 'Đề nghị bổ sung nguyên liệu',
    createdBy: actor.name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.purchaseOrders.unshift(po);
  saveDb(db);
  res.status(201).json({ purchaseOrder: po });
});

app.patch('/api/admin/purchase-orders/:id/advance', requireStaff, (req, res) => {
  const db = getDb();
  const po = db.purchaseOrders.find((p) => p.id === req.params.id);
  if (!po) return res.status(404).json({ error: 'Không tìm thấy PO.' });
  const nextMap: Record<string, typeof po.status> = {
    requested: 'approved',
    approved: 'ordered',
    ordered: 'received',
    received: 'invoiced',
    invoiced: 'paid',
  };
  const next = nextMap[po.status];
  if (!next) return res.status(400).json({ error: 'PO đã ở trạng thái cuối.' });
  po.status = next;
  po.updatedAt = new Date().toISOString();
  const actor = getActor(req);

  if (next === 'received') {
    for (const item of po.items) {
      const ing = db.ingredients.find((i) => i.id === item.ingredientId);
      if (ing) {
        item.receivedQty = item.qty;
        ing.stockQty = Number((ing.stockQty + item.qty).toFixed(3));
        db.stockMovements.unshift({
          id: uid('sm'),
          ingredientId: ing.id,
          branchId: po.branchId,
          type: 'receipt',
          qtyDelta: item.qty,
          unitCost: item.unitCost,
          referenceType: 'PO',
          referenceId: po.poNumber,
          note: `Nhập kho từ ${po.poNumber}`,
          createdBy: actor.name,
          createdAt: new Date().toISOString(),
        });
      }
    }
    postBalancedJournal(db, {
      branchId: po.branchId,
      description: `Ghi nhận nhập kho công nợ NCC từ ${po.poNumber}`,
      referenceType: 'PO_RECEIPT',
      referenceId: po.poNumber,
      lines: [
        { accountCode: '1520', debit: po.totalAmount, credit: 0 },
        { accountCode: '2110', debit: 0, credit: po.totalAmount },
      ],
      createdBy: actor.name,
    });
  } else if (next === 'paid') {
    postBalancedJournal(db, {
      branchId: po.branchId,
      description: `Thanh toán nhà cung cấp ${po.poNumber}`,
      referenceType: 'PO_PAYMENT',
      referenceId: po.poNumber,
      lines: [
        { accountCode: '2110', debit: po.totalAmount, credit: 0 },
        { accountCode: '1120', debit: 0, credit: po.totalAmount },
      ],
      createdBy: actor.name,
    });
  }

  saveDb(db);
  res.json({ purchaseOrder: po });
});

app.post('/api/admin/journal-entries', requireStaff, (req, res) => {
  const schema = z.object({
    branchId: z.string().default('br-q1'),
    description: z.string().min(3),
    lines: z.array(z.object({ accountCode: z.string(), debit: z.number().min(0), credit: z.number().min(0) })).min(2),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dữ liệu bút toán không hợp lệ.' });
  const db = getDb();
  const actor = getActor(req);
  try {
    const entry = postBalancedJournal(db, {
      branchId: parsed.data.branchId,
      description: parsed.data.description,
      referenceType: 'MANUAL_JE',
      referenceId: uid('MJ'),
      lines: parsed.data.lines,
      createdBy: actor.name,
    });
    logAudit(db, actor.name, actor.role, 'POST_JOURNAL', 'FINANCE', entry.entryNumber, entry.description);
    saveDb(db);
    res.status(201).json({ entry });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Bút toán không cân bằng Nợ/Có.' });
  }
});

app.patch('/api/admin/events/:id', requireStaff, (req, res) => {
  const db = getDb();
  const ev = db.eventInquiries.find((e) => e.id === req.params.id);
  if (!ev) return res.status(404).json({ error: 'Không tìm thấy yêu cầu sự kiện.' });
  if (req.body.status) ev.status = req.body.status;
  if (typeof req.body.quotedTotal === 'number') ev.quotedTotal = req.body.quotedTotal;
  ev.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ inquiry: ev });
});

app.patch('/api/admin/menu/:id', requireStaff, (req, res) => {
  const db = getDb();
  const item = db.menuItems.find((m) => m.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Không tìm thấy món ăn.' });
  if (typeof req.body.price === 'number' && req.body.price > 0) item.price = Math.round(req.body.price);
  if (typeof req.body.isAvailable === 'boolean') item.isAvailable = req.body.isAvailable;
  if (typeof req.body.isSignature === 'boolean') item.isSignature = req.body.isSignature;
  saveDb(db);
  res.json({ menuItem: item });
});

app.patch('/api/admin/cms', requireStaff, (req, res) => {
  const db = getDb();
  const actor = getActor(req);
  const { heroHeadline, heroSubheadline, announcementBar, showAnnouncementBar, homepageSections, businessLines } = req.body;
  if (heroHeadline) db.cms.heroHeadline = { ...db.cms.heroHeadline, ...heroHeadline };
  if (heroSubheadline) db.cms.heroSubheadline = { ...db.cms.heroSubheadline, ...heroSubheadline };
  if (announcementBar) db.cms.announcementBar = { ...db.cms.announcementBar, ...announcementBar };
  if (typeof showAnnouncementBar === 'boolean') db.cms.showAnnouncementBar = showAnnouncementBar;
  if (Array.isArray(homepageSections)) db.cms.homepageSections = homepageSections;
  if (businessLines && typeof businessLines === 'object') {
    db.cms.businessLines = { ...db.cms.businessLines, ...businessLines };
  }
  db.cms.version += 1;
  db.cms.updatedAt = new Date().toISOString();
  db.cms.updatedBy = actor.name;
  logAudit(db, actor.name, actor.role, 'PUBLISH_CMS', 'CMS', `v${db.cms.version}`, 'Cập nhật cấu hình website công khai');
  saveDb(db);
  res.json({ cms: db.cms });
});

app.patch('/api/admin/sop/:id', requireStaff, (req, res) => {
  const db = getDb();
  const s = db.sopChecklists.find((x) => x.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'Không tìm thấy SOP.' });
  const actor = getActor(req);
  s.status = req.body.status || 'completed';
  if (req.body.temperatureLog !== undefined) s.temperatureLog = req.body.temperatureLog;
  s.completedBy = actor.name;
  s.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ sop: s });
});

app.patch('/api/admin/projects/:id', requireStaff, (req, res) => {
  const db = getDb();
  const p = db.projectMilestones.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Không tìm thấy hạng mục dự án.' });
  if (req.body.status) p.status = req.body.status;
  if (typeof req.body.progressPct === 'number') p.progressPct = Math.max(0, Math.min(100, req.body.progressPct));
  saveDb(db);
  res.json({ milestone: p });
});

app.patch('/api/admin/tickets/:id', requireStaff, (req, res) => {
  const db = getDb();
  const t = db.supportTickets.find((x) => x.id === req.params.id);
  if (!t) return res.status(404).json({ error: 'Không tìm thấy ticket.' });
  if (req.body.status) t.status = req.body.status;
  if (req.body.resolution) t.resolution = req.body.resolution;
  saveDb(db);
  res.json({ ticket: t });
});

app.post('/api/admin/intelligence', requireStaff, async (req, res) => {
  const db = getDb();
  const report = await generateIntelligenceReport(db, req.body?.prompt, req.body?.branchId);
  res.json({ report });
});

app.post('/api/admin/demo-reset', requireStaff, (req, res) => {
  const actor = getActor(req);
  const fresh = resetDemoDb();
  logAudit(fresh, actor.name, actor.role, 'DEMO_RESET', 'SYSTEM', 'MH-DEMO', 'Khôi phục toàn bộ dữ liệu mẫu về trạng thái gốc');
  saveDb(fresh);
  res.json({ ok: true, lastSeededAt: fresh.lastSeededAt });
});

// ==========================================
// 8. VITE DEV / PRODUCTION STATIC SERVING
// ==========================================
async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Malay House server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
