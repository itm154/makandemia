-- Checkout management
BEGIN
;

-- Pickup checkout
CREATE
OR REPLACE FUNCTION public.checkout_pickup(p_cart_id UUID, p_request_id UUID) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER
SET
    search_path = '' AS
$$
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

-- Check for existing order
SELECT
    id INTO v_transaction_id
FROM
    public.transactions
WHERE
    id = p_request_id
    AND user_id = v_user_id
    AND vendor_id = v_vendor_id
    AND order_type = 'pickup'
    AND scheduling_type = 'asap';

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

-- Save order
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
        'pending',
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

-- Clear cart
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

$$
;

-- Delivery checkout
CREATE
OR REPLACE FUNCTION public.checkout_delivery(
    p_cart_id UUID,
    p_request_id UUID,
    p_delivery_address TEXT
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER
SET
    search_path = '' AS
$$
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

-- Check for existing order
SELECT
    id INTO v_transaction_id
FROM
    public.transactions
WHERE
    id = p_request_id
    AND user_id = v_user_id
    AND vendor_id = v_vendor_id
    AND order_type = 'delivery'
    AND scheduling_type = 'asap';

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

-- Save order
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
        'pending',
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

-- Clear cart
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

$$
;

-- Transaction history
CREATE
OR REPLACE FUNCTION public.get_transaction_history() RETURNS TABLE (
    transaction_id UUID,
    vendor_name TEXT,
    order_type public.order_type,
    transaction_datetime TIMESTAMPTZ,
    subtotal NUMERIC,
    total_amount NUMERIC,
    payment_status public.payment_status,
    order_status public.order_status
) LANGUAGE plpgsql SECURITY INVOKER
SET
    search_path = '' AS
$$
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

RETURN QUERY
SELECT
    t.id,
    v.name,
    t.order_type,
    t.transaction_datetime,
    t.subtotal,
    t.total_amount,
    t.payment_status,
    t.order_status
FROM
    public.transactions t
    JOIN public.vendors v ON t.vendor_id = v.id
WHERE
    t.user_id = auth.uid()
ORDER BY
    t.transaction_datetime DESC;

END;

$$
;

-- Transaction details
CREATE
OR REPLACE FUNCTION public.get_transaction_details(p_transaction_id UUID) RETURNS TABLE (
    item_id UUID,
    food_name TEXT,
    quantity INT,
    unit_price NUMERIC,
    subtotal NUMERIC
) LANGUAGE plpgsql SECURITY INVOKER
SET
    search_path = '' AS
$$
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

IF NOT EXISTS (
    SELECT
        1
    FROM
        public.transactions
    WHERE
        id = p_transaction_id
        AND user_id = auth.uid()
) THEN RAISE EXCEPTION 'Transaction not found or access denied';

END IF;

RETURN QUERY
SELECT
    ti.item_id,
    f.name,
    ti.quantity,
    ti.unit_price,
    ti.quantity * ti.unit_price
FROM
    public.transaction_items ti
    JOIN public.food_items f ON ti.item_id = f.id
WHERE
    ti.transaction_id = p_transaction_id;

END;

$$
;

-- Permissions
GRANT
SELECT
    ON public.transactions,
    public.transaction_items TO authenticated;

REVOKE EXECUTE ON FUNCTION public.checkout_pickup(UUID, UUID),
public.checkout_delivery(UUID, UUID, TEXT),
public.get_transaction_history(),
public.get_transaction_details(UUID)
FROM
    PUBLIC,
    anon,
    authenticated;

GRANT EXECUTE ON FUNCTION public.checkout_pickup(UUID, UUID),
public.checkout_delivery(UUID, UUID, TEXT),
public.get_transaction_history(),
public.get_transaction_details(UUID) TO authenticated;

COMMIT;
