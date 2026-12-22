BEGIN;

DO $$
BEGIN
IF NOT EXISTS (
    SELECT
        1
    FROM
        pg_constraint
    WHERE
        conrelid = 'public.carts'::regclass
        AND contype = 'u'
        AND conname = 'carts_user_id_vendor_id_key'
) THEN
ALTER TABLE
    public.carts
ADD
    CONSTRAINT carts_user_id_vendor_id_key UNIQUE (user_id, vendor_id);

END IF;

IF NOT EXISTS (
    SELECT
        1
    FROM
        pg_constraint
    WHERE
        conrelid = 'public.cart_items'::regclass
        AND contype = 'u'
        AND conname = 'cart_items_cart_id_item_id_key'
) THEN
ALTER TABLE
    public.cart_items
ADD
    CONSTRAINT cart_items_cart_id_item_id_key UNIQUE (cart_id, item_id);

END IF;

END;

$$;

-- Auth
CREATE OR REPLACE FUNCTION public.handle_new_user () RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (id, username, role)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'username'), ''),
      split_part(NEW.email, '@', 1) || '_' || left(NEW.id::TEXT, 6)
    ),
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'role'), ''),
      'customer'
    )::public.user_role
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user ();

-- Vendors
CREATE OR REPLACE FUNCTION public.get_vendors () RETURNS TABLE (
  id UUID,
  name TEXT,
  address TEXT,
  category TEXT,
  images TEXT,
  min_price NUMERIC,
  max_price NUMERIC
) LANGUAGE plpgsql STABLE SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
  RETURN QUERY
  SELECT
    v.id,
    v.name,
    v.address,
    v.category,
    v.images,
    MIN(f.price) FILTER (WHERE f.is_available) AS min_price,
    MAX(f.price) FILTER (WHERE f.is_available) AS max_price
  FROM public.vendors v
  LEFT JOIN public.food_items f ON f.vendor_id = v.id
  GROUP BY v.id, v.name, v.address, v.category, v.images
  ORDER BY v.name;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_vendor_by_id (p_vendor_id UUID) RETURNS TABLE (
  id UUID,
  user_id UUID,
  name TEXT,
  address TEXT,
  category TEXT,
  images TEXT
) LANGUAGE plpgsql STABLE SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
  RETURN QUERY
  SELECT v.id, v.user_id, v.name, v.address, v.category, v.images
  FROM public.vendors v
  WHERE v.id = p_vendor_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_vendor_by_user_id (p_user_id UUID DEFAULT auth.uid ()) RETURNS TABLE (
  id UUID,
  user_id UUID,
  name TEXT,
  address TEXT,
  category TEXT,
  images TEXT
) LANGUAGE plpgsql STABLE SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
  RETURN QUERY
  SELECT v.id, v.user_id, v.name, v.address, v.category, v.images
  FROM public.vendors v
  WHERE v.user_id = COALESCE(p_user_id, auth.uid());
END;
$$;

CREATE OR REPLACE FUNCTION public.create_vendor (
  p_name TEXT,
  p_address TEXT,
  p_category TEXT DEFAULT NULL,
  p_images TEXT DEFAULT NULL
) RETURNS TABLE (
  id UUID,
  user_id UUID,
  name TEXT,
  address TEXT,
  category TEXT,
  images TEXT
) LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please log in first';
  END IF;

  IF public.current_user_role() <> 'vendor' THEN
    RAISE EXCEPTION 'Only vendors can create a restaurant';
  END IF;

  IF p_name IS NULL OR trim(p_name) = '' THEN
    RAISE EXCEPTION 'Restaurant name is required';
  END IF;

  IF p_address IS NULL OR trim(p_address) = '' THEN
    RAISE EXCEPTION 'Restaurant address is required';
  END IF;

  RETURN QUERY
  INSERT INTO public.vendors (user_id, name, address, category, images)
  VALUES (
    auth.uid(),
    trim(p_name),
    trim(p_address),
    NULLIF(trim(p_category), ''),
    NULLIF(trim(p_images), '')
  )
  RETURNING
    vendors.id,
    vendors.user_id,
    vendors.name,
    vendors.address,
    vendors.category,
    vendors.images;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_vendor (
  p_vendor_id UUID,
  p_name TEXT DEFAULT NULL,
  p_address TEXT DEFAULT NULL,
  p_category TEXT DEFAULT NULL,
  p_images TEXT DEFAULT NULL
) RETURNS TABLE (
  id UUID,
  user_id UUID,
  name TEXT,
  address TEXT,
  category TEXT,
  images TEXT
) LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please log in first';
  END IF;

  IF public.current_user_role() <> 'vendor' THEN
    RAISE EXCEPTION 'Only vendors can update a restaurant';
  END IF;

  RETURN QUERY
  UPDATE public.vendors v
  SET
    name = COALESCE(NULLIF(trim(p_name), ''), v.name),
    address = COALESCE(NULLIF(trim(p_address), ''), v.address),
    category = COALESCE(NULLIF(trim(p_category), ''), v.category),
    images = COALESCE(NULLIF(trim(p_images), ''), v.images)
  WHERE v.id = p_vendor_id
    AND v.user_id = auth.uid()
  RETURNING v.id, v.user_id, v.name, v.address, v.category, v.images;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restaurant not found or access denied';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_vendor (p_vendor_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please log in first';
  END IF;

  IF public.current_user_role() <> 'vendor' THEN
    RAISE EXCEPTION 'Only vendors can delete a restaurant';
  END IF;

  DELETE FROM public.vendors
  WHERE id = p_vendor_id
    AND user_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restaurant not found or access denied';
  END IF;

  RETURN TRUE;
END;
$$;

-- Store Listing
CREATE OR REPLACE FUNCTION public.add_food_item (
  p_name TEXT,
  p_price NUMERIC,
  p_image TEXT,
  p_category TEXT DEFAULT NULL,
  p_description TEXT DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
DECLARE
v_vendor_id UUID;

v_item_id UUID;

BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

SELECT
    v.id INTO v_vendor_id
FROM
    public.vendors v
    JOIN public.profiles p ON p.id = v.user_id
WHERE
    v.user_id = auth.uid()
    AND p.role = 'vendor';

IF NOT FOUND THEN RAISE EXCEPTION 'Only vendors can add food items';

END IF;

IF p_name IS NULL
OR trim(p_name) = '' THEN RAISE EXCEPTION 'Food name is required';

END IF;

IF p_price IS NULL
OR p_price < 0
OR p_price > 99999999.99 THEN RAISE EXCEPTION 'Invalid food price';

END IF;

IF p_image IS NULL
OR trim(p_image) = '' THEN RAISE EXCEPTION 'Food image is required';

END IF;

IF length(p_category) > 120 THEN RAISE EXCEPTION 'Category is too long';

END IF;

INSERT INTO
    public.food_items (
        vendor_id,
        name,
        price,
        image,
        category,
        description
    )
VALUES
    (
        v_vendor_id,
        trim(p_name),
        p_price,
        trim(p_image),
        p_category,
        p_description
    )
RETURNING
    id INTO v_item_id;

RETURN v_item_id;

END;

$$;

CREATE OR REPLACE FUNCTION public.get_food_items (
  p_vendor_id UUID DEFAULT NULL,
  p_include_unavailable BOOLEAN DEFAULT false
) RETURNS TABLE (
  item_id UUID,
  vendor_id UUID,
  vendor_name TEXT,
  food_name TEXT,
  category TEXT,
  description TEXT,
  price NUMERIC,
  image TEXT,
  is_available BOOLEAN
) LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
RETURN QUERY
SELECT
    f.id,
    f.vendor_id,
    v.name,
    f.name,
    f.category::TEXT,
    f.description,
    f.price,
    f.image,
    f.is_available
FROM
    public.food_items f
    JOIN public.vendors v ON f.vendor_id = v.id
WHERE
    (
        p_vendor_id IS NULL
        OR f.vendor_id = p_vendor_id
    )
    AND (
        f.is_available = TRUE
        OR (
            p_include_unavailable = TRUE
            AND v.user_id = auth.uid()
        )
    )
ORDER BY
    f.name;

END;

$$;

CREATE OR REPLACE FUNCTION public.update_food_item (
  p_item_id UUID,
  p_name TEXT,
  p_price NUMERIC,
  p_category TEXT DEFAULT NULL,
  p_description TEXT DEFAULT NULL,
  p_image TEXT DEFAULT NULL,
  p_is_available BOOLEAN DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
DECLARE
v_item_id UUID;

BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

IF p_name IS NULL
OR trim(p_name) = '' THEN RAISE EXCEPTION 'Food name is required';

END IF;

IF p_price IS NULL
OR p_price < 0
OR p_price > 99999999.99 THEN RAISE EXCEPTION 'Invalid food price';

END IF;

IF length(p_category) > 120 THEN RAISE EXCEPTION 'Category is too long';

END IF;

UPDATE
    public.food_items f
SET
    name = trim(p_name),
    price = p_price,
    category = COALESCE(p_category, f.category),
    description = COALESCE(p_description, f.description),
    image = COALESCE(NULLIF(trim(p_image), ''), f.image),
    is_available = COALESCE(p_is_available, f.is_available)
WHERE
    f.id = p_item_id
    AND EXISTS (
        SELECT
            1
        FROM
            public.vendors v
            JOIN public.profiles p ON p.id = v.user_id
        WHERE
            v.id = f.vendor_id
            AND v.user_id = auth.uid()
            AND p.role = 'vendor'
    )
RETURNING
    f.id INTO v_item_id;

IF NOT FOUND THEN RAISE EXCEPTION 'Food item not found or access denied';

END IF;

RETURN v_item_id;

END;

$$;

CREATE OR REPLACE FUNCTION public.delete_food_item (p_item_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please log in first';
  END IF;

  DELETE FROM public.food_items f
  WHERE f.id = p_item_id
    AND EXISTS (
      SELECT 1
      FROM public.vendors v
      JOIN public.profiles p ON p.id = v.user_id
      WHERE v.id = f.vendor_id
        AND v.user_id = auth.uid()
        AND p.role = 'vendor'
    );

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Food item not found or access denied';
  END IF;

  RETURN TRUE;
END;
$$;

-- Shopping Cart
CREATE OR REPLACE FUNCTION public.add_to_cart (p_item_id UUID, p_quantity INT DEFAULT 1) RETURNS UUID LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
DECLARE
v_user_id UUID;

v_vendor_id UUID;

v_cart_id UUID;

BEGIN
v_user_id := auth.uid();

IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

IF p_quantity IS NULL
OR p_quantity <= 0 THEN RAISE EXCEPTION 'Quantity must be greater than zero';

END IF;

SELECT
    vendor_id INTO v_vendor_id
FROM
    public.food_items
WHERE
    id = p_item_id
    AND is_available = TRUE;

IF NOT FOUND THEN RAISE EXCEPTION 'Food item not found or unavailable';

END IF;

INSERT INTO
    public.carts (user_id, vendor_id)
VALUES
    (v_user_id, v_vendor_id) ON CONFLICT (user_id, vendor_id) DO
UPDATE
SET
    updated_at = NOW()
RETURNING
    id INTO v_cart_id;

INSERT INTO
    public.cart_items AS ci (cart_id, item_id, quantity)
VALUES
    (v_cart_id, p_item_id, p_quantity) ON CONFLICT (cart_id, item_id) DO
UPDATE
SET
    quantity = ci.quantity + EXCLUDED.quantity;

RETURN v_cart_id;

END;

$$;

CREATE OR REPLACE FUNCTION public.get_cart () RETURNS TABLE (
  cart_id UUID,
  cart_item_id UUID,
  item_id UUID,
  vendor_id UUID,
  vendor_name TEXT,
  food_name TEXT,
  image TEXT,
  price NUMERIC,
  quantity INT,
  subtotal NUMERIC,
  is_available BOOLEAN
) LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

RETURN QUERY
SELECT
    c.id,
    ci.id,
    f.id,
    v.id,
    v.name,
    f.name,
    f.image,
    f.price,
    ci.quantity,
    f.price * ci.quantity,
    f.is_available
FROM
    public.carts c
    JOIN public.cart_items ci ON c.id = ci.cart_id
    JOIN public.food_items f ON ci.item_id = f.id
    JOIN public.vendors v ON c.vendor_id = v.id
WHERE
    c.user_id = auth.uid();

END;

$$;

CREATE OR REPLACE FUNCTION public.update_cart_quantity (p_cart_item_id UUID, p_quantity INT) RETURNS INT LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
DECLARE
v_cart_id UUID;

BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

IF p_quantity IS NULL
OR p_quantity <= 0 THEN RAISE EXCEPTION 'Quantity must be greater than zero';

END IF;

SELECT
    c.id INTO v_cart_id
FROM
    public.carts c
    JOIN public.cart_items ci ON c.id = ci.cart_id
WHERE
    ci.id = p_cart_item_id
    AND c.user_id = auth.uid() FOR
UPDATE
    OF c;

IF NOT FOUND THEN RAISE EXCEPTION 'Cart item not found or access denied';

END IF;

UPDATE
    public.cart_items
SET
    quantity = p_quantity
WHERE
    id = p_cart_item_id
    AND cart_id = v_cart_id;

IF NOT FOUND THEN RAISE EXCEPTION 'Cart item no longer exists';

END IF;

UPDATE
    public.carts
SET
    updated_at = NOW()
WHERE
    id = v_cart_id;

RETURN p_quantity;

END;

$$;

CREATE OR REPLACE FUNCTION public.remove_from_cart (p_cart_item_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
DECLARE
v_cart_id UUID;

BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

SELECT
    c.id INTO v_cart_id
FROM
    public.carts c
    JOIN public.cart_items ci ON c.id = ci.cart_id
WHERE
    ci.id = p_cart_item_id
    AND c.user_id = auth.uid() FOR
UPDATE
    OF c;

IF NOT FOUND THEN RAISE EXCEPTION 'Cart item not found or access denied';

END IF;

DELETE FROM
    public.cart_items
WHERE
    id = p_cart_item_id
    AND cart_id = v_cart_id;

IF NOT FOUND THEN RAISE EXCEPTION 'Cart item no longer exists';

END IF;

UPDATE
    public.carts
SET
    updated_at = NOW()
WHERE
    id = v_cart_id;

RETURN TRUE;

END;

$$;

-- Checkout
CREATE OR REPLACE FUNCTION public.checkout_pickup (
  p_cart_id UUID,
  p_request_id UUID,
  p_payment_method public.payment_method
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
DECLARE
v_user_id UUID;

v_vendor_id UUID;

v_subtotal NUMERIC;

v_transaction_id UUID;

BEGIN
v_user_id := auth.uid();

IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

IF p_request_id IS NULL THEN RAISE EXCEPTION 'Request ID is required';

END IF;

IF p_payment_method IS NULL THEN RAISE EXCEPTION 'Payment method is required';

END IF;

SELECT
    id INTO v_transaction_id
FROM
    public.transactions
WHERE
    id = p_request_id
    AND user_id = v_user_id
    AND order_type = 'pickup'
    AND scheduling_type = 'asap'
    AND payment_method = p_payment_method;

IF FOUND THEN RETURN v_transaction_id;

END IF;

IF EXISTS (
    SELECT
        1
    FROM
        public.transactions
    WHERE
        id = p_request_id
) THEN RAISE EXCEPTION 'Request ID already used for a different order';

END IF;

SELECT
    vendor_id INTO v_vendor_id
FROM
    public.carts
WHERE
    id = p_cart_id
    AND user_id = v_user_id FOR
UPDATE
;

IF NOT FOUND THEN RAISE EXCEPTION 'Cart not found or access denied';

END IF;

PERFORM 1
FROM
    public.cart_items ci
    JOIN public.food_items f ON ci.item_id = f.id
WHERE
    ci.cart_id = p_cart_id FOR
UPDATE
    OF ci FOR SHARE OF f;

IF NOT FOUND THEN RAISE EXCEPTION 'Cart is empty';

END IF;

IF EXISTS (
    SELECT
        1
    FROM
        public.cart_items ci
        JOIN public.food_items f ON ci.item_id = f.id
    WHERE
        ci.cart_id = p_cart_id
        AND (
            f.is_available = false
            OR f.vendor_id <> v_vendor_id
            OR ci.quantity <= 0
            OR f.price < 0
        )
) THEN RAISE EXCEPTION 'Cart contains invalid or unavailable items';

END IF;

SELECT
    SUM(f.price * ci.quantity) INTO v_subtotal
FROM
    public.cart_items ci
    JOIN public.food_items f ON ci.item_id = f.id
WHERE
    ci.cart_id = p_cart_id;

INSERT INTO
    public.transactions (
        id,
        user_id,
        vendor_id,
        order_type,
        scheduling_type,
        subtotal,
        discount_amount,
        total_amount,
        payment_method,
        payment_status,
        order_status
    )
VALUES
    (
        p_request_id,
        v_user_id,
        v_vendor_id,
        'pickup',
        'asap',
        v_subtotal,
        0,
        v_subtotal,
        p_payment_method,
        'paid',
        'pending'
    )
RETURNING
    id INTO v_transaction_id;

INSERT INTO
    public.transaction_items (
        transaction_id,
        item_id,
        quantity,
        unit_price
    )
SELECT
    v_transaction_id,
    ci.item_id,
    ci.quantity,
    f.price
FROM
    public.cart_items ci
    JOIN public.food_items f ON ci.item_id = f.id
WHERE
    ci.cart_id = p_cart_id;

DELETE FROM
    public.cart_items
WHERE
    cart_id = p_cart_id;

UPDATE
    public.carts
SET
    updated_at = NOW()
WHERE
    id = p_cart_id;

RETURN v_transaction_id;

END;

$$;

CREATE OR REPLACE FUNCTION public.checkout_delivery (
  p_cart_id UUID,
  p_request_id UUID,
  p_delivery_address TEXT,
  p_payment_method public.payment_method
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
DECLARE
v_user_id UUID;

v_vendor_id UUID;

v_subtotal NUMERIC;

v_transaction_id UUID;

BEGIN
v_user_id := auth.uid();

IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

IF p_request_id IS NULL THEN RAISE EXCEPTION 'Request ID is required';

END IF;

IF p_delivery_address IS NULL
OR trim(p_delivery_address) = '' THEN RAISE EXCEPTION 'Delivery address is required';

END IF;

IF p_payment_method IS NULL THEN RAISE EXCEPTION 'Payment method is required';

END IF;

SELECT
    id INTO v_transaction_id
FROM
    public.transactions
WHERE
    id = p_request_id
    AND user_id = v_user_id
    AND order_type = 'delivery'
    AND scheduling_type = 'asap'
    AND delivery_address = trim(p_delivery_address)
    AND payment_method = p_payment_method;

IF FOUND THEN RETURN v_transaction_id;

END IF;

IF EXISTS (
    SELECT
        1
    FROM
        public.transactions
    WHERE
        id = p_request_id
) THEN RAISE EXCEPTION 'Request ID already used for a different order';

END IF;

SELECT
    vendor_id INTO v_vendor_id
FROM
    public.carts
WHERE
    id = p_cart_id
    AND user_id = v_user_id FOR
UPDATE
;

IF NOT FOUND THEN RAISE EXCEPTION 'Cart not found or access denied';

END IF;

PERFORM 1
FROM
    public.cart_items ci
    JOIN public.food_items f ON ci.item_id = f.id
WHERE
    ci.cart_id = p_cart_id FOR
UPDATE
    OF ci FOR SHARE OF f;

IF NOT FOUND THEN RAISE EXCEPTION 'Cart is empty';

END IF;

IF EXISTS (
    SELECT
        1
    FROM
        public.cart_items ci
        JOIN public.food_items f ON ci.item_id = f.id
    WHERE
        ci.cart_id = p_cart_id
        AND (
            f.is_available = false
            OR f.vendor_id <> v_vendor_id
            OR ci.quantity <= 0
            OR f.price < 0
        )
) THEN RAISE EXCEPTION 'Cart contains invalid or unavailable items';

END IF;

SELECT
    SUM(f.price * ci.quantity) INTO v_subtotal
FROM
    public.cart_items ci
    JOIN public.food_items f ON ci.item_id = f.id
WHERE
    ci.cart_id = p_cart_id;

INSERT INTO
    public.transactions (
        id,
        user_id,
        vendor_id,
        order_type,
        scheduling_type,
        delivery_address,
        subtotal,
        discount_amount,
        total_amount,
        payment_method,
        payment_status,
        order_status
    )
VALUES
    (
        p_request_id,
        v_user_id,
        v_vendor_id,
        'delivery',
        'asap',
        trim(p_delivery_address),
        v_subtotal,
        0,
        v_subtotal,
        p_payment_method,
        'paid',
        'pending'
    )
RETURNING
    id INTO v_transaction_id;

INSERT INTO
    public.transaction_items (
        transaction_id,
        item_id,
        quantity,
        unit_price
    )
SELECT
    v_transaction_id,
    ci.item_id,
    ci.quantity,
    f.price
FROM
    public.cart_items ci
    JOIN public.food_items f ON ci.item_id = f.id
WHERE
    ci.cart_id = p_cart_id;

DELETE FROM
    public.cart_items
WHERE
    cart_id = p_cart_id;

UPDATE
    public.carts
SET
    updated_at = NOW()
WHERE
    id = p_cart_id;

RETURN v_transaction_id;

END;

$$;

-- Order Management
CREATE OR REPLACE FUNCTION public.get_vendor_orders () RETURNS TABLE (vendor_id UUID, orders JSONB) LANGUAGE plpgsql STABLE SECURITY INVOKER
SET
  search_path = '' AS $$
DECLARE
  v_vendor_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please log in first';
  END IF;

  IF public.current_user_role() <> 'vendor' THEN
    RAISE EXCEPTION 'Only vendors can view store orders';
  END IF;

  SELECT v.id INTO v_vendor_id
  FROM public.vendors v
  WHERE v.user_id = auth.uid();

  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::UUID, '[]'::JSONB;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    v_vendor_id,
    COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', t.id,
            'customer_username', p.username,
            'order_type', t.order_type,
            'scheduling_type', t.scheduling_type,
            'delivery_address', t.delivery_address,
            'transaction_datetime', t.transaction_datetime,
            'subtotal', t.subtotal,
            'discount_amount', t.discount_amount,
            'total_amount', t.total_amount,
            'payment_method', t.payment_method,
            'payment_status', t.payment_status,
            'order_status', t.order_status,
            'items', COALESCE(
              (
                SELECT jsonb_agg(
                  jsonb_build_object(
                    'id', ti.id,
                    'item_id', ti.item_id,
                    'food_name', COALESCE(f.name, 'Deleted item'),
                    'quantity', ti.quantity,
                    'unit_price', ti.unit_price
                  )
                  ORDER BY ti.id
                )
                FROM public.transaction_items ti
                LEFT JOIN public.food_items f ON f.id = ti.item_id
                WHERE ti.transaction_id = t.id
              ),
              '[]'::JSONB
            )
          )
          ORDER BY t.transaction_datetime DESC
        )
        FROM public.transactions t
        LEFT JOIN public.profiles p ON p.id = t.user_id
        WHERE t.vendor_id = v_vendor_id
      ),
      '[]'::JSONB
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.update_order_status (
  p_transaction_id UUID,
  p_new_status public.order_status
) RETURNS public.order_status LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
DECLARE
v_status public.order_status;

v_order_type public.order_type;

v_payment public.payment_status;

v_is_vendor BOOLEAN;

v_is_rider BOOLEAN;

v_rider_id UUID;

BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

IF p_new_status IS NULL THEN RAISE EXCEPTION 'Order status is required';

END IF;

SELECT
    t.order_status,
    t.order_type,
    t.payment_status,
    t.rider_id,
    COALESCE(
        v.user_id = auth.uid()
        AND vp.role = 'vendor',
        FALSE
    ),
    COALESCE(
        r.user_id = auth.uid()
        AND rp.role = 'rider'
        AND r.status <> 'suspended',
        FALSE
    ) INTO v_status,
    v_order_type,
    v_payment,
    v_rider_id,
    v_is_vendor,
    v_is_rider
FROM
    public.transactions t
    LEFT JOIN public.vendors v ON t.vendor_id = v.id
    LEFT JOIN public.profiles vp ON vp.id = v.user_id
    LEFT JOIN public.riders r ON t.rider_id = r.id
    LEFT JOIN public.profiles rp ON rp.id = r.user_id
WHERE
    t.id = p_transaction_id
    AND (
        (
            v.user_id = auth.uid()
            AND vp.role = 'vendor'
        )
        OR (
            r.user_id = auth.uid()
            AND rp.role = 'rider'
            AND r.status <> 'suspended'
        )
    ) FOR
UPDATE
    OF t;

IF NOT FOUND THEN RAISE EXCEPTION 'Order not found or access denied';

END IF;

IF v_status = p_new_status THEN RETURN v_status;

END IF;

IF v_is_vendor
AND (
    (
        v_status = 'pending'
        AND p_new_status IN ('confirmed', 'cancelled')
    )
    OR (
        v_status = 'confirmed'
        AND p_new_status IN ('preparing', 'cancelled')
    )
    OR (
        v_status = 'preparing'
        AND p_new_status = 'ready_for_pickup'
    )
    OR (
        v_status = 'ready_for_pickup'
        AND p_new_status = 'completed'
        AND v_order_type = 'pickup'
        AND v_payment = 'paid'
    )
) THEN NULL;

ELSIF v_is_rider
AND v_order_type = 'delivery'
AND (
    (
        v_status = 'ready_for_pickup'
        AND p_new_status = 'out_for_delivery'
    )
    OR (
        v_status = 'out_for_delivery'
        AND p_new_status = 'completed'
        AND v_payment = 'paid'
    )
) THEN NULL;

ELSE RAISE EXCEPTION 'Invalid order status change';

END IF;

UPDATE
    public.transactions
SET
    order_status = p_new_status
WHERE
    id = p_transaction_id;

IF v_is_rider
AND p_new_status = 'completed'
AND NOT EXISTS (
    SELECT
        1
    FROM
        public.transactions
    WHERE
        rider_id = v_rider_id
        AND order_status NOT IN ('completed', 'cancelled')
) THEN
UPDATE
    public.riders
SET
    STATUS = 'available'
WHERE
    id = v_rider_id
    AND STATUS = 'busy';

END IF;

RETURN p_new_status;

END;

$$;

-- Admin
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

CREATE OR REPLACE FUNCTION public.admin_delete_transaction (p_transaction_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required.'; END IF;

  DELETE FROM public.transactions WHERE id = p_transaction_id;

  IF NOT FOUND THEN RAISE EXCEPTION 'Transaction not found.'; END IF;
  RETURN TRUE;
END;
$$;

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

-- Grants
GRANT USAGE ON SCHEMA public TO anon,
authenticated,
service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

GRANT
SELECT
  ON public.vendors,
  public.food_items TO anon;

GRANT
SELECT
  ON public.profiles,
  public.food_items,
  public.vendors,
  public.transactions,
  public.transaction_items TO authenticated;

REVOKE
UPDATE ON public.profiles
FROM
  authenticated;

GRANT
UPDATE (username, address, role) ON public.profiles TO authenticated;

GRANT INSERT,
UPDATE,
DELETE ON public.vendors TO authenticated;

GRANT INSERT,
DELETE ON public.food_items TO authenticated;

REVOKE
UPDATE ON public.food_items
FROM
  authenticated;

GRANT
UPDATE (
  name,
  price,
  category,
  description,
  image,
  is_available
) ON public.food_items TO authenticated;

GRANT
SELECT
,
  INSERT ON public.carts TO authenticated;

GRANT
SELECT
,
  INSERT,
  DELETE ON public.cart_items TO authenticated;

REVOKE
UPDATE ON public.carts,
public.cart_items
FROM
  authenticated;

GRANT
UPDATE (updated_at) ON public.carts TO authenticated;

GRANT
UPDATE (quantity) ON public.cart_items TO authenticated;

REVOKE ALL ON FUNCTION public.handle_new_user (),
public.get_vendors (),
public.get_vendor_by_id (UUID),
public.get_vendor_by_user_id (UUID),
public.create_vendor (TEXT, TEXT, TEXT, TEXT),
public.update_vendor (UUID, TEXT, TEXT, TEXT, TEXT),
public.delete_vendor (UUID),
public.add_food_item (TEXT, NUMERIC, TEXT, TEXT, TEXT),
public.get_food_items (UUID, BOOLEAN),
public.update_food_item (UUID, TEXT, NUMERIC, TEXT, TEXT, TEXT, BOOLEAN),
public.delete_food_item (UUID),
public.add_to_cart (UUID, INT),
public.get_cart (),
public.update_cart_quantity (UUID, INT),
public.remove_from_cart (UUID),
public.checkout_pickup (UUID, UUID, public.payment_method),
public.checkout_delivery (UUID, UUID, TEXT, public.payment_method),
public.get_vendor_orders (),
public.update_order_status (UUID, public.order_status),
public.admin_get_transactions (TIMESTAMPTZ, TIMESTAMPTZ),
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
public.admin_delete_user (UUID)
FROM
  PUBLIC,
  anon,
  authenticated;

GRANT
EXECUTE ON FUNCTION public.get_vendors (),
public.get_vendor_by_id (UUID),
public.get_food_items (UUID, BOOLEAN) TO anon,
authenticated;

GRANT
EXECUTE ON FUNCTION public.get_vendor_by_user_id (UUID),
public.create_vendor (TEXT, TEXT, TEXT, TEXT),
public.update_vendor (UUID, TEXT, TEXT, TEXT, TEXT),
public.delete_vendor (UUID),
public.add_food_item (TEXT, NUMERIC, TEXT, TEXT, TEXT),
public.update_food_item (UUID, TEXT, NUMERIC, TEXT, TEXT, TEXT, BOOLEAN),
public.delete_food_item (UUID),
public.add_to_cart (UUID, INT),
public.get_cart (),
public.update_cart_quantity (UUID, INT),
public.remove_from_cart (UUID),
public.checkout_pickup (UUID, UUID, public.payment_method),
public.checkout_delivery (UUID, UUID, TEXT, public.payment_method),
public.get_vendor_orders (),
public.update_order_status (UUID, public.order_status),
public.admin_get_transactions (TIMESTAMPTZ, TIMESTAMPTZ),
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
public.admin_delete_user (UUID) TO authenticated;

COMMIT;
