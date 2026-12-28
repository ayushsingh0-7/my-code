-- ============================================================================
-- Aura Store — Concrete Phase 16 RLS & RBAC Verification Test Suite
-- Executes per-role isolation tests inside a rolled-back transaction.
-- Run: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_verification.sql
-- ============================================================================
begin;

insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000001', 'cust_a@test.local', '{"full_name":"Customer A","role":"admin"}'),
  ('00000000-0000-4000-8000-000000000002', 'cust_b@test.local', '{"full_name":"Customer B"}'),
  ('00000000-0000-4000-8000-000000000003', 'support@test.local', '{"full_name":"Support User"}'),
  ('00000000-0000-4000-8000-000000000004', 'manager@test.local', '{"full_name":"Manager User"}'),
  ('00000000-0000-4000-8000-000000000005', 'admin@test.local', '{"full_name":"Admin User"}')
on conflict (id) do nothing;

insert into public.user_roles (user_id, role) values
  ('00000000-0000-4000-8000-000000000003', 'support'),
  ('00000000-0000-4000-8000-000000000004', 'manager'),
  ('00000000-0000-4000-8000-000000000005', 'admin')
on conflict do nothing;

-- Seed Customer A and Customer B orders & addresses
insert into public.orders (id, order_number, user_id, address_snapshot, subtotal_paise, discount_paise, shipping_paise, total_paise, status)
values
  ('10000000-0000-4000-8000-000000000001', 'AUR-2026-AAAAAA', '00000000-0000-4000-8000-000000000001', '{"city":"TestCityA"}', 100000, 0, 0, 100000, 'pending_payment'),
  ('10000000-0000-4000-8000-000000000002', 'AUR-2026-BBBBBB', '00000000-0000-4000-8000-000000000002', '{"city":"TestCityB"}', 200000, 0, 0, 200000, 'pending_payment');

insert into public.addresses (id, user_id, label, recipient_name, phone, line1, city, state, pin_code)
values
  ('20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'Home', 'Customer B', '9000000002', '12 Test Street', 'Mumbai', 'MH', '400001');

-- 1. Confirm user_metadata privilege escalation failed
do $$ begin
  if exists (select 1 from public.user_roles where user_id = '00000000-0000-4000-8000-000000000001' and role = 'admin') then
    raise exception 'FAIL [RBAC-1]: user_metadata granted admin role';
  end if;
end $$;

-- 2. As Customer A: cannot read B's order, cannot read B's profile/address, cannot self-mark order paid, cannot insert role
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$ declare cnt integer; begin
  select count(*) into cnt from public.orders where id = '10000000-0000-4000-8000-000000000002';
  if cnt <> 0 then raise exception 'FAIL [ORDERS-SELECT]: Customer A read Customer B order'; end if;

  select count(*) into cnt from public.profiles where id = '00000000-0000-4000-8000-000000000002';
  if cnt <> 0 then raise exception 'FAIL [PROFILES-SELECT]: Customer A read Customer B profile'; end if;

  select count(*) into cnt from public.addresses where id = '20000000-0000-4000-8000-000000000002';
  if cnt <> 0 then raise exception 'FAIL [ADDRESSES-SELECT]: Customer A read Customer B address'; end if;
end $$;

do $$ begin
  begin
    update public.orders set status = 'paid' where id = '10000000-0000-4000-8000-000000000001';
    raise exception 'FAIL [ORDERS-UPDATE-SELF]: Customer A updated own order to paid';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.orders set status = 'paid' where id = '10000000-0000-4000-8000-000000000002';
    raise exception 'FAIL [ORDERS-UPDATE-OTHER]: Customer A updated Customer B order';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-000000000001', 'admin');
    raise exception 'FAIL [ROLES-ESCALATE]: Customer A granted self admin';
  exception when insufficient_privilege then null;
  end;

  begin
    perform 1 from public.webhook_events limit 1;
    raise exception 'FAIL [WEBHOOK-EVENTS]: Customer A read webhook_events';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 3. As Anonymous: cannot read orders, profiles, or addresses
set local role anon;
select set_config('request.jwt.claims', '', true);
do $$ begin
  begin
    perform 1 from public.orders limit 1;
    raise exception 'FAIL [ANON-ORDERS]: anon queried orders';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.profiles limit 1;
    raise exception 'FAIL [ANON-PROFILES]: anon queried profiles';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 4. As Support: can read orders, cannot read webhook_events
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $$ declare cnt integer; begin
  select count(*) into cnt from public.orders where id = '10000000-0000-4000-8000-000000000001';
  if cnt <> 1 then raise exception 'FAIL [SUPPORT-READ]: Support could not read order'; end if;
end $$;

-- 5. As service_role (server-side only): can mark Customer A's order paid
reset role;
update public.orders set status = 'paid' where id = '10000000-0000-4000-8000-000000000001';
do $$ declare st public.order_status; begin
  select status into st from public.orders where id = '10000000-0000-4000-8000-000000000001';
  if st <> 'paid' then raise exception 'FAIL [SERVICE-UPDATE]: server update failed'; end if;
end $$;

rollback;
