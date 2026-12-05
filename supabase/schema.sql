-- ============================================================================
-- AuraTech Laptop Store & Cloud Ops — PT AuraTech Commerce Indonesia
-- Production PostgreSQL / Supabase Schema
-- ============================================================================

create extension if not exists "pgcrypto";

do $$ begin
  create type user_role as enum ('super_admin', 'branch_manager', 'staff', 'customer');
exception when duplicate_object then null; end $$;

alter type user_role add value if not exists 'customer';

do $$ begin
  create type order_channel as enum ('Website', 'Shopee', 'Tokopedia', 'Offline');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum ('Pending', 'Diproses', 'Dikirim', 'Selesai', 'Batal');
exception when duplicate_object then null; end $$;

do $$ begin
  create type stock_change_type as enum ('IN', 'OUT', 'ADJUST');
exception when duplicate_object then null; end $$;

create table if not exists branches (
  id text primary key,
  code varchar(16) unique not null,
  name varchar(120) not null,
  city varchar(80) not null,
  address text not null default '',
  phone varchar(32) not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists users_profile (
  id text primary key,
  full_name varchar(120) not null,
  email varchar(160) unique not null,
  password_hash text not null,
  role user_role not null default 'staff',
  branch_id text references branches(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists categories (
  id text primary key,
  name varchar(80) not null,
  slug varchar(80) unique not null
);

create table if not exists products (
  id text primary key,
  sku varchar(40) unique not null,
  brand varchar(60) not null default 'AuraTech',
  name varchar(160) not null,
  specs text not null default '',
  warranty varchar(120) not null default '1 Tahun Resmi',
  category_id text references categories(id) on delete restrict,
  price bigint not null check (price > 0),
  image_url text not null default '',
  min_stock_alert int not null default 5,
  created_at timestamptz not null default now()
);

create table if not exists branch_stocks (
  id text primary key,
  branch_id text not null references branches(id) on delete cascade,
  product_id text not null references products(id) on delete cascade,
  quantity int not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  unique (branch_id, product_id)
);

create table if not exists orders (
  id text primary key,
  order_number varchar(32) unique not null,
  branch_id text not null references branches(id) on delete restrict,
  customer_name varchar(120) not null,
  channel order_channel not null default 'Website',
  status order_status not null default 'Pending',
  total_amount bigint not null default 0,
  receipt_image_url text not null default '',
  created_by text,
  created_by_name varchar(120) not null default 'Website Checkout',
  created_at timestamptz not null default now()
);

create table if not exists order_items (
  id text primary key,
  order_id text not null references orders(id) on delete cascade,
  product_id text not null references products(id) on delete restrict,
  product_name varchar(160) not null,
  sku varchar(40) not null,
  quantity int not null check (quantity > 0),
  unit_price bigint not null,
  subtotal bigint not null
);

create table if not exists stock_logs (
  id text primary key,
  branch_id text not null references branches(id) on delete cascade,
  product_id text not null references products(id) on delete cascade,
  user_id text,
  user_name varchar(120) not null default '',
  change_type stock_change_type not null,
  quantity_change int not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
