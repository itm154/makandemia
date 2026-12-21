BEGIN;

-- View all transactions (optional time-range filter)
CREATE OR REPLACE FUNCTION public.admin_get_transactions (
  p_start_time TIMESTAMPTZ DEFAULT NULL,
  p_end_time TIMESTAMPTZ DEFAULT NULL
) RETURNS TABLE (
  transaction_id UUID,
  user_id UUID,
  customer_username TEXT,
  vendor_id UUID,
  vendor_name TEXT,
  rider_id UUID,
  order_type public.order_type,
  scheduling_type public.scheduling_type,
  delivery_address TEXT,
  transaction_datetime TIMESTAMPTZ,
  subtotal NUMERIC,
  discount_amount NUMERIC,
  total_amount NUMERIC,
  payment_method public.payment_method,
  payment_status public.payment_status,
  order_status public.order_status
) LANGUAGE plpgsql STABLE SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;

  RETURN QUERY
  SELECT
    t.id, t.user_id, p.username, t.vendor_id,
    COALESCE(v.name, 'Deleted restaurant'),
    t.rider_id, t.order_type, t.scheduling_type, t.delivery_address,
    t.transaction_datetime, t.subtotal, t.discount_amount, t.total_amount,
    t.payment_method, t.payment_status, t.order_status
  FROM public.transactions t
  JOIN public.profiles p ON p.id = t.user_id
  LEFT JOIN public.vendors v ON v.id = t.vendor_id
  WHERE (p_start_time IS NULL OR t.transaction_datetime >= p_start_time)
    AND (p_end_time IS NULL OR t.transaction_datetime <= p_end_time)
  ORDER BY t.transaction_datetime DESC;
END;
$$;

-- Transaction stats for charts
CREATE OR REPLACE FUNCTION public.admin_get_transaction_stats (
  p_start_time TIMESTAMPTZ DEFAULT NULL,
  p_end_time TIMESTAMPTZ DEFAULT NULL,
  p_granularity TEXT DEFAULT 'day'
) RETURNS TABLE (
  period_start TIMESTAMPTZ,
  total_orders BIGINT,
  total_revenue NUMERIC
) LANGUAGE plpgsql STABLE SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;
  IF p_granularity NOT IN ('hour', 'day', 'week', 'month') THEN
    RAISE EXCEPTION 'Invalid granularity.';
  END IF;

  RETURN QUERY
  SELECT
    DATE_TRUNC(p_granularity, t.transaction_datetime AT TIME ZONE 'Asia/Kuching') AT TIME ZONE 'Asia/Kuching' AS bucket,
    COUNT(*)::BIGINT,
    COALESCE(SUM(t.total_amount) FILTER (WHERE t.order_status <> 'cancelled'), 0)
  FROM public.transactions t
  WHERE (p_start_time IS NULL OR t.transaction_datetime >= p_start_time)
    AND (p_end_time IS NULL OR t.transaction_datetime <= p_end_time)
  GROUP BY bucket
  ORDER BY bucket ASC;
END;
$$;

-- Update a transaction
CREATE OR REPLACE FUNCTION public.admin_update_transaction (
  p_transaction_id UUID,
  p_order_status public.order_status DEFAULT NULL,
  p_payment_status public.payment_status DEFAULT NULL,
  p_payment_method public.payment_method DEFAULT NULL
) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;

  UPDATE public.transactions
  SET
    order_status = COALESCE(p_order_status, order_status),
    payment_status = COALESCE(p_payment_status, payment_status),
    payment_method = COALESCE(p_payment_method, payment_method)
  WHERE id = p_transaction_id;

  IF NOT FOUND THEN RAISE EXCEPTION 'Transaction not found.'; END IF;
  RETURN TRUE;
END;
$$;

-- Delete a transaction (removes its receipt; cascades transaction_items)
CREATE OR REPLACE FUNCTION public.admin_delete_transaction (p_transaction_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;

  DELETE FROM public.receipts WHERE transaction_id = p_transaction_id;
  DELETE FROM public.transactions WHERE id = p_transaction_id;

  IF NOT FOUND THEN RAISE EXCEPTION 'Transaction not found.'; END IF;
  RETURN TRUE;
END;
$$;

-- View all users
CREATE OR REPLACE FUNCTION public.admin_get_users () RETURNS TABLE (
  user_id UUID,
  email TEXT,
  username TEXT,
  role public.user_role,
  address TEXT,
  created_at TIMESTAMPTZ
) LANGUAGE plpgsql STABLE SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;

  RETURN QUERY
  SELECT p.id, u.email::TEXT, p.username, p.role, p.address, u.created_at
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  ORDER BY u.created_at DESC;
END;
$$;

-- Update a user
CREATE OR REPLACE FUNCTION public.admin_update_user (
  p_user_id UUID,
  p_username TEXT DEFAULT NULL,
  p_role public.user_role DEFAULT NULL,
  p_address TEXT DEFAULT NULL
) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;
  IF p_user_id = auth.uid() AND p_role IS NOT NULL AND p_role <> 'administrator' THEN
    RAISE EXCEPTION 'Cannot remove your own administrator role.';
  END IF;

  UPDATE public.profiles
  SET
    username = COALESCE(NULLIF(trim(p_username), ''), username),
    role = COALESCE(p_role, role),
    address = COALESCE(p_address, address)
  WHERE id = p_user_id;

  IF NOT FOUND THEN RAISE EXCEPTION 'User not found.'; END IF;
  RETURN TRUE;
END;
$$;

-- Delete a user (blocks if linked to transactions, a restaurant, or a rider profile)
CREATE OR REPLACE FUNCTION public.admin_delete_user (p_user_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot delete your own account.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.transactions WHERE user_id = p_user_id) THEN
    RAISE EXCEPTION 'Cannot delete user with existing transactions.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.vendors WHERE user_id = p_user_id) THEN
    RAISE EXCEPTION 'Cannot delete user who owns a restaurant.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.riders WHERE user_id = p_user_id) THEN
    RAISE EXCEPTION 'Cannot delete user with a rider profile.';
  END IF;

  DELETE FROM auth.users WHERE id = p_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'User not found.'; END IF;
  RETURN TRUE;
END;
$$;

-- View all restaurants (with counts/revenue for charts)
CREATE OR REPLACE FUNCTION public.admin_get_restaurants () RETURNS TABLE (
  vendor_id UUID,
  user_id UUID,
  owner_username TEXT,
  name TEXT,
  address TEXT,
  category TEXT,
  images TEXT,
  item_count BIGINT,
  total_orders BIGINT,
  total_revenue NUMERIC
) LANGUAGE plpgsql STABLE SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;

  RETURN QUERY
  SELECT
    v.id, v.user_id, p.username, v.name, v.address, v.category, v.images,
    (SELECT COUNT(*) FROM public.food_items f WHERE f.vendor_id = v.id),
    (SELECT COUNT(*) FROM public.transactions t WHERE t.vendor_id = v.id),
    (SELECT COALESCE(SUM(t.total_amount), 0) FROM public.transactions t WHERE t.vendor_id = v.id AND t.order_status <> 'cancelled')
  FROM public.vendors v
  JOIN public.profiles p ON p.id = v.user_id
  ORDER BY v.name ASC;
END;
$$;

-- View all restaurant items (optionally filtered by restaurant)
CREATE OR REPLACE FUNCTION public.admin_get_restaurant_items (p_vendor_id UUID DEFAULT NULL) RETURNS TABLE (
  item_id UUID,
  vendor_id UUID,
  vendor_name TEXT,
  name TEXT,
  category TEXT,
  description TEXT,
  price NUMERIC,
  is_available BOOLEAN,
  image TEXT
) LANGUAGE plpgsql STABLE SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;

  RETURN QUERY
  SELECT f.id, f.vendor_id, v.name, f.name, f.category::TEXT, f.description, f.price, f.is_available, f.image
  FROM public.food_items f
  JOIN public.vendors v ON v.id = f.vendor_id
  WHERE p_vendor_id IS NULL OR f.vendor_id = p_vendor_id
  ORDER BY v.name ASC, f.name ASC;
END;
$$;

-- Delete a restaurant (cascades its food_items, timeslots, carts; keeps transactions)
CREATE OR REPLACE FUNCTION public.admin_delete_restaurant (p_vendor_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;

  DELETE FROM public.vendors WHERE id = p_vendor_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Restaurant not found.'; END IF;
  RETURN TRUE;
END;
$$;

-- Delete a food item (cascades cart_items; keeps transaction_items)
CREATE OR REPLACE FUNCTION public.admin_delete_food_item (p_item_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;

  DELETE FROM public.food_items WHERE id = p_item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Food item not found.'; END IF;
  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_transactions (TIMESTAMPTZ, TIMESTAMPTZ),
public.admin_get_transaction_stats (TIMESTAMPTZ, TIMESTAMPTZ, TEXT),
public.admin_update_transaction (
  UUID,
  public.order_status,
  public.payment_status,
  public.payment_method
),
public.admin_delete_transaction (UUID),
public.admin_get_users (),
public.admin_update_user (UUID, TEXT, public.user_role, TEXT),
public.admin_delete_user (UUID),
public.admin_get_restaurants (),
public.admin_get_restaurant_items (UUID),
public.admin_delete_restaurant (UUID),
public.admin_delete_food_item (UUID)
FROM
  PUBLIC,
  anon,
  authenticated;

GRANT
EXECUTE ON FUNCTION public.admin_get_transactions (TIMESTAMPTZ, TIMESTAMPTZ),
public.admin_get_transaction_stats (TIMESTAMPTZ, TIMESTAMPTZ, TEXT),
public.admin_update_transaction (
  UUID,
  public.order_status,
  public.payment_status,
  public.payment_method
),
public.admin_delete_transaction (UUID),
public.admin_get_users (),
public.admin_update_user (UUID, TEXT, public.user_role, TEXT),
public.admin_delete_user (UUID),
public.admin_get_restaurants (),
public.admin_get_restaurant_items (UUID),
public.admin_delete_restaurant (UUID),
public.admin_delete_food_item (UUID) TO authenticated;

COMMIT;
