CREATE TYPE public.user_role AS ENUM('customer', 'vendor', 'rider', 'administrator');

CREATE TYPE public.rider_status AS ENUM('offline', 'available', 'busy', 'suspended');

CREATE TYPE public.order_type AS ENUM('delivery', 'pickup');

CREATE TYPE public.scheduling_type AS ENUM('asap', 'scheduled');

CREATE TYPE public.payment_status AS ENUM('pending', 'paid', 'failed', 'refunded');

CREATE TYPE public.payment_method AS ENUM('cod', 'online_banking');

CREATE TYPE public.order_status AS ENUM(
  'pending',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
  'completed',
  'cancelled'
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE,
  role public.user_role NOT NULL DEFAULT 'customer',
  address TEXT
);

CREATE TABLE IF NOT EXISTS public.vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  category TEXT,
  images TEXT
);

CREATE TABLE IF NOT EXISTS public.riders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  STATUS public.rider_status NOT NULL DEFAULT 'offline'
);

CREATE TABLE IF NOT EXISTS public.vendor_timeslots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors (id) ON UPDATE CASCADE ON DELETE CASCADE,
  slot_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  max_orders INT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.food_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors (id) ON UPDATE CASCADE ON DELETE CASCADE,
  name TEXT NOT NULL,
  category VARCHAR(120),
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  image TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON UPDATE CASCADE ON DELETE CASCADE,
  vendor_id UUID NOT NULL REFERENCES public.vendors (id) ON UPDATE CASCADE ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX carts_user_vendor_idx ON public.carts (user_id, vendor_id);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.carts (id) ON UPDATE CASCADE ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.food_items (id) ON UPDATE CASCADE ON DELETE CASCADE,
  quantity INT NOT NULL DEFAULT 1
);

CREATE UNIQUE INDEX cart_items_cart_item_idx ON public.cart_items (cart_id, item_id);

CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  vendor_id UUID REFERENCES public.vendors (id) ON UPDATE CASCADE ON DELETE SET NULL,
  rider_id UUID REFERENCES public.riders (id) ON UPDATE CASCADE ON DELETE SET NULL,
  timeslot_id UUID REFERENCES public.vendor_timeslots (id) ON UPDATE CASCADE ON DELETE SET NULL,
  order_type public.order_type NOT NULL,
  scheduling_type public.scheduling_type NOT NULL,
  delivery_address TEXT,
  transaction_datetime TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  subtotal DECIMAL(10, 2) NOT NULL,
  discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(10, 2) NOT NULL,
  payment_method public.payment_method,
  payment_status public.payment_status NOT NULL DEFAULT 'pending',
  order_status public.order_status NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS public.transaction_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES public.transactions (id) ON UPDATE CASCADE ON DELETE CASCADE,
  item_id UUID REFERENCES public.food_items (id) ON UPDATE CASCADE ON DELETE SET NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL UNIQUE REFERENCES public.transactions (id) ON DELETE RESTRICT,
  receipt_number BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL UNIQUE,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
