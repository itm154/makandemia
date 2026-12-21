BEGIN;

CREATE OR REPLACE FUNCTION public.get_vendor_orders () RETURNS TABLE (
  transaction_id UUID,
  order_type public.order_type,
  scheduling_type public.scheduling_type,
  transaction_datetime TIMESTAMPTZ,
  total_amount NUMERIC,
  payment_status public.payment_status,
  order_status public.order_status
) LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

IF NOT EXISTS (
    SELECT
        1
    FROM
        public.vendors v
        JOIN public.profiles p ON p.id = v.user_id
    WHERE
        v.user_id = auth.uid()
        AND p.role = 'vendor'
) THEN RAISE EXCEPTION 'Only vendors can view store orders';

END IF;

RETURN QUERY
SELECT
    t.id,
    t.order_type,
    t.scheduling_type,
    t.transaction_datetime,
    t.total_amount,
    t.payment_status,
    t.order_status
FROM
    public.transactions t
    JOIN public.vendors v ON t.vendor_id = v.id
WHERE
    v.user_id = auth.uid()
ORDER BY
    t.transaction_datetime DESC;

END;

$$;

CREATE OR REPLACE FUNCTION public.get_vendor_order_details (p_transaction_id UUID) RETURNS TABLE (
  item_id UUID,
  food_name TEXT,
  quantity INT,
  unit_price NUMERIC,
  subtotal NUMERIC
) LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

IF NOT EXISTS (
    SELECT
        1
    FROM
        public.transactions t
        JOIN public.vendors v ON t.vendor_id = v.id
        JOIN public.profiles p ON p.id = v.user_id
    WHERE
        t.id = p_transaction_id
        AND v.user_id = auth.uid()
        AND p.role = 'vendor'
) THEN RAISE EXCEPTION 'Order not found or access denied';

END IF;

RETURN QUERY
SELECT
    ti.item_id,
    COALESCE(f.name, 'Deleted item'),
    ti.quantity,
    ti.unit_price,
    ti.quantity * ti.unit_price
FROM
    public.transaction_items ti
    LEFT JOIN public.food_items f ON ti.item_id = f.id
WHERE
    ti.transaction_id = p_transaction_id;

END;

$$;

CREATE OR REPLACE FUNCTION public.claim_delivery (p_transaction_id UUID) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER
SET
  search_path = '' AS $$
DECLARE
v_rider_id UUID;

v_claimed_id UUID;

BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

SELECT
    r.id INTO v_rider_id
FROM
    public.riders r
    JOIN public.profiles p ON p.id = r.user_id
WHERE
    r.user_id = auth.uid()
    AND p.role = 'rider'
    AND r.status = 'available';

IF NOT FOUND THEN RAISE EXCEPTION 'Only available riders can claim deliveries';

END IF;

UPDATE
    public.transactions
SET
    rider_id = v_rider_id
WHERE
    id = p_transaction_id
    AND order_type = 'delivery'
    AND rider_id IS NULL
    AND order_status IN ('confirmed', 'preparing', 'ready_for_pickup')
RETURNING
    id INTO v_claimed_id;

IF NOT FOUND THEN RAISE EXCEPTION 'Delivery order unavailable or already claimed';

END IF;

UPDATE
    public.riders
SET
    STATUS = 'busy'
WHERE
    id = v_rider_id;

RETURN v_claimed_id;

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

GRANT
SELECT
  ON public.transactions,
  public.transaction_items TO authenticated;

REVOKE
EXECUTE ON FUNCTION public.get_vendor_orders (),
public.get_vendor_order_details (UUID),
public.claim_delivery (UUID),
public.update_order_status (UUID, public.order_status)
FROM
  PUBLIC,
  anon,
  authenticated;

GRANT
EXECUTE ON FUNCTION public.get_vendor_orders (),
public.get_vendor_order_details (UUID),
public.claim_delivery (UUID),
public.update_order_status (UUID, public.order_status) TO authenticated;

COMMIT;
