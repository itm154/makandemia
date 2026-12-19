BEGIN;

-- 1. Get Rider Profile

CREATE OR REPLACE FUNCTION public.get_rider_profile()
RETURNS TABLE(
    rider_id UUID,
    full_name TEXT,
    rider_status public.rider_status
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'USER must be logged in.';
    END IF;

    RETURN QUERY
    SELECT
        r.id,
        p.full_name,
        r.status
    FROM public.riders r
    JOIN public.profiles p
        ON p.id = r.user_id
    WHERE r.user_id = auth.uid();
END;
$$;

-- 2. Update Rider Availability
--    Riders can only choose available/offline

CREATE OR REPLACE FUNCTION public.update_rider_availability(
    p_status public.rider_status
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_rider_id UUID;
    v_current_status public.rider_status;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'User must be logged in.';
    END IF;

    IF p_status IS NULL THEN
        RAISE EXCEPTION 'Rider status is required.';
    END IF;

    IF p_status NOT IN ('available', 'offline') THEN
        RAISE EXCEPTION 'Riders can only change their status to available or offline.';
    END IF;

    SELECT r.id, r.status
    INTO v_rider_id, v_current_status
    FROM public.riders r
    WHERE r.user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Rider profile not found.';
    END IF;

    IF v_current_status = 'suspended' THEN
        RAISE EXCEPTION 'Suspended riders cannot change their status.';
    END IF;

    IF v_current_status = 'busy' THEN
        RAISE EXCEPTION 'You cannot change availability while handling a delivery.';
    END IF;

    -- Prevent rider from going offline while an active delivery is still assigned to them
    IF p_status = 'offline'
        AND EXISTS(
            SELECT 1
            FROM public.transactions t
            WHERE t.rider_id = v_rider_id
                AND t.order_type = 'delivery'
                AND t.order_status NOT IN ('completed', 'cancelled')
        )
    THEN
        RAISE EXCEPTION 'Complete or cancel your active delivery before going offline.';
    END IF;

    UPDATE public.riders
    SET status = p_status
    WHERE id = v_rider_id;

    RETURN TRUE;
END;
$$;

-- 3. Get Rider Delivery History

CREATE OR REPLACE FUNCTION public.get_rider_delivery_history()
RETURNS TABLE(
    transaction_id UUID,
    vendor_id UUID,
    order_status public.order_status,
    delivery_address TEXT,
    total_amount NUMERIC,
    transaction_datetime TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT
        t.id,
        t.vendor_id,
        t.order_status,
        t.delivery_address,
        t.total_amount,
        t.transaction_datetime
    FROM public.transactions t
    JOIN public.riders r
        ON r.id = t.rider_id
    WHERE r.user_id = auth.uid()
        AND t.order_type = 'delivery'
    ORDER BY t.transaction_datetime DESC;
$$;

-- 4. Admin Update Rider Status
--    Admin can set available, offline or suspended
--    Busy status is controlled by delivery assignment

CREATE OR REPLACE FUNCTION public.admin_update_rider_status(
    p_rider_id UUID,
    p_status public.rider_status
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_current_status public.rider_status;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'User must be logged in.';
    END IF;

    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Only administrators can update rider status.';
    END IF;

    IF p_rider_id IS NULL THEN
        RAISE EXCEPTION 'Rider ID is required.';
    END IF;

    IF p_status IS NULL THEN
        RAISE EXCEPTION 'Rider status is required.';
    END IF;

    IF p_status NOT IN ('available', 'offline', 'suspended') THEN
        RAISE EXCEPTION 'Admin can only set available, offline or suspended status.';
    END IF;

    SELECT r.status
    INTO v_current_status
    FROM public.riders r
    WHERE r.id = p_rider_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Rider not found.';
    END IF;

    IF v_current_status = 'busy' THEN
        RAISE EXCEPTION 'Cannot change the status of a rider handling a delivery.';
    END IF;

    UPDATE public.riders
    SET status = p_status
    WHERE id = p_rider_id;

    RETURN TRUE;
END;
$$;

-- 5. Function Permissions

REVOKE ALL ON FUNCTION
    public.get_rider_profile()
FROM PUBLIC;

REVOKE ALL ON FUNCTION
    public.update_rider_availability(public.rider_status)
FROM PUBLIC;

REVOKE ALL ON FUNCTION
    public.get_rider_delivery_history()
FROM PUBLIC;

REVOKE ALL ON FUNCTION
    public.admin_update_rider_status(UUID, public.rider_status)
FROM PUBLIC;


GRANT EXECUTE ON FUNCTION
    public.get_rider_profile()
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.update_rider_availability(public.rider_status)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.get_rider_delivery_history()
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.admin_update_rider_status(UUID, public.rider_status)
TO authenticated;

COMMIT;