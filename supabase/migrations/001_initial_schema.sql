-- ============================================================================
-- MALAY HOUSE & MALAY HOUSE 360 — PRODUCTION POSTGRESQL / SUPABASE SCHEMA
-- Status: Ready to apply when migrating from Demo Mode JSON to Supabase.
-- Note: Demo Mode continues to run independently without Supabase credentials.
-- ============================================================================

create extension if not exists "pgcrypto";

create table if not exists public.branches (
  id text primary key,
  code text unique not null,
  name text not null,
  address text not null,
  city text not null,
  phone text,
  email text,
  opening_hours text not null,
  delivery_radius_km numeric(6,2) not null default 8,
  min_delivery_order integer not null default 150000,
  base_delivery_fee integer not null default 25000,
  seats integer not null default 80,
  vip_rooms integer not null default 2,
  is_active boolean not null default true,
  is_demo_address boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_categories (
  id text primary key,
  slug text unique not null,
  name jsonb not null,
  description jsonb not null,
  sort_order integer not null default 0
);

create table if not exists public.menu_items (
  id text primary key,
  sku text unique not null,
  category_id text not null references public.menu_categories(id),
  name text not null,
  display_name jsonb not null,
  description jsonb not null,
  origin_region text,
  price integer not null check (price >= 0),
  cost integer not null check (cost >= 0),
  image_url text,
  serving_size text,
  spice_level smallint not null default 0 check (spice_level between 0 and 5),
  allergens jsonb not null default '[]'::jsonb,
  dietary jsonb not null default '[]'::jsonb,
  station text not null default 'hot_kitchen',
  is_signature boolean not null default false,
  is_best_seller boolean not null default false,
  is_available boolean not null default true,
  variants jsonb not null default '[]'::jsonb,
  modifiers jsonb not null default '[]'::jsonb,
  pairing_ids jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.dining_tables (
  id text primary key,
  branch_id text not null references public.branches(id),
  code text unique not null,
  floor text not null,
  zone text not null,
  capacity integer not null check (capacity > 0),
  status text not null default 'available',
  qr_code text unique not null
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  full_name text not null,
  phone text,
  email text unique,
  tier text not null default 'member',
  points_balance integer not null default 0 check (points_balance >= 0),
  consent_marketing boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  branch_id text not null references public.branches(id),
  table_id text references public.dining_tables(id),
  customer_id uuid references public.customers(id),
  reservation_date date not null,
  reservation_time time not null,
  duration_min integer not null default 90 check (duration_min in (60, 90, 120, 150, 180)),
  party_size integer not null check (party_size between 1 and 40),
  seating_zone text not null default 'any',
  status text not null default 'pending',
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  occasion text,
  special_requests text,
  deposit_required integer not null default 0,
  deposit_paid integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reservations_slot
  on public.reservations(branch_id, reservation_date, table_id, status);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  idempotency_key text unique,
  branch_id text not null references public.branches(id),
  table_id text references public.dining_tables(id),
  customer_id uuid references public.customers(id),
  channel text not null,
  status text not null default 'pending',
  payment_method text not null,
  payment_status text not null default 'unpaid',
  payment_provider_ref text,
  subtotal integer not null check (subtotal >= 0),
  discount_amount integer not null default 0 check (discount_amount >= 0),
  loyalty_discount integer not null default 0 check (loyalty_discount >= 0),
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  tax_rate numeric(6,4) not null default 0.0800,
  tax_amount integer not null default 0 check (tax_amount >= 0),
  total_amount integer not null check (total_amount >= 0),
  voucher_code text,
  customer_name text not null,
  customer_phone text not null,
  delivery_address text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id text not null references public.menu_items(id),
  name_snapshot text not null,
  unit_price_snapshot integer not null,
  unit_cost_snapshot integer not null,
  qty integer not null check (qty > 0),
  variant_name text,
  modifiers jsonb not null default '[]'::jsonb,
  note text,
  station text not null,
  status text not null default 'pending'
);

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  provider text not null,
  provider_txn_id text unique,
  amount integer not null,
  status text not null,
  verified_webhook boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id),
  type text not null,
  points_delta integer not null,
  reference_id text not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  branch_id text not null references public.branches(id),
  description text not null,
  reference_type text not null,
  reference_id text not null,
  lines jsonb not null,
  total_debit integer not null,
  total_credit integer not null,
  check (total_debit = total_credit and total_debit > 0),
  created_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_name text not null,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details text,
  created_at timestamptz not null default now()
);

-- Enable RLS across sensitive tables (policies configured during Supabase Auth rollout)
alter table public.customers enable row level security;
alter table public.reservations enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.loyalty_transactions enable row level security;
alter table public.journal_entries enable row level security;
alter table public.audit_logs enable row level security;
