-- Shopping Cart module
BEGIN
;

-- Ensure composite unique constraints required by ON CONFLICT
DO
$$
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

$$
;

-- Add available item to cart
CREATE
OR REPLACE FUNCTION public.add_to_cart(
    p_item_id UUID,
    p_quantity INT DEFAULT 1
) RETURNS UUID LANGUAGE plpgsql SECURITY INVOKER
SET
    search_path = '' AS
$$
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

$$
;

-- List all items across cart
CREATE
OR REPLACE FUNCTION public.get_cart() RETURNS TABLE (
    cart_id UUID,
    cart_item_id UUID,
    item_id UUID,
    vendor_id UUID,
    vendor_name TEXT,
    food_name TEXT,
    price NUMERIC,
    quantity INT,
    subtotal NUMERIC
) LANGUAGE plpgsql SECURITY INVOKER
SET
    search_path = '' AS
$$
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
    f.price,
    ci.quantity,
    f.price * ci.quantity
FROM
    public.carts c
    JOIN public.cart_items ci ON c.id = ci.cart_id
    JOIN public.food_items f ON ci.item_id = f.id
    JOIN public.vendors v ON c.vendor_id = v.id
WHERE
    c.user_id = auth.uid();

END;

$$
;

-- Set item's quantity to absolute positive integer
CREATE
OR REPLACE FUNCTION public.update_cart_quantity(p_cart_item_id UUID, p_quantity INT) RETURNS INT LANGUAGE plpgsql SECURITY INVOKER
SET
    search_path = '' AS
$$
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

$$
;

-- Delete one item from cart, not the food listing.
CREATE
OR REPLACE FUNCTION public.remove_from_cart(p_cart_item_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY INVOKER
SET
    search_path = '' AS
$$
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

$$
;

-- Calculate subtotal of food
CREATE
OR REPLACE FUNCTION public.calculate_cart_subtotal(p_cart_id UUID) RETURNS NUMERIC LANGUAGE plpgsql SECURITY INVOKER
SET
    search_path = '' AS
$$
DECLARE
v_subtotal NUMERIC;

BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

IF NOT EXISTS (
    SELECT
        1
    FROM
        public.carts
    WHERE
        id = p_cart_id
        AND user_id = auth.uid()
) THEN RAISE EXCEPTION 'Cart not found or access denied';

END IF;

SELECT
    COALESCE(SUM(f.price * ci.quantity), 0) INTO v_subtotal
FROM
    public.cart_items ci
    JOIN public.food_items f ON ci.item_id = f.id
WHERE
    ci.cart_id = p_cart_id;

RETURN v_subtotal;

END;

$$
;

-- Permissions
GRANT USAGE ON SCHEMA public TO authenticated;

GRANT
SELECT
    ON public.food_items,
    public.vendors TO authenticated;

GRANT
SELECT
,
INSERT
    ON public.carts TO authenticated;

GRANT
SELECT
,
INSERT
,
    DELETE ON public.cart_items TO authenticated;

-- review existing privileges before integrating on the shared project.
REVOKE
UPDATE
    ON public.carts,
    public.cart_items
FROM
    authenticated;

GRANT
UPDATE
    (updated_at) ON public.carts TO authenticated;

GRANT
UPDATE
    (quantity) ON public.cart_items TO authenticated;

REVOKE EXECUTE ON FUNCTION public.add_to_cart(UUID, INT),
public.get_cart(),
public.update_cart_quantity(UUID, INT),
public.remove_from_cart(UUID),
public.calculate_cart_subtotal(UUID)
FROM
    PUBLIC,
    anon,
    authenticated;

GRANT EXECUTE ON FUNCTION public.add_to_cart(UUID, INT),
public.get_cart(),
public.update_cart_quantity(UUID, INT),
public.remove_from_cart(UUID),
public.calculate_cart_subtotal(UUID) TO authenticated;

COMMIT;
