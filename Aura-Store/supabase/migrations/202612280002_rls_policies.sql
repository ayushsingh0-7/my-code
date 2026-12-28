-- ============================================================================
-- Aura Store — Migration 0002: Strict Row Level Security (RLS) Policies
-- Follows Supabase best practices:
--  * RLS enabled on ALL exposed tables in public schema
--  * Uses explicit TO anon / TO authenticated (NEVER deprecated auth.role())
--  * Wraps auth.uid() in (select auth.uid()) for initPlan caching
--  * Every UPDATE policy includes BOTH USING and WITH CHECK
--  * Zero permissive "true" policies for authenticated writes
--  * Role mutations & financial writes restricted to service_role Edge Functions
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.inventory enable row level security;
alter table public.coupons enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.audit_logs enable row level security;

-- Lock down default grants explicitly before granting scoped access
revoke all on table
  public.profiles, public.user_roles, public.categories, public.products,
  public.product_variants, public.inventory, public.coupons, public.carts,
  public.cart_items, public.wishlists, public.wishlist_items, public.addresses,
  public.orders, public.order_items, public.payments, public.reviews, public.audit_logs
from anon, authenticated;

grant select on public.categories, public.products, public.product_variants, public.inventory, public.reviews to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.user_roles, public.orders, public.order_items, public.payments, public.audit_logs to authenticated;
grant select, insert, update, delete on public.carts, public.cart_items, public.wishlists, public.wishlist_items, public.addresses, public.reviews to authenticated;
grant insert, update, delete on public.categories, public.products, public.product_variants, public.inventory, public.coupons to authenticated;
grant select on public.coupons to authenticated;

-- ----------------------------------------------------------------------------
-- 1. profiles (Owner read/update; Support/Admin read; NO role column exists)
-- ----------------------------------------------------------------------------
create policy "profiles_select_own_or_staff" on public.profiles
  for select to authenticated
  using (
    (select auth.uid()) = id
    or app_private.has_role(array['support'::public.app_role, 'admin'::public.app_role])
  );

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ----------------------------------------------------------------------------
-- 2. user_roles (Read own or Admin read; mutations ONLY via admin-ops Edge Fn)
-- ----------------------------------------------------------------------------
create policy "user_roles_select_own_or_admin" on public.user_roles
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or app_private.has_role(array['admin'::public.app_role])
  );

-- ----------------------------------------------------------------------------
-- 3. Catalog: categories, products, product_variants, inventory
-- ----------------------------------------------------------------------------
create policy "categories_select_public" on public.categories
  for select to anon, authenticated
  using (is_active = true or app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

create policy "categories_manage_staff" on public.categories
  for all to authenticated
  using (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]))
  with check (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

create policy "products_select_public" on public.products
  for select to anon, authenticated
  using (is_active = true or app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

create policy "products_manage_staff" on public.products
  for all to authenticated
  using (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]))
  with check (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

create policy "variants_select_public" on public.product_variants
  for select to anon, authenticated
  using (is_active = true or app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

create policy "variants_manage_staff" on public.product_variants
  for all to authenticated
  using (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]))
  with check (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

create policy "inventory_select_public" on public.inventory
  for select to anon, authenticated
  using (true);

create policy "inventory_manage_staff" on public.inventory
  for all to authenticated
  using (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]))
  with check (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

-- Coupons: visible/mutable only by Manager/Admin (customers validate via Edge Fn)
create policy "coupons_manage_staff" on public.coupons
  for all to authenticated
  using (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]))
  with check (app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

-- ----------------------------------------------------------------------------
-- 4. Customer Personal Data: carts, wishlists, addresses
-- ----------------------------------------------------------------------------
create policy "carts_own_all" on public.carts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "cart_items_own_all" on public.cart_items
  for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())));

create policy "wishlists_own_all" on public.wishlists
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "wishlist_items_own_all" on public.wishlist_items
  for all to authenticated
  using (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = (select auth.uid())))
  with check (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = (select auth.uid())));

create policy "addresses_select_own_or_support" on public.addresses
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or app_private.has_role(array['support'::public.app_role, 'admin'::public.app_role])
  );

create policy "addresses_insert_own" on public.addresses
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "addresses_update_own" on public.addresses
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "addresses_delete_own" on public.addresses
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 5. Orders, Order Items, Payments (READ ONLY for clients; writes via Edge Fns)
-- ----------------------------------------------------------------------------
create policy "orders_select_own_or_staff" on public.orders
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or app_private.has_role(array['support'::public.app_role, 'manager'::public.app_role, 'admin'::public.app_role])
  );

create policy "order_items_select_own_or_staff" on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (
          o.user_id = (select auth.uid())
          or app_private.has_role(array['support'::public.app_role, 'manager'::public.app_role, 'admin'::public.app_role])
        )
    )
  );

create policy "payments_select_own_or_staff" on public.payments
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or app_private.has_role(array['support'::public.app_role, 'admin'::public.app_role])
  );

-- ----------------------------------------------------------------------------
-- 6. Reviews & Audit Logs
-- ----------------------------------------------------------------------------
create policy "reviews_select_public" on public.reviews
  for select to anon, authenticated
  using (is_published = true or (select auth.uid()) = user_id or app_private.has_role(array['admin'::public.app_role]));

create policy "reviews_insert_own" on public.reviews
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "reviews_update_own" on public.reviews
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "reviews_delete_own_or_admin" on public.reviews
  for delete to authenticated
  using ((select auth.uid()) = user_id or app_private.has_role(array['admin'::public.app_role]));

create policy "audit_logs_select_admin" on public.audit_logs
  for select to authenticated
  using (app_private.has_role(array['admin'::public.app_role]));
