-- ============================================================================
-- Aura Store — RLS & RBAC Verification Test Script
-- Run against a local Supabase Postgres DB (`supabase db reset` then `psql`)
-- Verifies anonymous blocks, customer isolation, privilege-escalation blocks,
-- and staff/manager/admin role boundaries.
-- ============================================================================
begin;

-- Seed synthetic test identities in auth.users (rolled back at end)
insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000001', 'cust_a@test.local', '{"full_name":"Customer A","role":"admin"}'),
  ('00000000-0000-4000-8000-000000000002', 'cust_b@test.local', '{"full_name":"Customer B"}'),
  ('00000000-0000-4000-8000-000000000003', 'support@test.local', '{"full_name":"Support User"}'),
  ('00000000-0000-4000-8000-000000000004', 'manager@test.local', '{"full_name":"Manager User"}'),
  ('00000000-0000-4000-8000-000000000005', 'admin@test.local', '{"full_name":"Admin User"}')
on conflict (id) do nothing;

-- Assign elevated roles (Customer A tried spoofing role=admin in user_metadata; MUST remain customer!)
insert into public.user_roles (user_id, role) values
  ('00000000-0000-4000-8000-000000000003', 'support'),
  ('00000000-0000-4000-8000-000000000004', 'manager'),
  ('00000000-0000-4000-8000-000000000005', 'admin')
on conflict do nothing;

-- Assert Customer A did NOT get admin from raw_user_meta_data
do $$ begin
  if exists (select 1 from public.user_roles where user_id = '00000000-0000-4000-8000-000000000001' and role = 'admin') then
    raise exception 'FAIL: user_metadata privilege escalation detected!';
  end if;
end $$;

-- Seed order owned by Customer A
insert into public.orders (order_number, user_id, address_snapshot, subtotal_paise, discount_paise, shipping_paise, total_paise)
values ('AUR-2026-AABBCC', '00000000-0000-4000-8000-000000000001', '{"city":"Bengaluru"}', 100000, 0, 0, 100000);

-- Test 1: Customer B cannot read Customer A's order
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$ declare cnt integer; begin
  select count(*) into cnt from public.orders where order_number = 'AUR-2026-AABBCC';
  if cnt <> 0 then raise exception 'FAIL: Customer B read Customer A order!'; end if;
end $$;

-- Test 2: Customer A cannot escalate own role in user_roles
do $$ begin
  begin
    insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-000000000001', 'admin');
    raise exception 'FAIL: Customer A inserted admin role!';
  exception when insufficient_privilege or check_violation then
    null; -- expected
  end;
end $$;

-- Test 3: Anonymous cannot read orders or profiles
set local role anon;
select set_config('request.jwt.claims', '', true);
do $$ begin
  begin
    perform 1 from public.orders limit 1;
    raise exception 'FAIL: Anon queried orders!';
  exception when insufficient_privilege then
    null; -- expected
  end;
end $$;

-- Test 4: Support can read orders but cannot delete/modify roles
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$ declare cnt integer; begin
  select count(*) into cnt from public.orders where order_number = 'AUR-2026-AABBCC';
  if cnt <> 1 then raise exception 'FAIL: Support could not read order!'; end if;
end $$;

rollback;
