-- ============================================================================
-- Aura Store — Migration 0001: Normalized PostgreSQL Schema & RBAC Foundation
-- Money is stored exclusively in integer minor units (INR paise, bigint).
-- Passwords are NEVER stored in public tables (handled by Supabase Auth).
-- Roles are stored in public.user_roles — NEVER in user-editable user_metadata.
-- ============================================================================

create extension if not exists pgcrypto;

-- Non-exposed schema for privileged RBAC helper functions
create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum ('customer', 'support', 'manager', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum (
    'pending_payment', 'payment_initiated', 'paid',
    'processing', 'shipped', 'delivered', 'cancelled', 'refunded'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum (
    'created', 'authorized', 'captured', 'failed', 'refunded'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Updated-at trigger helper
-- ----------------------------------------------------------------------------
create or replace function app_private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Profiles & RBAC Roles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (phone is null or phone ~ '^[+]?[0-9\s-]{8,18}$'),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Internal RBAC check in non-exposed schema (prevents public RPC exposure)
create or replace function app_private.has_role(allowed_roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = any(allowed_roles)
  );
$$;

revoke execute on function app_private.has_role(public.app_role[]) from public;
grant usage on schema app_private to authenticated;
grant execute on function app_private.has_role(public.app_role[]) to authenticated;

-- Auto-provision profile + default 'customer' role on signup
-- NEVER reads roles from user-editable raw_user_meta_data
create or replace function app_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(left(new.raw_user_meta_data ->> 'full_name', 120), ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'customer'::public.app_role)
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function app_private.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. Catalog: Categories, Products, Variants, Inventory, Coupons
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '',
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  category_id uuid not null references public.categories(id) on delete restrict,
  brand text not null check (char_length(brand) between 1 and 80),
  name text not null check (char_length(name) between 2 and 160),
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique check (sku ~ '^[A-Z0-9_-]{3,48}$'),
  label text not null check (char_length(label) between 1 and 120),
  color_name text,
  storage_option text,
  price_paise bigint not null check (price_paise > 0 and price_paise <= 500000000),
  mrp_paise bigint not null check (mrp_paise >= price_paise),
  currency char(3) not null default 'INR' check (currency = 'INR'),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inventory (
  variant_id uuid primary key references public.product_variants(id) on delete cascade,
  stock_qty integer not null default 0 check (stock_qty >= 0),
  reserved_qty integer not null default 0 check (reserved_qty >= 0 and reserved_qty <= stock_qty),
  updated_at timestamptz not null default now()
);

create table if not exists public.coupons (
  code text primary key check (code ~ '^[A-Z0-9]{3,24}$'),
  description text not null default '',
  discount_type text not null check (discount_type in ('percent', 'flat_paise')),
  discount_value bigint not null check (discount_value > 0),
  min_order_paise bigint not null default 0 check (min_order_paise >= 0),
  max_discount_paise bigint check (max_discount_paise is null or max_discount_paise > 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Customer Shopping State: Carts, Wishlists, Addresses
-- ----------------------------------------------------------------------------
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  wishlist_id uuid not null references public.wishlists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (wishlist_id, product_id)
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 40),
  recipient_name text not null check (char_length(recipient_name) between 2 and 120),
  phone text not null check (phone ~ '^[+]?[0-9\s-]{8,18}$'),
  line1 text not null check (char_length(line1) between 4 and 240),
  city text not null check (char_length(city) between 2 and 80),
  state text not null check (char_length(state) between 2 and 80),
  pin_code text not null check (pin_code ~ '^[1-9][0-9]{5}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. Orders, Historical Order Items, Payments (NO Card/CVV columns!)
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique check (order_number ~ '^AUR-[0-9]{4}-[A-F0-9]{6}$'),
  user_id uuid not null references auth.users(id) on delete restrict,
  address_snapshot jsonb not null,
  status public.order_status not null default 'pending_payment',
  currency char(3) not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise >= 0),
  discount_paise bigint not null default 0 check (discount_paise >= 0 and discount_paise <= subtotal_paise),
  shipping_paise bigint not null default 0 check (shipping_paise >= 0),
  total_paise bigint not null check (total_paise = subtotal_paise - discount_paise + shipping_paise),
  coupon_code text references public.coupons(code) on delete set null,
  idempotency_key text unique check (idempotency_key is null or char_length(idempotency_key) between 8 and 128),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  -- Historical snapshots preserve billing accuracy even if product prices change later
  product_name_snapshot text not null,
  variant_label_snapshot text not null,
  sku_snapshot text not null,
  unit_price_paise bigint not null check (unit_price_paise > 0),
  quantity integer not null check (quantity between 1 and 20),
  line_total_paise bigint not null check (line_total_paise = unit_price_paise * quantity),
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  provider text not null check (provider in ('razorpay', 'upi_manual')),
  provider_order_id text unique,
  provider_payment_id text unique,
  utr_reference text check (utr_reference is null or utr_reference ~ '^[A-Z0-9]{10,22}$'),
  amount_paise bigint not null check (amount_paise > 0),
  currency char(3) not null default 'INR' check (currency = 'INR'),
  status public.payment_status not null default 'created',
  signature_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. Reviews & Audit Logs
-- ----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  title text not null default '' check (char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 2000),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(action) between 2 and 80),
  target_table text not null check (char_length(target_table) between 2 and 60),
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Indexes & Triggers
-- ----------------------------------------------------------------------------
create index if not exists idx_user_roles_user_id on public.user_roles(user_id);
create index if not exists idx_products_category_id on public.products(category_id);
create index if not exists idx_variants_product_id on public.product_variants(product_id);
create index if not exists idx_cart_items_cart_id on public.cart_items(cart_id);
create index if not exists idx_wishlist_items_wishlist_id on public.wishlist_items(wishlist_id);
create index if not exists idx_addresses_user_id on public.addresses(user_id);
create index if not exists idx_orders_user_id_created on public.orders(user_id, created_at desc);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_payments_order_id on public.payments(order_id);
create index if not exists idx_payments_user_id on public.payments(user_id);
create index if not exists idx_reviews_product_id on public.reviews(product_id);
create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);

do $$
declare tbl text;
begin
  foreach tbl in array array[
    'profiles','categories','products','product_variants','inventory',
    'carts','cart_items','wishlists','wishlist_items','addresses',
    'orders','payments','reviews'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function app_private.set_updated_at();',
      tbl, tbl
    );
  end loop;
end $$;
