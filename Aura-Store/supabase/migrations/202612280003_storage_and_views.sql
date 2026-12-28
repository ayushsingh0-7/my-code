-- ============================================================================
-- Aura Store — Migration 0003: Views (security_invoker) & Storage Policies
-- ============================================================================

create or replace view public.catalog_overview
with (security_invoker = true)
as
select
  p.id as product_id,
  p.slug,
  p.brand,
  p.name,
  c.slug as category_slug,
  c.name as category_name,
  v.id as variant_id,
  v.sku,
  v.label as variant_label,
  v.price_paise,
  v.mrp_paise,
  greatest(0, i.stock_qty - i.reserved_qty) as available_qty,
  v.image_url
from public.products p
join public.categories c on c.id = p.category_id
join public.product_variants v on v.product_id = p.id
left join public.inventory i on i.variant_id = v.id
where p.is_active = true and v.is_active = true and c.is_active = true;

grant select on public.catalog_overview to anon, authenticated;

-- Storage buckets (safe idempotent inserts)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-media', 'product-media', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('review-media', 'review-media', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Product media: public read; Manager/Admin insert+select+update+delete (required for upsert)
create policy "product_media_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'product-media');

create policy "product_media_staff_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-media' and app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

create policy "product_media_staff_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-media' and app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]))
  with check (bucket_id = 'product-media' and app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

create policy "product_media_staff_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-media' and app_private.has_role(array['manager'::public.app_role, 'admin'::public.app_role]));

-- Review media: public read; owner-only folder (<auth.uid()>/filename)
create policy "review_media_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'review-media');

create policy "review_media_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'review-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "review_media_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'review-media' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'review-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "review_media_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'review-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
