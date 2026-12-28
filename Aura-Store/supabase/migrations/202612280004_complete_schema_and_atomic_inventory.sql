-- ============================================================================
-- Aura Store — Migration 0004: Complete Schema, Atomic Inventory & Dedup Tables
-- Adds: product_images, notifications, webhook_events, account_deletion_requests
-- Extends: order_status enum (packed, out_for_delivery)
-- Adds: atomic FOR UPDATE inventory reservation/release functions in app_private
-- ============================================================================

alter type public.order_status add value if not exists 'packed' after 'processing';
alter type public.order_status add value if not exists 'out_for_delivery' after 'shipped';

-- 1. Product Gallery Images (multi-angle / per-color)
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  image_url text not null check (image_url ~ '^https?://|^assets/'),
  alt_text text not null default '' check (char_length(alt_text) <= 200),
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Customer Order & System Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  title text not null check (char_length(title) between 2 and 120),
  message text not null check (char_length(message) between 2 and 500),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Payment Webhook Deduplication (service_role ONLY)
create table if not exists public.webhook_events (
  event_id text primary key check (char_length(event_id) between 4 and 128),
  provider text not null check (provider in ('razorpay')),
  event_type text not null,
  processed_at timestamptz not null default now()
);

-- 4. Controlled Account Deletion Requests
create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, status)
);

-- Indexes
create index if not exists idx_product_images_product_id on public.product_images(product_id);
create index if not exists idx_notifications_user_id on public.notifications(user_id, created_at desc);
create index if not exists idx_account_deletion_user_id on public.account_deletion_requests(user_id);

-- Triggers
drop trigger if exists trg_account_deletion_requests_updated_at on public.account_deletion_requests;
create trigger trg_account_deletion_requests_updated_at
  before update on public.account_deletion_requests
  for each row execute function app_private.set_updated_at();

-- Strict RLS on all new tables
alter table public.product_images enable row level security;
alter table public.notifications enable row level security;
alter table public.webhook_events enable row level security;
alter table public.account_deletion_requests enable row level security;

revoke all on table public.product_images, public.notifications, public.webhook_events, public.account_deletion_requests from anon, authenticated;
grant select on public.product_images to anon, authenticated;
grant insert, update, delete on public.product_images to authenticated;
grant select, update on public.notifications to authenticated;
grant select, insert on public.account_deletion_requests to authenticated;

create policy "product_images_public_select" on public.product_images
  for select to anon, authenticated using (true);

create policy "product_images_staff_manage" on public.product_images
  for all to authenticated
  using (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]))
  with check (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "notifications_update_own_read" on public.notifications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "deletion_requests_select_own_or_admin" on public.account_deletion_requests
  for select to authenticated
  using ((select auth.uid()) = user_id or app_private.has_role(array['admin'::public.app_role]));

create policy "deletion_requests_insert_own" on public.account_deletion_requests
  for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'pending');

-- Atomic row-locked inventory reservation/release (called ONLY by service_role Edge Functions)
create or replace function app_private.reserve_inventory(p_variant_id uuid, p_qty integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_stock integer;
  v_reserved integer;
begin
  if p_qty is null or p_qty < 1 or p_qty > 20 then
    return false;
  end if;

  select stock_qty, reserved_qty
  into v_stock, v_reserved
  from public.inventory
  where variant_id = p_variant_id
  for update;

  if not found or (v_stock - v_reserved) < p_qty then
    return false;
  end if;

  update public.inventory
  set reserved_qty = reserved_qty + p_qty, updated_at = now()
  where variant_id = p_variant_id;

  return true;
end;
$$;

create or replace function app_private.release_inventory(p_variant_id uuid, p_qty integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_qty is null or p_qty < 1 then return; end if;
  update public.inventory
  set reserved_qty = greatest(0, reserved_qty - p_qty), updated_at = now()
  where variant_id = p_variant_id;
end;
$$;

revoke execute on function app_private.reserve_inventory(uuid, integer) from public, anon, authenticated;
revoke execute on function app_private.release_inventory(uuid, integer) from public, anon, authenticated;
grant execute on function app_private.reserve_inventory(uuid, integer) to service_role;
grant execute on function app_private.release_inventory(uuid, integer) to service_role;
