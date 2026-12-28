-- Aura Store — Supabase PostgreSQL Schema (Hardened RLS)
-- Passwords are NEVER stored in SQL or plaintext anywhere.
-- Firebase Authentication handles password hashing (salted scrypt) and OAuth tokens.
-- This database stores only public UIDs, profiles, orders, addresses, and wishlists.
-- Run this SQL inside Supabase Dashboard -> SQL Editor -> New Query -> Run

create table if not exists public.users (
  uid text primary key,
  email text not null unique,
  name text not null default '',
  provider text not null default 'firebase',
  photo_url text default '',
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key check (id ~ '^AUR-[0-9]{4}-[A-F0-9]{6}$'),
  user_uid text references public.users(uid) on delete set null,
  user_email text,
  amount numeric(12, 2) not null check (amount > 0 and amount <= 5000000),
  currency text not null default 'INR' check (currency = 'INR'),
  upi_vpa text not null default '[REMOVED-UPI]',
  upi_url text not null,
  status text not null default 'AWAITING_PAYMENT'
    check (status in ('AWAITING_PAYMENT', 'UTR_SUBMITTED_PENDING_VERIFICATION', 'PAID', 'CANCELLED')),
  utr text check (utr is null or utr ~ '^[A-Z0-9]{10,22}$'),
  coupon text,
  items_count integer not null default 1 check (items_count > 0),
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_uid text not null references public.users(uid) on delete cascade,
  label text not null check (char_length(label) between 1 and 40),
  pin text not null check (pin ~ '^[1-9][0-9]{5}$'),
  line text not null check (char_length(line) between 4 and 240),
  created_at timestamptz not null default now()
);

create table if not exists public.wishlists (
  user_uid text not null references public.users(uid) on delete cascade,
  product_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_uid, product_id)
);

-- Strict Row Level Security: block ALL direct public/anon client reads & writes.
-- Only the server backend (using server-only SUPABASE_SERVICE_ROLE_KEY) can access these tables.
alter table public.users enable row level security;
alter table public.orders enable row level security;
alter table public.addresses enable row level security;
alter table public.wishlists enable row level security;

revoke all on table public.users from anon, authenticated;
revoke all on table public.orders from anon, authenticated;
revoke all on table public.addresses from anon, authenticated;
revoke all on table public.wishlists from anon, authenticated;

create index if not exists idx_orders_user_uid on public.orders(user_uid);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_addresses_user_uid on public.addresses(user_uid);
