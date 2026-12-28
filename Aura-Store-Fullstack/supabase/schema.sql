-- Aura Store — Supabase PostgreSQL Schema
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
  id text primary key,
  user_uid text references public.users(uid) on delete set null,
  user_email text,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'INR',
  upi_vpa text not null default '[REMOVED-UPI]',
  upi_url text not null,
  status text not null default 'AWAITING_PAYMENT',
  utr text,
  coupon text,
  items_count integer not null default 1,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_uid text not null references public.users(uid) on delete cascade,
  label text not null,
  pin text not null,
  line text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlists (
  user_uid text not null references public.users(uid) on delete cascade,
  product_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_uid, product_id)
);

-- Enable Row Level Security (server uses SUPABASE_SERVICE_ROLE_KEY which bypasses RLS safely)
alter table public.users enable row level security;
alter table public.orders enable row level security;
alter table public.addresses enable row level security;
alter table public.wishlists enable row level security;

create index if not exists idx_orders_user_uid on public.orders(user_uid);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_addresses_user_uid on public.addresses(user_uid);
