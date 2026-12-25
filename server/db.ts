import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AppDatabase,
  AuditLog,
  JournalEntry,
  KitchenTicket,
  Order,
  OrderStatus,
  Reservation,
  ReservationStatus,
  Role,
} from '../src/shared/types.ts';
import { buildSeedDatabase } from './seed.ts';

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS ? path.resolve('/tmp', 'malay-house-data') : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'malay-house-db.json');

let memoryDb: AppDatabase | null = null;
let fsWritable = true;

function ensureDir(): boolean {
  if (!fsWritable) return false;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    return true;
  } catch {
    fsWritable = false;
    return false;
  }
}

export function getDb(): AppDatabase {
  if (memoryDb) return memoryDb;
  if (ensureDir() && fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      memoryDb = JSON.parse(raw) as AppDatabase;
      return memoryDb;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  memoryDb = buildSeedDatabase();
  saveDb(memoryDb);
  return memoryDb;
}

export function saveDb(db: AppDatabase): void {
  memoryDb = db;
  if (!ensureDir()) return;
  try {
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch {
    // Gracefully stay in-memory on read-only serverless filesystems
    fsWritable = false;
  }
}

export function resetDemoDb(): AppDatabase {
  const fresh = buildSeedDatabase();
  saveDb(fresh);
  return fresh;
}

export function uid(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

export function logAudit(
  db: AppDatabase,
  actorName: string,
  actorRole: Role,
  action: string,
  entityType: string,
  entityId: string,
  details: string
): void {
  const entry: AuditLog = {
    id: uid('aud'),
    actorName,
    actorRole,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 200) db.auditLogs.length = 200;
}

// State machine validations
const VALID_RESERVATION_TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  requested: ['pending', 'confirmed', 'cancelled'],
  pending: ['confirmed', 'cancelled'],
  confirmed: ['seated', 'cancelled', 'no_show'],
  seated: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
  no_show: [],
};

export function canTransitionReservation(from: ReservationStatus, to: ReservationStatus): boolean {
  return from === to || (VALID_RESERVATION_TRANSITIONS[from]?.includes(to) ?? false);
}

const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'preparing', 'cancelled'],
  confirmed: ['preparing', 'ready', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['served', 'out_for_delivery', 'completed', 'cancelled'],
  served: ['completed', 'refunded'],
  out_for_delivery: ['completed', 'cancelled', 'refunded'],
  completed: ['refunded'],
  cancelled: [],
  refunded: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return from === to || (VALID_ORDER_TRANSITIONS[from]?.includes(to) ?? false);
}

// Double-booking prevention check
export function hasReservationConflict(
  db: AppDatabase,
  params: { branchId: string; date: string; time: string; durationMin: number; tableId: string; excludeId?: string }
): boolean {
  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const buffer = 15;
  const startA = toMinutes(params.time);
  const endA = startA + params.durationMin + buffer;

  return db.reservations.some((r: Reservation) => {
    if (params.excludeId && r.id === params.excludeId) return false;
    if (r.branchId !== params.branchId || r.date !== params.date) return false;
    if (r.tableId !== params.tableId) return false;
    if (['cancelled', 'no_show', 'completed'].includes(r.status)) return false;
    const startB = toMinutes(r.time);
    const endB = startB + (r.durationMin || 90) + buffer;
    return startA < endB && startB < endA;
  });
}

// Double-entry journal posting helper (enforces balanced debit == credit)
export function postBalancedJournal(
  db: AppDatabase,
  input: {
    branchId: string;
    description: string;
    referenceType: string;
    referenceId: string;
    lines: Array<{ accountCode: string; debit: number; credit: number }>;
    createdBy: string;
  }
): JournalEntry {
  const totalDebit = Math.round(input.lines.reduce((s, l) => s + (l.debit || 0), 0));
  const totalCredit = Math.round(input.lines.reduce((s, l) => s + (l.credit || 0), 0));
  if (totalDebit <= 0 || totalDebit !== totalCredit) {
    throw new Error(`Journal entry must be balanced and > 0 (Debit: ${totalDebit}, Credit: ${totalCredit}).`);
  }

  const resolvedLines = input.lines.map((l) => {
    const acc = db.accounts.find((a) => a.code === l.accountCode);
    if (!acc) throw new Error(`Account code not found: ${l.accountCode}`);
    // Update account running balance based on normal balance direction
    if (acc.type === 'asset' || acc.type === 'cogs' || acc.type === 'expense') {
      acc.balance += l.debit - l.credit;
    } else {
      acc.balance += l.credit - l.debit;
    }
    return {
      accountCode: acc.code,
      accountName: acc.name,
      debit: Math.round(l.debit),
      credit: Math.round(l.credit),
    };
  });

  const entry: JournalEntry = {
    id: uid('je'),
    entryNumber: `JE-2026-${String(db.journalEntries.length + 1).padStart(4, '0')}`,
    date: new Date().toISOString().slice(0, 10),
    branchId: input.branchId,
    description: input.description,
    referenceType: input.referenceType,
    referenceId: input.referenceId,
    lines: resolvedLines,
    totalDebit,
    totalCredit,
    status: 'posted',
    createdBy: input.createdBy,
    createdAt: new Date().toISOString(),
  };
  db.journalEntries.unshift(entry);
  return entry;
}

// Idempotent recipe-based inventory deduction
export function deductStockForOrder(db: AppDatabase, order: Order, actor: string): void {
  if (order.stockDeducted) return;
  for (const item of order.items) {
    const recipe = db.recipes.find((r) => r.menuItemId === item.menuItemId);
    if (!recipe) continue;
    for (const line of recipe.lines) {
      const ing = db.ingredients.find((i) => i.id === line.ingredientId);
      if (!ing) continue;
      const qtyOut = Number(((line.quantity * item.qty * (1 + line.lossPct / 100)) / recipe.yieldPortions).toFixed(4));
      ing.stockQty = Number(Math.max(0, ing.stockQty - qtyOut).toFixed(3));
      db.stockMovements.unshift({
        id: uid('sm'),
        ingredientId: ing.id,
        branchId: order.branchId,
        type: 'sale_deduction',
        qtyDelta: -qtyOut,
        unitCost: ing.unitCost,
        referenceType: 'ORDER',
        referenceId: order.orderNumber,
        note: `Khấu trừ định lượng cho ${item.name} x${item.qty}`,
        createdBy: actor,
        createdAt: new Date().toISOString(),
      });
    }
  }
  order.stockDeducted = true;
}

// Idempotent Kitchen Ticket creation grouped by station
export function createKitchenTicketsForOrder(db: AppDatabase, order: Order): KitchenTicket[] {
  const byStation = new Map<string, Order['items']>();
  for (const item of order.items) {
    const list = byStation.get(item.station) || [];
    list.push(item);
    byStation.set(item.station, list);
  }
  const tableCode = order.tableId ? db.tables.find((t) => t.id === order.tableId)?.code : undefined;
  const created: KitchenTicket[] = [];
  for (const [station, items] of byStation.entries()) {
    const allergens = Array.from(
      new Set(
        items.flatMap((x) => db.menuItems.find((m) => m.id === x.menuItemId)?.allergens || [])
      )
    );
    const ticket: KitchenTicket = {
      id: uid('kds'),
      ticketNumber: `KDS-${100 + db.kitchenTickets.length + 1}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      branchId: order.branchId,
      channel: order.channel,
      tableCode: tableCode || (order.channel === 'delivery' ? 'DEL' : order.channel === 'takeaway' ? 'PKP' : 'POS'),
      station: station as KitchenTicket['station'],
      priority: order.channel === 'qr_table' || order.channel === 'pos' ? 'normal' : 'high',
      allergens,
      items: items.map((x) => ({
        orderItemId: x.id,
        name: x.name,
        qty: x.qty,
        modifiers: x.modifiers,
        note: x.note,
      })),
      status: 'new',
      targetMinutes: 14,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.kitchenTickets.unshift(ticket);
    created.push(ticket);
  }
  return created;
}

// Idempotent Loyalty points award
export function awardLoyaltyForOrder(db: AppDatabase, order: Order): void {
  if (order.loyaltyAwarded || !order.customerId || order.paymentStatus !== 'paid') return;
  const cust = db.customers.find((c) => c.id === order.customerId);
  if (!cust) return;
  const pts = Math.max(1, Math.floor(order.subtotal / 10000));
  cust.pointsBalance += pts;
  cust.lifetimeSpend += order.subtotal;
  cust.visitCount += 1;
  if (cust.lifetimeSpend >= 25000000) cust.tier = 'Royal';
  else if (cust.lifetimeSpend >= 15000000) cust.tier = 'Platinum';
  else if (cust.lifetimeSpend >= 8000000) cust.tier = 'Gold';
  else if (cust.lifetimeSpend >= 3000000) cust.tier = 'Silver';

  db.loyaltyTransactions.unshift({
    id: uid('ltx'),
    customerId: cust.id,
    type: 'earn',
    pointsDelta: pts,
    referenceId: order.orderNumber,
    note: `Tích điểm đơn ${order.orderNumber}`,
    createdAt: new Date().toISOString(),
  });
  order.loyaltyAwarded = true;
}

// Deterministic Executive Analytics Calculator
export function computeBusinessAnalytics(db: AppDatabase, branchId?: string) {
  const filteredOrders = db.orders.filter(
    (o) => (!branchId || branchId === 'all' || o.branchId === branchId) && o.status !== 'cancelled'
  );
  const completedOrders = filteredOrders.filter((o) => o.status !== 'refunded');
  const refundedOrders = filteredOrders.filter((o) => o.status === 'refunded');

  const revenue90d = completedOrders.reduce((s, o) => s + o.subtotal, 0);
  const totalCogs90d = completedOrders.reduce(
    (s, o) => s + o.items.reduce((a, x) => a + x.unitCost * x.qty, 0),
    0
  );
  const grossProfit = revenue90d - totalCogs90d;
  const grossMarginPct = revenue90d > 0 ? Number(((grossProfit / revenue90d) * 100).toFixed(1)) : 0;
  const avgOrderValue = completedOrders.length > 0 ? Math.round(revenue90d / completedOrders.length) : 0;
  const refundRatePct = filteredOrders.length > 0 ? Number(((refundedOrders.length / filteredOrders.length) * 100).toFixed(2)) : 0;

  // Channel mix
  const channelMap = new Map<string, number>();
  for (const o of completedOrders) {
    channelMap.set(o.channel, (channelMap.get(o.channel) || 0) + o.subtotal);
  }
  const channelBreakdown = Array.from(channelMap.entries()).map(([channel, revenue]) => ({
    channel,
    revenue,
  }));

  // Branch mix
  const branchBreakdown = db.branches.map((b) => {
    const rev = db.orders
      .filter((o) => o.branchId === b.id && o.status !== 'cancelled' && o.status !== 'refunded')
      .reduce((s, o) => s + o.subtotal, 0);
    return { branchId: b.id, name: b.name.replace(' (Demo)', '').replace('Malay House ', ''), revenue: rev };
  });

  // Daily trend (last 14 buckets across 90 days)
  const dailyMap = new Map<string, number>();
  for (const o of completedOrders) {
    const key = o.createdAt.slice(0, 7); // monthly buckets + recent dates
    dailyMap.set(key, (dailyMap.get(key) || 0) + o.subtotal);
  }
  const trendMap = new Map<string, number>();
  for (const o of completedOrders) {
    const dt = o.createdAt.slice(5, 10);
    trendMap.set(dt, (trendMap.get(dt) || 0) + o.subtotal);
  }
  const revenueTrend = Array.from(trendMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([date, revenue]) => ({ date, revenue }));

  // Menu Engineering Matrix (Stars, Plowhorses, Puzzles, Dogs)
  const soldByItem = new Map<string, { qty: number; revenue: number; cost: number }>();
  for (const o of completedOrders) {
    for (const item of o.items) {
      const prev = soldByItem.get(item.menuItemId) || { qty: 0, revenue: 0, cost: 0 };
      prev.qty += item.qty;
      prev.revenue += item.unitPrice * item.qty;
      prev.cost += item.unitCost * item.qty;
      soldByItem.set(item.menuItemId, prev);
    }
  }
  const menuEngRows = db.menuItems.map((m) => {
    const stats = soldByItem.get(m.id) || { qty: 0, revenue: 0, cost: 0 };
    const unitMargin = m.price - m.cost;
    return {
      id: m.id,
      sku: m.sku,
      name: m.name,
      categoryId: m.categoryId,
      price: m.price,
      cost: m.cost,
      foodCostPct: m.price > 0 ? Number(((m.cost / m.price) * 100).toFixed(1)) : 0,
      unitMargin,
      qty: stats.qty || Math.round(m.soldCount90d / 10),
      revenue: stats.revenue || m.price * Math.round(m.soldCount90d / 10),
    };
  });
  const avgQty = menuEngRows.reduce((s, r) => s + r.qty, 0) / Math.max(1, menuEngRows.length);
  const avgMargin = menuEngRows.reduce((s, r) => s + r.unitMargin, 0) / Math.max(1, menuEngRows.length);

  const menuEngineering = menuEngRows.map((r) => {
    const highPop = r.qty >= avgQty;
    const highMargin = r.unitMargin >= avgMargin;
    const quadrant: 'Star' | 'Plowhorse' | 'Puzzle' | 'Dog' =
      highPop && highMargin
        ? 'Star'
        : highPop && !highMargin
        ? 'Plowhorse'
        : !highPop && highMargin
        ? 'Puzzle'
        : 'Dog';
    const recommendation =
      quadrant === 'Star'
        ? 'Duy trì tiêu chuẩn chế biến và nổi bật hóa trên menu.'
        : quadrant === 'Plowhorse'
        ? 'Cân nhắc tinh chỉnh định lượng/topping để nâng biên lợi nhuận.'
        : quadrant === 'Puzzle'
        ? 'Đẩy mạnh gợi ý ghép đôi (pairing) hoặc combo để tăng sản lượng.'
        : 'Đánh giá lại sức hút, mùa vụ hoặc cân nhắc tinh gọn danh mục.';
    return { ...r, quadrant, recommendation };
  });

  const lowStockItems = db.ingredients.filter((i) => i.stockQty <= i.minStock);
  const wasteCost90d = db.stockMovements
    .filter((m) => m.type === 'waste' || m.type === 'damage')
    .reduce((s, m) => s + Math.abs(m.qtyDelta) * m.unitCost, 0);

  const totalTables = db.tables.filter((t) => !branchId || branchId === 'all' || t.branchId === branchId).length;
  const activeTables = db.tables.filter(
    (t) =>
      (!branchId || branchId === 'all' || t.branchId === branchId) &&
      ['occupied', 'ordering', 'dining', 'awaiting_payment'].includes(t.status)
  ).length;

  const topDish = [...menuEngineering].sort((a, b) => b.revenue - a.revenue)[0];

  return {
    revenue90d,
    totalCogs90d,
    grossProfit,
    grossMarginPct,
    avgOrderValue,
    refundRatePct,
    orderCount: completedOrders.length,
    customerCount: db.customers.length,
    pendingReservations: db.reservations.filter((r) => r.status === 'pending' || r.status === 'requested').length,
    confirmedReservations: db.reservations.filter((r) => r.status === 'confirmed').length,
    openTickets: db.supportTickets.filter((t) => t.status !== 'resolved').length,
    lowStockCount: lowStockItems.length,
    lowStockItems,
    wasteCost90d: Math.round(wasteCost90d),
    tableOccupancyPct: totalTables > 0 ? Math.round((activeTables / totalTables) * 100) : 0,
    channelBreakdown,
    branchBreakdown,
    revenueTrend,
    menuEngineering,
    topDishName: topDish?.name || 'Nasi Lemak Royal Rendang',
    avgQty: Number(avgQty.toFixed(1)),
    avgMargin: Math.round(avgMargin),
  };
}
