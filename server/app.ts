import express from 'express';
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
} from './db.ts';
import { generateIntelligenceReport } from './gemini.ts';
import {
  clearSessionCookie,
  createSignedSession,
  DEMO_SESSION_TTL_SECONDS,
  extractAuthToken,
  isCsrfSafeForCookieAuth,
  isSessionSigningConfigured,
  resolveAppMode,
  revokeSessionToken,
  setSessionCookie,
  verifySignedSession,
  type SessionActor,
} from './auth.ts';
import {
  getAllowedTabs,
  getDefaultAdminPath,
  getPermissionsForRole,
  hasAnyPermission,
  hasPermission,
  projectDatabaseForRole,
  type Permission,
} from '../src/shared/rbac.ts';
import type { Order, Role } from '../src/shared/types.ts';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));

const APP_MODE_INFO = resolveAppMode();
const APP_MODE = APP_MODE_INFO.mode;
const IS_PRODUCTION = APP_MODE === 'production';
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

const CONFIGURED_TAX_RATE = (() => {
  const parsed = Number(process.env.DEFAULT_TAX_RATE);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 0.25 ? parsed : 0.08;
})();

const GUEST_ACTOR: SessionActor = {
  id: 'guest',
  name: 'Guest Visitor',
  email: 'guest@local',
  role: 'customer',
  authSource: 'guest',
};

function resolveSessionFromRequest(req: express.Request): {
  actor: SessionActor;
  authFailure?: 'expired' | 'invalid' | 'mode_mismatch' | 'revoked' | 'csrf';
} {
  const { token, source } = extractAuthToken(req);
  if (!token || source === 'none') {
    return { actor: GUEST_ACTOR };
  }

  // Enforce CSRF check on cookie-authenticated mutations
  if (source === 'cookie' && !isCsrfSafeForCookieAuth(req)) {
    return { actor: GUEST_ACTOR, authFailure: 'csrf' };
  }

  const verified = verifySignedSession(token, APP_MODE);
  if (!verified.ok) {
    const failure =
      verified.reason === 'expired'
        ? 'expired'
        : verified.reason === 'mode_mismatch'
          ? 'mode_mismatch'
          : verified.reason === 'revoked'
            ? 'revoked'
            : 'invalid';
    return { actor: GUEST_ACTOR, authFailure: failure };
  }

  const c = verified.claims;
  return {
    actor: {
      id: c.sub,
      name: c.name,
      email: c.email,
      role: c.role,
      branchId: c.branchId,
      customerId: c.customerId,
      jti: c.jti,
      exp: c.exp,
      mode: c.mode,
      authSource: source,
    },
  };
}

function getActor(req: express.Request): SessionActor {
  return resolveSessionFromRequest(req).actor;
}

function sendAuthFailure(res: express.Response, authFailure?: string) {
  if (authFailure === 'expired') {
    return res.status(401).json({
      error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      code: 'SESSION_EXPIRED',
    });
  }
  if (authFailure === 'revoked') {
    return res.status(401).json({
      error: 'Phiên đăng nhập đã bị đăng xuất. Vui lòng đăng nhập lại.',
      code: 'SESSION_REVOKED',
    });
  }
  if (authFailure === 'csrf') {
    return res.status(403).json({
      error: 'Yêu cầu không hợp lệ do thiếu xác thực nguồn gốc.',
      code: 'CSRF_REJECTED',
    });
  }
  if (authFailure === 'mode_mismatch') {
    return res.status(401).json({
      error: 'Phiên đăng nhập không khớp với môi trường vận hành hiện tại.',
      code: 'MODE_MISMATCH',
    });
  }
  if (authFailure === 'invalid') {
    return res.status(401).json({
      error: 'Phiên đăng nhập không hợp lệ hoặc đã bị thay đổi.',
      code: 'INVALID_SESSION',
    });
  }
  return res.status(401).json({
    error: 'Vui lòng đăng nhập tài khoản quản trị Malay House 360.',
    code: 'AUTH_REQUIRED',
  });
}

function requireStaff(req: express.Request, res: express.Response, next: express.NextFunction) {
  const { actor, authFailure } = resolveSessionFromRequest(req);
  if (actor.id === 'guest') {
    return sendAuthFailure(res, authFailure);
  }
  if (!hasPermission(actor.role, 'admin.access')) {
    return res.status(403).json({
      error: 'Tài khoản hiện tại không có quyền truy cập hệ thống quản trị.',
      code: 'FORBIDDEN',
    });
  }
  next();
}

function requirePermission(permission: Permission) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const { actor, authFailure } = resolveSessionFromRequest(req);
    if (actor.id === 'guest') {
      return sendAuthFailure(res, authFailure);
    }
    if (!hasPermission(actor.role, permission)) {
      return res.status(403).json({
        error: 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
        code: 'FORBIDDEN',
        requiredPermission: permission,
      });
    }
    next();
  };
}

function requireAnyPermission(permissions: Permission[]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const { actor, authFailure } = resolveSessionFromRequest(req);
    if (actor.id === 'guest') {
      return sendAuthFailure(res, authFailure);
    }
    if (!hasAnyPermission(actor.role, permissions)) {
      return res.status(403).json({
        error: 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
        code: 'FORBIDDEN',
      });
    }
    next();
  };
}

function requireRoles(roles: Role[]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const { actor, authFailure } = resolveSessionFromRequest(req);
    if (actor.id === 'guest') {
      return sendAuthFailure(res, authFailure);
    }
    if (!roles.includes(actor.role)) {
      return res.status(403).json({
        error: 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
        code: 'FORBIDDEN',
      });
    }
    next();
  };
}

// ==========================================
// 1. PUBLIC BOOTSTRAP & READ ENDPOINTS
// ==========================================
app.get('/api/bootstrap', (_req, res) => {
  const db = getDb();
  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  res.json({
    cms: db.cms,
    branches: db.branches,
    categories: db.categories,
    menuItems: db.menuItems.map((m) => ({ ...m, cost: 0 })),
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
    mode: IS_PRODUCTION ? 'production' : 'demo',
  });
});

app.get('/api/health', (_req, res) => {
  const db = getDb();
  res.json({
    status: 'ok',
    time: new Date().toISOString(),
    mode: APP_MODE,
    appModeValid: APP_MODE_INFO.valid,
    runtime: 'ok',
    auth: {
      strategy: IS_PRODUCTION ? 'supabase_auth_required' : 'stateless_hmac_demo_session',
      sessionSigningConfigured: isSessionSigningConfigured(),
      demoLoginEnabled: !IS_PRODUCTION,
    },
    database: {
      kind: IS_SERVERLESS ? 'serverless_tmp_json_or_memory' : 'local_json_file',
      durableForProduction: false,
      status: 'ready',
    },
    demoDataReady: db.branches.length > 0 && db.menuItems.length > 0,
    integrations: {
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      supabaseConfigured: Boolean(process.env.SUPABASE_URL),
      payosConfigured: Boolean(process.env.PAYOS_CLIENT_ID && process.env.PAYOS_API_KEY),
      smtpConfigured: Boolean(process.env.SMTP_HOST),
    },
  });
});

app.get('/api/ready', (_req, res) => {
  try {
    const db = getDb();
    const ready = db.branches.length > 0 && db.menuItems.length > 0;
    res.status(ready ? 200 : 503).json({
      ready,
      mode: IS_PRODUCTION ? 'production' : 'demo',
      checks: {
        branchesLoaded: db.branches.length > 0,
        menuLoaded: db.menuItems.length > 0,
      },
    });
  } catch {
    res.status(503).json({ ready: false });
  }
});

// ==========================================
// 2. AUTH & STATELESS SERVERLESS DEMO SESSION
// ==========================================
app.get('/api/auth/session', (req, res) => {
  const { actor, authFailure } = resolveSessionFromRequest(req);
  if (actor.id === 'guest') {
    if (authFailure) {
      return sendAuthFailure(res, authFailure);
    }
    return res.status(401).json({
      authenticated: false,
      mode: APP_MODE,
      code: 'NO_SESSION',
      error: 'Chưa có phiên đăng nhập.',
    });
  }
  res.json({
    authenticated: true,
    user: {
      id: actor.id,
      name: actor.name,
      email: actor.email,
      role: actor.role,
      branchId: actor.branchId,
      customerId: actor.customerId,
    },
    permissions: getPermissionsForRole(actor.role),
    allowedTabs: getAllowedTabs(actor.role),
    defaultPath: getDefaultAdminPath(actor.role),
    mode: APP_MODE,
    expiresAt: actor.exp ? new Date(actor.exp * 1000).toISOString() : undefined,
  });
});

app.post('/api/auth/demo-login', (req, res) => {
  if (IS_PRODUCTION) {
    return res.status(403).json({
      error: 'Chế độ đăng nhập demo đã bị vô hiệu hóa trong môi trường Production.',
      code: 'DEMO_DISABLED_IN_PRODUCTION',
    });
  }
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
  const cust =
    parsed.data.role === 'customer'
      ? db.customers.find((c) => c.id === (parsed.data.customerId || 'cust-1')) || db.customers[0]
      : undefined;
  const user = {
    id: cust ? cust.id : uid('usr'),
    name: parsed.data.name || (cust ? cust.fullName : `Malay House ${parsed.data.role.replace(/_/g, ' ')} (Demo)`),
    email: cust ? cust.email : `${parsed.data.role}@demo.malayhouse.local`,
    role: parsed.data.role as Role,
    branchId: 'br-q1',
    customerId: cust?.id,
  };

  const { token, claims } = createSignedSession(user, { mode: APP_MODE, ttlSeconds: DEMO_SESSION_TTL_SECONDS });
  setSessionCookie(req, res, token, DEMO_SESSION_TTL_SECONDS);

  logAudit(db, user.name, user.role, 'DEMO_LOGIN', 'AUTH', user.id, `Đăng nhập chế độ Demo vai trò ${user.role}`);
  saveDb(db);
  res.json({
    token,
    user,
    customer: cust,
    permissions: getPermissionsForRole(user.role),
    allowedTabs: getAllowedTabs(user.role),
    defaultPath: getDefaultAdminPath(user.role),
    mode: APP_MODE,
    expiresAt: new Date(claims.exp * 1000).toISOString(),
  });
});

app.post('/api/auth/logout', (req, res) => {
  const { actor } = resolveSessionFromRequest(req);
  if (actor.jti) {
    revokeSessionToken(actor.jti, actor.exp);
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.get('/api/customer/me', (req, res) => {
  const actor = getActor(req);
  if (actor.id === 'guest') {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để xem hồ sơ thành viên.' });
  }
  const db = getDb();
  const isStaff = actor.role !== 'customer';
  const requestedId = typeof req.query.customerId === 'string' ? req.query.customerId : undefined;
  const custId = isStaff ? (requestedId || actor.customerId) : actor.customerId;
  if (!custId) {
    return res.status(403).json({ error: 'Không thể truy cập hồ sơ của khách hàng khác.' });
  }
  if (!isStaff && requestedId && requestedId !== actor.customerId) {
    return res.status(403).json({ error: 'Bạn chỉ có thể xem hồ sơ thành viên của chính mình.' });
  }
  const customer = db.customers.find((c) => c.id === custId);
  if (!customer) return res.status(404).json({ error: 'Không tìm thấy hồ sơ thành viên.' });
  res.json({
    customer,
    orders: db.orders.filter((o) => o.customerId === customer.id).slice(0, 20),
    reservations: db.reservations.filter((r) => r.customerId === customer.id || r.customerPhone === customer.phone),
    loyaltyTransactions: db.loyaltyTransactions.filter((t) => t.customerId === customer.id),
    giftCards: isStaff ? db.giftCards : [],
    promotions: db.promotions.filter((p) => p.isActive),
  });
});

// ==========================================
// 3. SMART RESERVATIONS (TRANSACTIONAL DOUBLE-BOOKING CHECK)
// ==========================================
app.get('/api/reservations/availability', (req, res) => {
  const db = getDb();
  const branchId = String(req.query.branchId || 'br-q1');
  const branch = db.branches.find((b) => b.id === branchId && b.isActive);
  if (!branch) return res.status(404).json({ error: 'Chi nhánh không tồn tại.' });

  const date = String(req.query.date || new Date().toISOString().slice(0, 10));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Ngày đặt bàn không hợp lệ.' });
  }
  const partySize = Math.max(1, Math.min(30, Number(req.query.partySize || 2)));
  const zone = String(req.query.zone || 'any');
  const durationMin = partySize >= 8 ? 120 : 90;

  const slots = ['11:00', '11:30', '12:00', '12:30', '13:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30'];
  const candidateTables = db.tables.filter(
    (t) => t.branchId === branchId && t.capacity >= partySize && (zone === 'any' || t.zone === zone) && t.status !== 'unavailable'
  );

  const result = slots.map((time) => {
    const freeTables = candidateTables.filter(
      (t) => !hasReservationConflict(db, { branchId, date, time, durationMin, tableId: t.id })
    );
    return {
      time,
      available: freeTables.length > 0,
      freeTableCount: freeTables.length,
    };
  });
  res.json({ branchId, date, partySize, zone, durationMin, slots: result });
});

app.get('/api/reservations/lookup', (req, res) => {
  const db = getDb();
  const actor = getActor(req);
  const isStaff = actor.id !== 'guest' && actor.role !== 'customer';
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ reservations: [] });
  const digits = q.replace(/\D/g, '');
  if (!isStaff && !/^mhb-\d{4,}$/i.test(q) && digits.length < 8) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ mã đặt bàn (VD: MHB-1234) hoặc số điện thoại tối thiểu 8 chữ số.' });
  }
  const matches = db.reservations
    .filter((r) => r.code.toLowerCase() === q || (digits.length >= 8 && r.customerPhone.replace(/\D/g, '') === digits))
    .map((r) =>
      isStaff
        ? r
        : {
            id: r.id,
            code: r.code,
            branchId: r.branchId,
            date: r.date,
            time: r.time,
            durationMin: r.durationMin,
            partySize: r.partySize,
            seatingZone: r.seatingZone,
            status: r.status,
            customerName: r.customerName,
            depositRequired: r.depositRequired,
            depositPaid: r.depositPaid,
          }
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
  const branch = db.branches.find((b) => b.id === data.branchId && b.isActive);
  if (!branch) return res.status(400).json({ error: 'Chi nhánh không tồn tại hoặc tạm ngưng nhận đặt bàn.' });

  const [hh, mm] = data.time.split(':').map(Number);
  const mins = hh * 60 + mm;
  if (mins < 10 * 60 || mins > 22 * 60) {
    return res.status(400).json({ error: 'Khung giờ đặt bàn nằm ngoài giờ phục vụ (10:00 – 22:00).' });
  }

  const durationMin = data.partySize >= 8 ? 120 : 90;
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
    (t) => !hasReservationConflict(db, { branchId: data.branchId, date: data.date, time: data.time, durationMin, tableId: t.id })
  );

  if (!chosenTable) {
    return res.status(409).json({
      error:
        candidateTables.length === 0
          ? 'Chi nhánh hiện không có bàn đủ sức chứa cho số khách và khu vực đã chọn.'
          : 'Khung giờ này đã kín bàn phù hợp. Vui lòng chọn giờ khác hoặc khu vực khác.',
    });
  }

  const actor = getActor(req);
  const reservation = {
    id: uid('res'),
    code: `MHB-${Math.floor(100000 + Math.random() * 899999)}`,
    branchId: data.branchId,
    date: data.date,
    time: data.time,
    durationMin,
    partySize: data.partySize,
    seatingZone: data.seatingZone,
    tableId: chosenTable.id,
    status: (data.seatingZone === 'vip' || data.partySize >= 8 ? 'pending' : 'confirmed') as 'pending' | 'confirmed',
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    customerEmail: data.customerEmail || undefined,
    occasion: data.occasion,
    specialRequests: data.specialRequests,
    depositRequired: data.seatingZone === 'vip' ? 1000000 : 0,
    depositPaid: 0,
    customerId: actor.role === 'customer' ? actor.customerId : data.customerId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.reservations.unshift(reservation);
  logAudit(db, data.customerName, actor.role, 'CREATE_RESERVATION', 'RESERVATION', reservation.code, `Đặt bàn ${data.date} ${data.time} (${data.partySize} khách · ${durationMin}p)`);
  saveDb(db);
  res.status(201).json({ reservation, mode: IS_PRODUCTION ? 'production' : 'demo' });
});

app.patch('/api/reservations/:id/status', requirePermission('reservations.manage'), (req, res) => {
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
  const actor = getActor(req);
  const isStaff = actor.id !== 'guest' && actor.role !== 'customer';

  // Enforce staff authorization for privileged order channels & payment methods
  const staffOnlyChannels = new Set(['pos', 'staff_assisted', 'catering']);
  if (staffOnlyChannels.has(input.channel) && !isStaff) {
    return res.status(403).json({ error: 'Kênh bán hàng này yêu cầu quyền nhân viên.' });
  }
  if ((input.paymentMethod === 'cash' || input.paymentMethod === 'corporate_credit') && !isStaff && input.channel !== 'takeaway') {
    return res.status(403).json({ error: 'Phương thức thanh toán này cần nhân viên xác nhận.' });
  }

  // Idempotency guard
  if (input.idempotencyKey) {
    const existing = db.orders.find((o) => o.idempotencyKey === input.idempotencyKey);
    if (existing) return res.json({ order: existing, deduplicated: true });
  }

  const branch = db.branches.find((b) => b.id === input.branchId && b.isActive);
  if (!branch) return res.status(400).json({ error: 'Chi nhánh không tồn tại.' });

  // Server-side authoritative pricing & variant/modifier validation
  const orderItems: Order['items'] = [];
  for (const raw of input.items) {
    const product = db.menuItems.find((m) => m.id === raw.menuItemId);
    if (!product || !product.isAvailable) {
      return res.status(400).json({ error: `Món "${product?.name || raw.menuItemId}" hiện không khả dụng.` });
    }
    let variant = product.variants[0];
    if (raw.variantId) {
      const matched = product.variants.find((v) => v.id === raw.variantId);
      if (!matched) {
        return res.status(400).json({ error: `Phiên bản món không hợp lệ cho "${product.name}".` });
      }
      variant = matched;
    }
    const mods: NonNullable<(typeof product.modifiers)[number]>[] = [];
    for (const mid of raw.modifierIds || []) {
      const matchedMod = product.modifiers.find((m) => m.id === mid);
      if (!matchedMod) {
        return res.status(400).json({ error: `Tùy chọn thêm không hợp lệ cho "${product.name}".` });
      }
      mods.push(matchedMod);
    }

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

  // Promo voucher check (usage count only incremented after all validations succeed)
  let discountAmount = 0;
  let appliedPromo: (typeof db.promotions)[number] | undefined;
  if (input.voucherCode) {
    const promo = db.promotions.find((p) => p.code.toUpperCase() === input.voucherCode!.toUpperCase() && p.isActive);
    if (!promo) return res.status(400).json({ error: 'Mã ưu đãi không tồn tại hoặc đã hết hạn.' });
    if (subtotal < promo.minOrder) {
      return res.status(400).json({ error: `Mã ${promo.code} áp dụng cho đơn từ ${promo.minOrder.toLocaleString('vi-VN')}đ.` });
    }
    discountAmount = Math.min(
      subtotal,
      promo.discountType === 'percent' ? Math.round((subtotal * promo.discountValue) / 100) : promo.discountValue
    );
    appliedPromo = promo;
  }

  // Loyalty redemption check (strict identity verification)
  let loyaltyDiscount = 0;
  let redeemedPts = 0;
  const effectiveCustomerId = isStaff ? input.customerId : actor.customerId;
  if (input.loyaltyPointsToRedeem > 0) {
    if (!effectiveCustomerId || (!isStaff && input.customerId && input.customerId !== actor.customerId)) {
      return res.status(403).json({ error: 'Vui lòng đăng nhập đúng tài khoản thành viên để đổi điểm.' });
    }
    const cust = db.customers.find((c) => c.id === effectiveCustomerId);
    if (!cust || cust.pointsBalance < input.loyaltyPointsToRedeem) {
      return res.status(400).json({ error: 'Số dư điểm thưởng không đủ.' });
    }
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

  if (appliedPromo) appliedPromo.usageCount += 1;

  const deliveryFee = input.channel === 'delivery' ? branch.baseDeliveryFee : 0;
  const taxable = Math.max(0, subtotal - discountAmount - loyaltyDiscount);
  const taxAmount = Math.round(taxable * CONFIGURED_TAX_RATE);
  const totalAmount = taxable + deliveryFee + taxAmount;

  // CRITICAL: Client-submitted payNow=true can NEVER mark production orders as paid.
  const canSimulateInstantPaid = !IS_PRODUCTION && input.payNow && input.paymentMethod !== 'cod';
  const staffConfirmedCash = isStaff && input.payNow && (input.paymentMethod === 'cash' || input.paymentMethod === 'card');
  const markPaid = staffConfirmedCash || canSimulateInstantPaid;

  const order: Order = {
    id: uid('ord'),
    orderNumber: `MH-${26200 + db.orders.length + 1}`,
    idempotencyKey: input.idempotencyKey,
    branchId: input.branchId,
    channel: input.channel,
    status: markPaid ? 'confirmed' : 'pending',
    tableId: input.tableId,
    customerId: effectiveCustomerId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    deliveryAddress: input.deliveryAddress,
    deliveryZone: input.deliveryZone,
    scheduledSlot: input.scheduledSlot,
    items: orderItems,
    subtotal,
    discountAmount,
    voucherCode: appliedPromo?.code,
    loyaltyPointsRedeemed: redeemedPts,
    loyaltyDiscount,
    deliveryFee,
    taxAmount,
    totalAmount,
    paymentMethod: input.paymentMethod,
    paymentStatus: markPaid ? 'paid' : 'unpaid',
    stockDeducted: false,
    journalPosted: false,
    loyaltyAwarded: false,
    note: IS_PRODUCTION ? input.note : `${input.note ? `${input.note} · ` : ''}[DEMO ORDER - Thanh toán mô phỏng]`,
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

app.patch('/api/orders/:id/status', requireAnyPermission(['orders.manage', 'kds.operate', 'pos.operate']), (req, res) => {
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
  const actor = getActor(req);
  const branchId = String(req.query.branchId || 'all');
  const scopedDb = projectDatabaseForRole(db, actor.role);
  const rawAnalytics = computeBusinessAnalytics(db, branchId);
  const canFinance = hasAnyPermission(actor.role, ['finance.view', 'dashboard.executive', 'aop.view']);
  const analytics = canFinance
    ? rawAnalytics
    : {
        ...rawAnalytics,
        totalRevenue: 0,
        grossProfit: 0,
        grossMarginPct: 0,
        wasteCost: 0,
        revenueByChannel: [],
        dailySeries: [],
      };
  res.json({
    analytics,
    db: scopedDb,
    permissions: getPermissionsForRole(actor.role),
    allowedTabs: getAllowedTabs(actor.role),
    mode: APP_MODE,
    persistenceNotice: IS_SERVERLESS
      ? 'Môi trường Serverless Demo sử dụng bộ nhớ tạm (/tmp). Dữ liệu thay đổi có thể đặt lại khi hệ thống khởi động lại.'
      : undefined,
  });
});

app.patch('/api/admin/kds/:id', requirePermission('kds.operate'), (req, res) => {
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

app.patch('/api/admin/tables/:id', requirePermission('floor.manage'), (req, res) => {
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

app.patch('/api/admin/table-requests/:id', requirePermission('floor.manage'), (req, res) => {
  const db = getDb();
  const tr = db.tableRequests.find((t) => t.id === req.params.id);
  if (!tr) return res.status(404).json({ error: 'Không tìm thấy yêu cầu.' });
  tr.status = req.body.status || 'completed';
  if (tr.status === 'completed') tr.completedAt = new Date().toISOString();
  saveDb(db);
  res.json({ tableRequest: tr });
});

app.post('/api/admin/shifts/toggle', requirePermission('shifts.manage'), (req, res) => {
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

app.post('/api/admin/stock-movements', requirePermission('inventory.manage'), (req, res) => {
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

app.post('/api/admin/purchase-orders', requirePermission('procurement.manage'), (req, res) => {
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

app.patch('/api/admin/purchase-orders/:id/advance', requirePermission('procurement.manage'), (req, res) => {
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

app.post('/api/admin/journal-entries', requirePermission('finance.post'), (req, res) => {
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

app.patch('/api/admin/events/:id', requirePermission('events.manage'), (req, res) => {
  const db = getDb();
  const ev = db.eventInquiries.find((e) => e.id === req.params.id);
  if (!ev) return res.status(404).json({ error: 'Không tìm thấy yêu cầu sự kiện.' });
  if (req.body.status) ev.status = req.body.status;
  if (typeof req.body.quotedTotal === 'number') ev.quotedTotal = req.body.quotedTotal;
  ev.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ inquiry: ev });
});

app.patch('/api/admin/menu/:id', requirePermission('menu.manage'), (req, res) => {
  const db = getDb();
  const item = db.menuItems.find((m) => m.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Không tìm thấy món ăn.' });
  if (typeof req.body.price === 'number' && req.body.price > 0) item.price = Math.round(req.body.price);
  if (typeof req.body.isAvailable === 'boolean') item.isAvailable = req.body.isAvailable;
  if (typeof req.body.isSignature === 'boolean') item.isSignature = req.body.isSignature;
  saveDb(db);
  res.json({ menuItem: item });
});

app.patch('/api/admin/cms', requirePermission('cms.manage'), (req, res) => {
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

app.patch('/api/admin/sop/:id', requirePermission('sop.manage'), (req, res) => {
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

app.patch('/api/admin/projects/:id', requirePermission('projects.manage'), (req, res) => {
  const db = getDb();
  const p = db.projectMilestones.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Không tìm thấy hạng mục dự án.' });
  if (req.body.status) p.status = req.body.status;
  if (typeof req.body.progressPct === 'number') p.progressPct = Math.max(0, Math.min(100, req.body.progressPct));
  saveDb(db);
  res.json({ milestone: p });
});

app.patch('/api/admin/tickets/:id', requirePermission('tickets.manage'), (req, res) => {
  const db = getDb();
  const t = db.supportTickets.find((x) => x.id === req.params.id);
  if (!t) return res.status(404).json({ error: 'Không tìm thấy ticket.' });
  if (req.body.status) t.status = req.body.status;
  if (req.body.resolution) t.resolution = req.body.resolution;
  saveDb(db);
  res.json({ ticket: t });
});

app.post('/api/admin/intelligence', requirePermission('intelligence.use'), async (req, res) => {
  const db = getDb();
  const report = await generateIntelligenceReport(db, req.body?.prompt, req.body?.branchId);
  res.json({ report });
});

app.post('/api/admin/demo-reset', requireRoles(['owner', 'platform_admin']), (req, res) => {
  if (IS_PRODUCTION) {
    return res.status(403).json({ error: 'Không thể reset dữ liệu trong môi trường Production.' });
  }
  const actor = getActor(req);
  const fresh = resetDemoDb();
  logAudit(fresh, actor.name, actor.role, 'DEMO_RESET', 'SYSTEM', 'MH-DEMO', 'Khôi phục toàn bộ dữ liệu mẫu về trạng thái gốc');
  saveDb(fresh);
  res.json({ ok: true, lastSeededAt: fresh.lastSeededAt });
});

// Unknown /api/* routes must ALWAYS return JSON 404 (never HTML)
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint không tồn tại.' });
});

// Global safe JSON error handler (never leaks stack traces to clients)
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[API Error]', err instanceof Error ? err.message : err);
  if (res.headersSent) return;
  res.status(500).json({ error: 'Đã xảy ra lỗi tạm thời trên máy chủ.' });
});

export default app;
