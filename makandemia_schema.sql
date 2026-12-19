create type public.user_role as ENUM('customer', 'vendor', 'rider', 'admin');

create type public.rider_status as ENUM('offline', 'available', 'busy', 'suspended');

create type public.order_type as ENUM('delivery', 'pickup', 'dine_in');

create type public.scheduling_type as ENUM('asap', 'scheduled');

create type public.payment_status as ENUM('pending', 'paid', 'failed', 'refunded');

create type public.order_status as ENUM(
  'pending',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
  'completed',
  'cancelled'
);

create table if not exists public.profiles (
  id UUID primary key references auth.users (id) on update CASCADE on delete CASCADE,
  full_name TEXT not null,
  address TEXT,
  role public.user_role not null default 'customer'
);

create table if not exists public.vendors (
  id UUID primary key default gen_random_uuid (),
  user_id UUID not null unique references public.profiles (id) on update CASCADE on delete RESTRICT,
  name TEXT not null,
  address TEXT
);

create table if not exists public.riders (
  id UUID primary key default gen_random_uuid (),
  user_id UUID not null unique references public.profiles (id) on update CASCADE on delete RESTRICT,
  status public.rider_status not null default 'offline'
);

create table if not exists public.vendor_timeslots (
  id UUID primary key default gen_random_uuid (),
  vendor_id UUID not null references public.vendors (id) on update CASCADE on delete CASCADE,
  slot_date DATE not null,
  start_time TIME not null,
  end_time TIME not null,
  max_orders INT not null,
  is_active BOOLEAN not null default true
);

create table if not exists public.food_items (
  id UUID primary key default gen_random_uuid (),
  vendor_id UUID not null references public.vendors (id) on update CASCADE on delete CASCADE,
  name TEXT not null,
  category VARCHAR(120),
  description TEXT,
  price DECIMAL(10, 2) not null,
  is_available BOOLEAN not null default true
);

create table if not exists public.carts (
  id UUID primary key default gen_random_uuid (),
  user_id UUID not null references public.profiles (id) on update CASCADE on delete CASCADE,
  vendor_id UUID not null references public.vendors (id) on update CASCADE on delete CASCADE,
  updated_at TIMESTAMPTZ not null default now()
);

create unique INDEX carts_user_vendor_idx on public.carts (user_id, vendor_id);

create table if not exists public.cart_items (
  id UUID primary key default gen_random_uuid (),
  cart_id UUID not null references public.carts (id) on update CASCADE on delete CASCADE,
  item_id UUID not null references public.food_items (id) on update CASCADE on delete CASCADE,
  quantity INT not null default 1
);

create unique INDEX cart_items_cart_item_idx on public.cart_items (cart_id, item_id);

create table if not exists public.transactions (
  id UUID primary key default gen_random_uuid (),
  user_id UUID not null references public.profiles (id) on update CASCADE on delete RESTRICT,
  vendor_id UUID not null references public.vendors (id) on update CASCADE on delete RESTRICT,
  rider_id UUID references public.riders (id) on update CASCADE on delete set null,
  timeslot_id UUID references public.vendor_timeslots (id) on update CASCADE on delete set null,
  order_type public.order_type not null,
  scheduling_type public.scheduling_type not null,
  delivery_address TEXT,
  transaction_datetime TIMESTAMPTZ not null default now(),
  subtotal DECIMAL(10, 2) not null,
  discount_amount DECIMAL(10, 2) not null default 0,
  total_amount DECIMAL(10, 2) not null,
  payment_status public.payment_status not null default 'pending',
  order_status public.order_status not null default 'pending'
);

create table if not exists public.transaction_items (
  id UUID primary key default gen_random_uuid (),
  transaction_id UUID not null references public.transactions (id) on update CASCADE on delete CASCADE,
  item_id UUID not null references public.food_items (id) on update CASCADE on delete RESTRICT,
  quantity INT not null,
  unit_price DECIMAL(10, 2) not null
);
