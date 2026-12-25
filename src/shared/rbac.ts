import type { AppDatabase, Role } from './types.ts';

export type AdminTabId =
  | 'dashboard'
  | 'pos'
  | 'kds'
  | 'floor'
  | 'supply'
  | 'finance'
  | 'ops'
  | 'intelligence'
  | 'cms';

export type Permission =
  | 'admin.access'
  | 'dashboard.view'
  | 'dashboard.executive'
  | 'pos.operate'
  | 'shifts.manage'
  | 'orders.manage'
  | 'kds.operate'
  | 'floor.manage'
  | 'reservations.manage'
  | 'inventory.manage'
  | 'procurement.manage'
  | 'menu.manage'
  | 'finance.view'
  | 'finance.post'
  | 'aop.view'
  | 'crm.manage'
  | 'marketing.manage'
  | 'events.manage'
  | 'tickets.manage'
  | 'hr.manage'
  | 'sop.manage'
  | 'projects.view'
  | 'projects.manage'
  | 'intelligence.use'
  | 'cms.manage'
  | 'integrations.view'
  | 'audit.view'
  | 'demo.reset';

export const ALL_PERMISSIONS: Permission[] = [
  'admin.access',
  'dashboard.view',
  'dashboard.executive',
  'pos.operate',
  'shifts.manage',
  'orders.manage',
  'kds.operate',
  'floor.manage',
  'reservations.manage',
  'inventory.manage',
  'procurement.manage',
  'menu.manage',
  'finance.view',
  'finance.post',
  'aop.view',
  'crm.manage',
  'marketing.manage',
  'events.manage',
  'tickets.manage',
  'hr.manage',
  'sop.manage',
  'projects.view',
  'projects.manage',
  'intelligence.use',
  'cms.manage',
  'integrations.view',
  'audit.view',
  'demo.reset',
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  platform_admin: ALL_PERMISSIONS,
  owner: ALL_PERMISSIONS,
  general_manager: [
    'admin.access',
    'dashboard.view',
    'dashboard.executive',
    'pos.operate',
    'shifts.manage',
    'orders.manage',
    'kds.operate',
    'floor.manage',
    'reservations.manage',
    'inventory.manage',
    'procurement.manage',
    'menu.manage',
    'finance.view',
    'aop.view',
    'crm.manage',
    'marketing.manage',
    'events.manage',
    'tickets.manage',
    'hr.manage',
    'sop.manage',
    'projects.view',
    'projects.manage',
    'intelligence.use',
    'cms.manage',
    'integrations.view',
    'audit.view',
  ],
  branch_manager: [
    'admin.access',
    'dashboard.view',
    'pos.operate',
    'shifts.manage',
    'orders.manage',
    'kds.operate',
    'floor.manage',
    'reservations.manage',
    'inventory.manage',
    'procurement.manage',
    'crm.manage',
    'events.manage',
    'tickets.manage',
    'hr.manage',
    'sop.manage',
    'intelligence.use',
  ],
  operations_manager: [
    'admin.access',
    'dashboard.view',
    'orders.manage',
    'kds.operate',
    'floor.manage',
    'reservations.manage',
    'inventory.manage',
    'procurement.manage',
    'sop.manage',
    'projects.view',
    'intelligence.use',
  ],
  accountant: [
    'admin.access',
    'dashboard.view',
    'finance.view',
    'finance.post',
    'aop.view',
    'procurement.manage',
    'inventory.manage',
    'audit.view',
    'intelligence.use',
  ],
  cashier: [
    'admin.access',
    'dashboard.view',
    'pos.operate',
    'shifts.manage',
    'orders.manage',
    'floor.manage',
    'reservations.manage',
  ],
  receptionist: [
    'admin.access',
    'dashboard.view',
    'floor.manage',
    'reservations.manage',
    'events.manage',
    'tickets.manage',
  ],
  waiter: [
    'admin.access',
    'floor.manage',
    'orders.manage',
    'reservations.manage',
  ],
  chef: [
    'admin.access',
    'dashboard.view',
    'kds.operate',
    'inventory.manage',
    'menu.manage',
    'sop.manage',
  ],
  kitchen_staff: [
    'admin.access',
    'kds.operate',
    'sop.manage',
  ],
  warehouse_staff: [
    'admin.access',
    'dashboard.view',
    'inventory.manage',
    'procurement.manage',
    'sop.manage',
  ],
  purchasing_staff: [
    'admin.access',
    'dashboard.view',
    'inventory.manage',
    'procurement.manage',
  ],
  hr: [
    'admin.access',
    'dashboard.view',
    'hr.manage',
    'sop.manage',
  ],
  marketing: [
    'admin.access',
    'dashboard.view',
    'crm.manage',
    'marketing.manage',
    'events.manage',
    'cms.manage',
  ],
  customer_service: [
    'admin.access',
    'dashboard.view',
    'crm.manage',
    'reservations.manage',
    'tickets.manage',
  ],
  consulting_partner: [
    'admin.access',
    'dashboard.view',
    'projects.view',
    'projects.manage',
    'sop.manage',
    'aop.view',
    'intelligence.use',
  ],
  auditor: [
    'admin.access',
    'dashboard.view',
    'finance.view',
    'aop.view',
    'audit.view',
    'sop.manage',
    'projects.view',
  ],
  supplier: [
    'admin.access',
    'procurement.manage',
  ],
  customer: [],
};

export interface DemoRoleCard {
  role: Role;
  label: string;
  shortLabel: string;
  desc: string;
  defaultPath: string;
  defaultTab: AdminTabId;
  modules: string[];
}

export const DEMO_ROLE_CARDS: DemoRoleCard[] = [
  {
    role: 'owner',
    label: 'Chủ đầu tư (Owner)',
    shortLabel: 'Owner',
    desc: 'Toàn quyền BI, Tài chính, AOP, CMS, Tích hợp và Dự án',
    defaultPath: '/admin/dashboard',
    defaultTab: 'dashboard',
    modules: ['BI', 'Tài chính', 'AOP', 'CMS', 'Dự án', 'AI'],
  },
  {
    role: 'general_manager',
    label: 'Tổng quản lý (GM)',
    shortLabel: 'GM',
    desc: 'Điều hành tổng thể, Đặt bàn, Kho, SOP, Nhân sự và CMS',
    defaultPath: '/admin/dashboard',
    defaultTab: 'dashboard',
    modules: ['BI', 'POS', 'KDS', 'Kho', 'SOP', 'HR'],
  },
  {
    role: 'cashier',
    label: 'Thu ngân (POS)',
    shortLabel: 'Cashier',
    desc: 'Màn hình bán hàng cảm ứng, đóng/mở ca, sơ đồ bàn',
    defaultPath: '/admin/pos',
    defaultTab: 'pos',
    modules: ['POS', 'Đơn hàng', 'Bàn', 'Đặt chỗ'],
  },
  {
    role: 'chef',
    label: 'Bếp trưởng (KDS)',
    shortLabel: 'Chef',
    desc: 'Điều phối phiếu bếp, định lượng BOM, kiểm soát kho & SOP',
    defaultPath: '/admin/kitchen',
    defaultTab: 'kds',
    modules: ['KDS', 'Kho/BOM', 'Thực đơn', 'SOP'],
  },
  {
    role: 'accountant',
    label: 'Kế toán quản trị',
    shortLabel: 'Accountant',
    desc: 'Sổ cái kép, P&L, kịch bản AOP, phê duyệt PO và Audit',
    defaultPath: '/admin/finance',
    defaultTab: 'finance',
    modules: ['Tài chính', 'Sổ cái', 'AOP', 'PO'],
  },
  {
    role: 'consulting_partner',
    label: 'Đối tác tư vấn',
    shortLabel: 'Partner',
    desc: 'Trung tâm dự án, SOP chuẩn hóa, kịch bản AOP & AI BI',
    defaultPath: '/admin/projects',
    defaultTab: 'ops',
    modules: ['Dự án', 'SOP', 'AOP', 'AI'],
  },
];

export interface AdminTabMeta {
  id: AdminTabId;
  path: string;
  label: string;
  requiredAny: Permission[];
}

export const ADMIN_TABS: AdminTabMeta[] = [
  { id: 'dashboard', path: '/admin/dashboard', label: 'Executive Center', requiredAny: ['dashboard.view'] },
  { id: 'pos', path: '/admin/pos', label: 'POS Bán hàng', requiredAny: ['pos.operate'] },
  { id: 'kds', path: '/admin/kitchen', label: 'Bếp (KDS)', requiredAny: ['kds.operate'] },
  { id: 'floor', path: '/admin/floor-plan', label: 'Bàn & Đặt chỗ', requiredAny: ['floor.manage', 'reservations.manage'] },
  { id: 'supply', path: '/admin/inventory', label: 'Kho & Menu Eng', requiredAny: ['inventory.manage', 'procurement.manage', 'menu.manage'] },
  { id: 'finance', path: '/admin/finance', label: 'Tài chính & AOP', requiredAny: ['finance.view', 'aop.view'] },
  { id: 'ops', path: '/admin/projects', label: 'CRM, HR & Dự án', requiredAny: ['crm.manage', 'hr.manage', 'sop.manage', 'projects.view', 'events.manage', 'tickets.manage', 'marketing.manage'] },
  { id: 'intelligence', path: '/admin/intelligence', label: 'AI Intelligence', requiredAny: ['intelligence.use'] },
  { id: 'cms', path: '/admin/cms', label: 'CMS & Tích hợp', requiredAny: ['cms.manage', 'integrations.view'] },
];

export interface AdminRouteMatch {
  tab: AdminTabId;
  canonicalPath: string;
  label: string;
  subSection?: string;
  requiredAny: Permission[];
}

export const ADMIN_ROUTE_MAP: Record<string, AdminRouteMatch> = {
  '/admin': { tab: 'dashboard', canonicalPath: '/admin/dashboard', label: 'Executive Center', requiredAny: ['dashboard.view'] },
  '/admin/dashboard': { tab: 'dashboard', canonicalPath: '/admin/dashboard', label: 'Executive Center', requiredAny: ['dashboard.view'] },
  '/admin/pos': { tab: 'pos', canonicalPath: '/admin/pos', label: 'POS Bán hàng', requiredAny: ['pos.operate'] },
  '/admin/kitchen': { tab: 'kds', canonicalPath: '/admin/kitchen', label: 'Điều phối Bếp (KDS)', requiredAny: ['kds.operate'] },
  '/admin/reservations': { tab: 'floor', canonicalPath: '/admin/reservations', label: 'Quản lý Đặt chỗ', subSection: 'reservations', requiredAny: ['reservations.manage', 'floor.manage'] },
  '/admin/floor-plan': { tab: 'floor', canonicalPath: '/admin/floor-plan', label: 'Sơ đồ Bàn', subSection: 'floor', requiredAny: ['floor.manage', 'reservations.manage'] },
  '/admin/orders': { tab: 'pos', canonicalPath: '/admin/orders', label: 'Quản lý Đơn hàng', subSection: 'orders', requiredAny: ['orders.manage', 'pos.operate'] },
  '/admin/inventory': { tab: 'supply', canonicalPath: '/admin/inventory', label: 'Kho Nguyên liệu', subSection: 'inventory', requiredAny: ['inventory.manage'] },
  '/admin/procurement': { tab: 'supply', canonicalPath: '/admin/procurement', label: 'Mua hàng (PO)', subSection: 'procurement', requiredAny: ['procurement.manage'] },
  '/admin/menu': { tab: 'supply', canonicalPath: '/admin/menu', label: 'Thực đơn & Menu Eng', subSection: 'menu', requiredAny: ['menu.manage', 'inventory.manage'] },
  '/admin/finance': { tab: 'finance', canonicalPath: '/admin/finance', label: 'Tài chính Tổng hợp', subSection: 'finance', requiredAny: ['finance.view'] },
  '/admin/accounting': { tab: 'finance', canonicalPath: '/admin/accounting', label: 'Kế toán Sổ cái', subSection: 'accounting', requiredAny: ['finance.view', 'finance.post'] },
  '/admin/aop': { tab: 'finance', canonicalPath: '/admin/aop', label: 'Kịch bản AOP', subSection: 'aop', requiredAny: ['aop.view', 'finance.view'] },
  '/admin/crm': { tab: 'ops', canonicalPath: '/admin/crm', label: 'Khách hàng & CRM', subSection: 'crm', requiredAny: ['crm.manage'] },
  '/admin/marketing': { tab: 'ops', canonicalPath: '/admin/marketing', label: 'Chiến dịch Marketing', subSection: 'marketing', requiredAny: ['marketing.manage', 'crm.manage'] },
  '/admin/hr': { tab: 'ops', canonicalPath: '/admin/hr', label: 'Nhân sự & Ca trực', subSection: 'hr', requiredAny: ['hr.manage'] },
  '/admin/sop': { tab: 'ops', canonicalPath: '/admin/sop', label: 'SOP & Vận hành', subSection: 'sop', requiredAny: ['sop.manage'] },
  '/admin/quality': { tab: 'ops', canonicalPath: '/admin/quality', label: 'Quản lý Chất lượng', subSection: 'sop', requiredAny: ['sop.manage'] },
  '/admin/projects': { tab: 'ops', canonicalPath: '/admin/projects', label: 'Trung tâm Dự án', subSection: 'projects', requiredAny: ['projects.view', 'projects.manage'] },
  '/admin/intelligence': { tab: 'intelligence', canonicalPath: '/admin/intelligence', label: 'AI Intelligence', requiredAny: ['intelligence.use'] },
  '/admin/cms': { tab: 'cms', canonicalPath: '/admin/cms', label: 'Quản trị CMS', subSection: 'cms', requiredAny: ['cms.manage'] },
  '/admin/settings': { tab: 'cms', canonicalPath: '/admin/settings', label: 'Cài đặt Hệ thống', subSection: 'cms', requiredAny: ['cms.manage', 'integrations.view'] },
  '/admin/integrations': { tab: 'cms', canonicalPath: '/admin/integrations', label: 'Tích hợp API', subSection: 'integrations', requiredAny: ['integrations.view', 'cms.manage'] },
};

export function getPermissionsForRole(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] || [];
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return getPermissionsForRole(role).includes(permission);
}

export function hasAnyPermission(role: Role, permissions: Permission[]): boolean {
  const granted = getPermissionsForRole(role);
  return permissions.some((p) => granted.includes(p));
}

export function getAllowedTabs(role: Role): AdminTabId[] {
  return ADMIN_TABS.filter((tab) => hasAnyPermission(role, tab.requiredAny)).map((tab) => tab.id);
}

export function getDefaultAdminPath(role: Role): string {
  const card = DEMO_ROLE_CARDS.find((r) => r.role === role);
  if (card) return card.defaultPath;
  const firstTab = ADMIN_TABS.find((t) => hasAnyPermission(role, t.requiredAny));
  return firstTab?.path || '/admin/dashboard';
}

export function getRoleDisplayLabel(role: Role): string {
  const card = DEMO_ROLE_CARDS.find((r) => r.role === role);
  if (card) return card.label;
  return role.replace(/_/g, ' ');
}

export function resolveAdminRoute(pathname: string): AdminRouteMatch | null {
  const clean = (pathname.split('?')[0] || '/admin').replace(/\/+$/, '') || '/admin';
  return ADMIN_ROUTE_MAP[clean] || null;
}

export function canAccessAdminPath(role: Role, pathname: string): boolean {
  if (!hasPermission(role, 'admin.access')) return false;
  const match = resolveAdminRoute(pathname);
  if (!match) return false;
  return hasAnyPermission(role, match.requiredAny);
}

/**
 * Returns a role-scoped projection of AppDatabase so non-privileged roles
 * never receive unrelated PII, payroll, ledger entries, or internal costs.
 */
export function projectDatabaseForRole(db: AppDatabase, role: Role): AppDatabase {
  const canFinance = hasPermission(role, 'finance.view');
  const canAop = hasPermission(role, 'aop.view');
  const canHr = hasPermission(role, 'hr.manage');
  const canCrm = hasAnyPermission(role, ['crm.manage', 'marketing.manage', 'events.manage', 'tickets.manage']);
  const canFrontOffice = hasAnyPermission(role, ['pos.operate', 'orders.manage', 'floor.manage', 'reservations.manage']);
  const canCost = hasAnyPermission(role, ['finance.view', 'inventory.manage', 'dashboard.executive']);
  const canAudit = hasPermission(role, 'audit.view');
  const canProjects = hasPermission(role, 'projects.view');
  const canIntegrations = hasPermission(role, 'integrations.view');

  return {
    ...db,
    menuItems: canCost ? db.menuItems : db.menuItems.map((m) => ({ ...m, cost: 0 })),
    customers: canCrm || canFrontOffice ? db.customers : [],
    loyaltyTransactions: canCrm || canFinance ? db.loyaltyTransactions : [],
    giftCards: canFinance || canCrm || canFrontOffice ? db.giftCards : [],
    employees: canHr ? db.employees : [],
    accounts: canFinance ? db.accounts : [],
    journalEntries: canFinance ? db.journalEntries : [],
    aopScenarios: canAop || canFinance ? db.aopScenarios : [],
    campaigns: canCrm || hasPermission(role, 'dashboard.executive') ? db.campaigns : [],
    projectMilestones: canProjects
      ? db.projectMilestones
      : db.projectMilestones.map((p) => ({ ...p, budget: 0, actualCost: 0 })),
    integrations: canIntegrations
      ? db.integrations
      : db.integrations.map((i) => ({ ...i, instructions: '' })),
    auditLogs: canAudit ? db.auditLogs : [],
  };
}
