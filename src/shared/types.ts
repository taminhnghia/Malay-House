export type Language = 'vi' | 'en' | 'ms' | 'zh' | 'ja' | 'ko';
export type Currency = 'VND' | 'MYR' | 'USD';

export type LocalizedText = Record<Language, string>;

export type Role =
  | 'platform_admin'
  | 'consulting_partner'
  | 'owner'
  | 'general_manager'
  | 'branch_manager'
  | 'operations_manager'
  | 'accountant'
  | 'cashier'
  | 'receptionist'
  | 'waiter'
  | 'chef'
  | 'kitchen_staff'
  | 'warehouse_staff'
  | 'purchasing_staff'
  | 'hr'
  | 'marketing'
  | 'customer_service'
  | 'auditor'
  | 'supplier'
  | 'customer';

export type BusinessLineKey =
  | 'dine_in'
  | 'takeaway'
  | 'delivery'
  | 'qr_ordering'
  | 'pre_order'
  | 'business_lunch'
  | 'family_dining'
  | 'group_dining'
  | 'private_dining'
  | 'vip_rooms'
  | 'corporate_dining'
  | 'birthdays'
  | 'events'
  | 'catering'
  | 'gift_cards'
  | 'retail_products'
  | 'loyalty'
  | 'workshops'
  | 'cultural_experiences'
  | 'franchise';

export type KitchenStation =
  | 'hot_kitchen'
  | 'cold_kitchen'
  | 'grill'
  | 'rice_noodles'
  | 'beverage_bar'
  | 'desserts'
  | 'packing';

export type OrderChannel =
  | 'website'
  | 'pwa'
  | 'pos'
  | 'qr_table'
  | 'takeaway'
  | 'delivery'
  | 'pre_order'
  | 'catering'
  | 'staff_assisted';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled'
  | 'refunded';

export type ReservationStatus =
  | 'requested'
  | 'pending'
  | 'confirmed'
  | 'seated'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export type TableStatus =
  | 'available'
  | 'reserved'
  | 'occupied'
  | 'ordering'
  | 'dining'
  | 'awaiting_payment'
  | 'cleaning'
  | 'unavailable';

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  openingHours: string;
  seatingCapacity: number;
  vipRooms: number;
  deliveryRadiusKm: number;
  baseDeliveryFee: number;
  minDeliveryOrder: number;
  isActive: boolean;
  isDemo: boolean;
}

export interface MenuCategory {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  sortOrder: number;
  imageUrl?: string;
}

export interface ProductModifier {
  id: string;
  name: string;
  priceDelta: number;
}

export interface ProductVariant {
  id: string;
  name: string;
  priceDelta: number;
}

export interface MenuItem {
  id: string;
  sku: string;
  categoryId: string;
  slug: string;
  name: string;
  displayName: LocalizedText;
  description: LocalizedText;
  originRegion?: string;
  price: number; // VND
  cost: number; // VND theoretical cost
  imageUrl: string;
  isSignature: boolean;
  isChefChoice: boolean;
  isPopular: boolean;
  isNew: boolean;
  mealPeriods: Array<'breakfast' | 'lunch' | 'dinner' | 'all_day'>;
  channels: OrderChannel[];
  branchIds: string[];
  servingSize: string;
  prepTimeMin: number;
  spiceLevel: 0 | 1 | 2 | 3;
  allergens: string[];
  dietary: string[];
  station: KitchenStation;
  variants: ProductVariant[];
  modifiers: ProductModifier[];
  pairingIds: string[];
  courseType: 'appetizer' | 'main' | 'rice_noodle' | 'side' | 'beverage' | 'dessert' | 'combo';
  isAvailable: boolean;
  rating: number;
  soldCount90d: number;
}

export interface Ingredient {
  id: string;
  sku: string;
  name: string;
  category: 'protein' | 'produce' | 'spice' | 'dry_goods' | 'dairy_coconut' | 'beverage' | 'packaging';
  unit: string;
  unitCost: number;
  stockQty: number;
  minStock: number;
  safetyStock: number;
  warehouse: string;
  batchNo: string;
  expiryDate: string;
  supplierId: string;
}

export interface RecipeLine {
  ingredientId: string;
  quantity: number;
  unit: string;
  lossPct: number;
}

export interface Recipe {
  id: string;
  menuItemId: string;
  version: string;
  yieldPortions: number;
  packagingCost: number;
  laborEstimate: number;
  instructions: string;
  platingNotes: string;
  lines: RecipeLine[];
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  ingredientId: string;
  branchId: string;
  type: 'receipt' | 'sale_deduction' | 'issue' | 'transfer' | 'adjustment' | 'waste' | 'damage' | 'return';
  qtyDelta: number;
  unitCost: number;
  referenceType: string;
  referenceId: string;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  category: string;
  contactName: string;
  phone: string;
  email: string;
  paymentTerms: string;
  rating: number;
  outstandingBalance: number;
  isApproved: boolean;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  branchId: string;
  status: 'requested' | 'approved' | 'ordered' | 'received' | 'invoiced' | 'paid' | 'cancelled';
  items: Array<{ ingredientId: string; qty: number; unitCost: number; receivedQty: number }>;
  totalAmount: number;
  note: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiningTable {
  id: string;
  branchId: string;
  code: string;
  floor: string;
  zone: 'indoor' | 'outdoor' | 'vip' | 'bar';
  shape: 'square' | 'round' | 'rectangle' | 'vip_room';
  capacity: number;
  x: number;
  y: number;
  width: number;
  height: number;
  status: TableStatus;
  activeSessionToken?: string;
  activeOrderId?: string;
  assignedWaiter?: string;
  qrCode: string;
}

export interface TableRequest {
  id: string;
  tableId: string;
  branchId: string;
  type: 'waiter' | 'water' | 'utensils' | 'bill' | 'feedback';
  note?: string;
  status: 'open' | 'acknowledged' | 'completed';
  createdAt: string;
  completedAt?: string;
}

export interface Reservation {
  id: string;
  code: string;
  branchId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMin: number;
  partySize: number;
  seatingZone: 'indoor' | 'outdoor' | 'vip' | 'any';
  tableId?: string;
  status: ReservationStatus;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  occasion?: string;
  specialRequests?: string;
  depositRequired: number;
  depositPaid: number;
  customerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  unitCost: number;
  qty: number;
  variantName?: string;
  modifiers: string[];
  note?: string;
  station: KitchenStation;
  participantName?: string;
  status: 'pending' | 'preparing' | 'ready' | 'served';
}

export interface Order {
  id: string;
  orderNumber: string;
  idempotencyKey?: string;
  branchId: string;
  channel: OrderChannel;
  status: OrderStatus;
  tableId?: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: string;
  deliveryZone?: string;
  scheduledSlot?: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  voucherCode?: string;
  loyaltyPointsRedeemed: number;
  loyaltyDiscount: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: 'cash' | 'card' | 'bank_qr' | 'e_wallet' | 'corporate_credit' | 'gift_card' | 'cod';
  paymentStatus: 'unpaid' | 'paid' | 'partially_paid' | 'refunded';
  stockDeducted: boolean;
  journalPosted: boolean;
  loyaltyAwarded: boolean;
  note?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  isHistoricalDemo?: boolean;
}

export interface KitchenTicket {
  id: string;
  ticketNumber: string;
  orderId: string;
  orderNumber: string;
  branchId: string;
  channel: OrderChannel;
  tableCode?: string;
  station: KitchenStation;
  priority: 'normal' | 'high' | 'rush';
  allergens: string[];
  items: Array<{ orderItemId: string; name: string; qty: number; modifiers: string[]; note?: string }>;
  status: 'new' | 'accepted' | 'preparing' | 'ready' | 'served' | 'cancelled';
  targetMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShiftRecord {
  id: string;
  branchId: string;
  openedBy: string;
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  expectedCash: number;
  actualCash?: number;
  status: 'open' | 'closed';
  note?: string;
}

export interface GroupOrderSession {
  id: string;
  token: string;
  branchId: string;
  hostName: string;
  status: 'open' | 'locked' | 'submitted' | 'expired';
  expiresAt: string;
  items: Array<{
    id: string;
    participantName: string;
    menuItemId: string;
    name: string;
    price: number;
    qty: number;
    note?: string;
  }>;
  createdAt: string;
}

export interface EventPackage {
  id: string;
  name: string;
  type: 'vip_dining' | 'birthday' | 'corporate' | 'family' | 'catering' | 'workshop';
  minGuests: number;
  maxGuests: number;
  pricePerGuest: number;
  highlights: string[];
  description: string;
}

export interface EventInquiry {
  id: string;
  code: string;
  branchId: string;
  eventType: string;
  eventDate: string;
  guestCount: number;
  venuePreference: string;
  budgetPerGuest: number;
  packageId?: string;
  seatingArrangement?: string;
  decorNeeds?: string;
  equipmentNeeds?: string;
  specialRequests?: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  companyName?: string;
  status:
    | 'inquiry'
    | 'consultation'
    | 'quotation'
    | 'approved'
    | 'deposit_paid'
    | 'confirmed'
    | 'completed'
    | 'cancelled';
  quotedTotal: number;
  depositAmount: number;
  assignedStaff?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  code: string;
  fullName: string;
  email: string;
  phone: string;
  tier: 'Member' | 'Silver' | 'Gold' | 'Platinum' | 'Royal';
  pointsBalance: number;
  lifetimeSpend: number;
  visitCount: number;
  birthday?: string;
  tasteConsent: boolean;
  preferredSpice?: number;
  allergens?: string[];
  isCorporate?: boolean;
  companyName?: string;
  creditLimit?: number;
  segment: string;
  joinedAt: string;
}

export interface LoyaltyTransaction {
  id: string;
  customerId: string;
  type: 'earn' | 'redeem' | 'adjust' | 'reversal' | 'birthday_bonus' | 'referral';
  pointsDelta: number;
  referenceId: string;
  note: string;
  createdAt: string;
}

export interface GiftCard {
  id: string;
  code: string;
  initialValue: number;
  balance: number;
  status: 'active' | 'redeemed' | 'expired';
  purchaserName: string;
  recipientName: string;
  createdAt: string;
}

export interface Promotion {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrder: number;
  channel: 'all' | OrderChannel;
  validUntil: string;
  isActive: boolean;
  usageCount: number;
}

export interface Campaign {
  id: string;
  name: string;
  channel: string;
  budget: number;
  spent: number;
  attributedRevenue: number;
  conversions: number;
  status: 'draft' | 'active' | 'completed';
  utmCampaign: string;
}

export interface SupportTicket {
  id: string;
  ticketNo: string;
  customerName: string;
  customerContact: string;
  category: 'inquiry' | 'reservation' | 'order' | 'event' | 'complaint' | 'refund';
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'resolved';
  subject: string;
  message: string;
  assignedTo?: string;
  resolution?: string;
  createdAt: string;
}

export interface Account {
  code: string;
  name: string;
  type: 'asset' | 'liability' | 'equity' | 'revenue' | 'cogs' | 'expense';
  balance: number;
}

export interface JournalLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  entryNumber: string;
  date: string;
  branchId: string;
  description: string;
  referenceType: string;
  referenceId: string;
  lines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
  status: 'draft' | 'posted' | 'reversed';
  createdBy: string;
  createdAt: string;
}

export interface AOPScenario {
  id: 'conservative' | 'base' | 'growth';
  name: string;
  monthlyCovers: number;
  avgOrderValue: number;
  foodCostPct: number;
  laborCostPct: number;
  rentMonthly: number;
  utilitiesMonthly: number;
  marketingPct: number;
  otherOpexMonthly: number;
  capexInitial: number;
  yoyGrowthPct: number;
}

export interface Employee {
  id: string;
  code: string;
  fullName: string;
  role: Role;
  position: string;
  department: 'executive' | 'front_of_house' | 'kitchen' | 'bar' | 'supply' | 'finance' | 'marketing' | 'hr';
  branchId: string;
  baseSalaryMonthly: number;
  shiftToday: 'morning' | 'afternoon' | 'full' | 'off';
  attendanceStatus: 'present' | 'late' | 'absent' | 'leave';
  phone: string;
}

export interface SOPChecklist {
  id: string;
  code: string;
  category: 'opening' | 'closing' | 'food_safety' | 'allergy' | 'receiving' | 'cleaning' | 'service' | 'cash';
  title: string;
  branchId: string;
  assignedRole: string;
  frequency: 'daily' | 'weekly' | 'per_shift';
  status: 'pending' | 'completed' | 'flagged';
  temperatureLog?: string;
  completedBy?: string;
  updatedAt: string;
}

export interface Asset {
  id: string;
  code: string;
  name: string;
  category: 'kitchen_equipment' | 'cold_storage' | 'hvac' | 'pos_hardware' | 'furniture';
  branchId: string;
  purchaseCost: number;
  warrantyUntil: string;
  status: 'operational' | 'maintenance_due' | 'under_repair';
  nextMaintenance: string;
}

export interface ProjectMilestone {
  id: string;
  phase: string;
  title: string;
  owner: string;
  startWeek: number;
  durationWeeks: number;
  budgetAllocated: number;
  actualCost: number;
  progressPct: number;
  status: 'planned' | 'in_progress' | 'pending_approval' | 'approved';
  clientVisible: boolean;
  deliverableSummary: string;
}

export interface CulturalRegion {
  id: string;
  name: string;
  subtitle: string;
  signatureTradition: string;
  description: string;
  keyIngredients: string[];
  linkedMenuItemIds: string[];
  imageUrl: string;
}

export interface JournalArticle {
  id: string;
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  body: string;
  publishedAt: string;
  readTimeMin: number;
  imageUrl: string;
  isDemoContent: boolean;
}

export interface HomepageSectionConfig {
  id: string;
  label: string;
  enabled: boolean;
  sortOrder: number;
}

export interface CMSConfig {
  brandName: string;
  tagline: LocalizedText;
  heroHeadline: LocalizedText;
  heroSubheadline: LocalizedText;
  announcementBar: LocalizedText;
  showAnnouncementBar: boolean;
  heroImageUrl: string;
  primaryColor: string;
  secondaryColor: string;
  creamColor: string;
  woodColor: string;
  charcoalColor: string;
  homepageSections: HomepageSectionConfig[];
  businessLines: Record<BusinessLineKey, boolean>;
  status: 'draft' | 'published';
  version: number;
  updatedAt: string;
  updatedBy: string;
}

export interface IntegrationConfig {
  id: string;
  name: string;
  category: string;
  status: 'active_demo' | 'configured' | 'not_configured' | 'disabled';
  envVars: string[];
  instructions: string;
  demoMode: boolean;
  lastChecked?: string;
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRole: Role;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  branchId?: string;
  customerId?: string;
}

export interface AppDatabase {
  version: number;
  lastSeededAt: string;
  branches: Branch[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  ingredients: Ingredient[];
  recipes: Recipe[];
  stockMovements: StockMovement[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  tables: DiningTable[];
  tableRequests: TableRequest[];
  reservations: Reservation[];
  orders: Order[];
  kitchenTickets: KitchenTicket[];
  shifts: ShiftRecord[];
  groupSessions: GroupOrderSession[];
  eventPackages: EventPackage[];
  eventInquiries: EventInquiry[];
  customers: Customer[];
  loyaltyTransactions: LoyaltyTransaction[];
  giftCards: GiftCard[];
  promotions: Promotion[];
  campaigns: Campaign[];
  supportTickets: SupportTicket[];
  accounts: Account[];
  journalEntries: JournalEntry[];
  aopScenarios: AOPScenario[];
  employees: Employee[];
  sopChecklists: SOPChecklist[];
  assets: Asset[];
  projectMilestones: ProjectMilestone[];
  culturalRegions: CulturalRegion[];
  journalArticles: JournalArticle[];
  cms: CMSConfig;
  integrations: IntegrationConfig[];
  auditLogs: AuditLog[];
  demoNote: string;
}

export interface IntelligenceReport {
  generatedAt: string;
  mode: 'ai_gemini' | 'deterministic_rules';
  summary: string;
  highlights: string[];
  alerts: string[];
  recommendations: string[];
  citations: string[];
  metrics: {
    revenue90d: number;
    grossMarginPct: number;
    avgOrderValue: number;
    lowStockCount: number;
    pendingReservations: number;
    openTickets: number;
    topDishName: string;
    wasteCost90d: number;
  };
}
