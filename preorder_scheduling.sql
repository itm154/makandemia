BEGIN;

-- 1. Get Available Timeslots
--    Customers can view active slots with remaining capacity

CREATE OR REPLACE FUNCTION public.get_available_timeslots(
    p_vendor_id UUID,
    p_slot_date DATE
)
RETURNS TABLE(
    timeslot_id UUID,
    vendor_id UUID,
    slot_date DATE,
    start_time TIME,
    end_time TIME,
    max_orders INTEGER,
    booked_orders INTEGER,
    remaining_orders INTEGER
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_today DATE;
    v_current_time TIME;
BEGIN
    v_today := (NOW() AT TIME ZONE 'Asia/Kuching')::DATE;
    v_current_time :=(NOW() AT TIME ZONE 'Asia/Kuching')::TIME;
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'USER must be logged in.';
    END IF;

    IF p_vendor_id IS NULL OR p_slot_date IS NULL THEN
        RAISE EXCEPTION 'Vendor ID and slot date are required.';
    END IF;

    IF p_slot_date < v_today THEN
        RAISE EXCEPTION 'Cannot view timeslots for past dates.';
    END IF;

    RETURN QUERY
    SELECT
        s.id,
        s.vendor_id,
        s.slot_date,
        s.start_time,
        s.end_time,
        s.max_orders,
        COUNT(t.id)::INTEGER,
        (s.max_orders - COUNT(t.id)::INTEGER)
    FROM public.vendor_timeslots s
    LEFT JOIN public.transactions t
        ON t.timeslot_id = s.id
        AND t.scheduling_type = 'scheduled'
        AND t.order_status <> 'cancelled'
    WHERE s.vendor_id = p_vendor_id
        AND s.slot_date = p_slot_date
        AND s.is_active = TRUE
        AND s.max_orders > 0
        AND(
            s.slot_date > v_today
            OR s.start_time > v_current_time
        )
    GROUP BY
        s.id,
        s.vendor_id,
        s.slot_date,
        s.start_time,
        s.end_time,
        s.max_orders
    HAVING COUNT(t.id) < s.max_orders
    ORDER BY s.start_time;
END;
$$;

-- 2. Create Vendor Timeslot
--    Only the owner of the vendor can create slots

CREATE OR REPLACE FUNCTION public.create_vendor_timeslot(
    p_vendor_id UUID,
    p_slot_date DATE,
    p_start_time TIME,
    p_end_time TIME,
    p_max_orders INTEGER
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_vendor_id UUID;
    v_timeslot_id UUID;
    v_today DATE;
    v_current_time TIME;
BEGIN
    v_today := (NOW() AT TIME ZONE 'Asia/Kuching')::DATE;
    v_current_time :=(NOW() AT TIME ZONE 'Asia/Kuching')::TIME;

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'User must be logged in.';
    END IF;

    IF p_vendor_id IS NULL
        OR p_slot_date IS NULL
        OR p_start_time IS NULL
        OR p_end_time IS NULL
        OR p_max_orders IS NULL
    THEN
        RAISE EXCEPTION 'All timeslot details are required.';
    END IF;

    IF p_slot_date < v_today THEN
        RAISE EXCEPTION 'Cannot create a timeslot for a past date.';
    END IF;

    IF p_start_time >= p_end_time THEN
        RAISE EXCEPTION 'End time must be later than start time.';
    END IF;

    IF p_slot_date = v_today
        AND p_start_time <= v_current_time
    THEN
        RAISE EXCEPTION 'Timeslot must start in the future.';
    END IF;

    IF p_max_orders <= 0 THEN
        RAISE EXCEPTION 'Maximum orders must be greater than zero.';
    END IF;

    -- Verify vendor ownership and lock vendor row
    SELECT v.id
    INTO v_vendor_id
    FROM public.vendors v
    WHERE v.id = p_vendor_id AND v.user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'vendor not found or access denied.';
    END IF;

    -- Prevent overlapping active timeslots
    IF EXISTS(
        SELECT 1
        FROM public.vendor_timeslots s
        WHERE s.vendor_id = p_vendor_id
            AND s.slot_date = p_slot_date
            AND s.is_active = TRUE
            AND s.start_time < p_end_time
            AND s.end_time > p_start_time
    )
    THEN
        RAISE EXCEPTION 'Timeslot overlaps with an existing active timeslot.';
    END IF;

    INSERT INTO public.vendor_timeslots(
        vendor_id,
        slot_date,
        start_time,
        end_time,
        max_orders,
        is_active
    )
    VALUES(
        p_vendor_id,
        p_slot_date,
        p_start_time,
        p_end_time,
        p_max_orders,
        TRUE
    )
    RETURNING id INTO v_timeslot_id;

    RETURN v_timeslot_id;
END;
$$;

-- 3. Update Vendor Timeslot
--    Only the vendor owner can update their slots

CREATE OR REPLACE FUNCTION public.update_vendor_timeslot(
    p_timeslot_id UUID,
    p_slot_date DATE,
    p_start_time TIME,
    p_end_time TIME,
    p_max_orders INTEGER,
    p_is_active BOOLEAN
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_vendor_id UUID;
    v_booked_orders INTEGER;
    v_current_date DATE;
    v_current_start TIME;
    v_current_end TIME;
    v_today DATE;
    v_current_time TIME;
BEGIN
    v_today := (NOW() AT TIME ZONE 'Asia/Kuching')::DATE;
    v_current_time :=(NOW() AT TIME ZONE 'Asia/Kuching')::TIME;

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'User must be logged in.';
    END IF;

    IF p_timeslot_id IS NULL
        OR p_slot_date IS NULL
        OR p_start_time IS NULL
        OR p_end_time IS NULL
        OR p_max_orders IS NULL
        OR p_is_active IS NULL
    THEN
        RAISE EXCEPTION 'All timeslot details are required.';
    END IF;

    IF p_slot_date < v_today THEN
        RAISE EXCEPTION 'Cannot create a timeslot for a past date.';
    END IF;

    IF p_start_time >= p_end_time THEN
        RAISE EXCEPTION 'End time must be later than start time.';
    END IF;

    IF p_max_orders <= 0 THEN
        RAISE EXCEPTION 'Maximum orders must be greater than zero.';
    END IF;

    -- Find slot and verify ownership
    SELECT
        s.vendor_id,
        s.slot_date,
        s.start_time,
        s.end_time
    INTO
        v_vendor_id,
        v_current_date,
        v_current_start,
        v_current_end
    FROM public.vendor_timeslots s
    JOIN public.vendors v
        ON v.id = s.vendor_id
    WHERE s.id = p_timeslot_id
        AND v.user_id = auth.uid()
    FOR UPDATE OF s;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Timeslot not found or access denied.';
    END IF;

    -- Lock vendor row to coordinate slot changes
    PERFORM 1
    FROM public.vendors v
    WHERE v.id = v_vendor_id
    FOR UPDATE;

    -- Count orders already using this timeslot
    SELECT COUNT(*)::INTEGER
    INTO v_booked_orders
    FROM public.transactions t
    WHERE t.timeslot_id = p_timeslot_id
        AND t.schedule_type = 'scheduled'
        AND t.order_status <> 'cancelled';

    -- Do not change the date/time of an already booked slot
    IF v_booked_orders > 0
        AND(
            p_slot_date IS DISTINCT FROM v_current_date
            OR p_start_time IS DISTINCT FROM v_current_start
            OR p_end_time IS DISTINCT FROM v_current_end
        )
    THEN
        RAISE EXCEPTION 'Cannot change date or time because this timeslot has existing orders.';
    END IF;

    -- Do not deactivate a slot that already has orders
    IF v_booked_orders > 0 AND p_is_active = FALSE THEN
        RAISE EXCEPTION 'Cannot deactivate a timeslot with existing orders.';
    END IF;

    -- Capacity cannot be lower than existing bookings
    IF p_max_orders < v_booked_orders THEN
        RAISE EXCEPTION 'Maximum orders cannot be lower than existing bookings.';
    END IF;

    IF p_slot_date = v_today
        AND p_start_time <= v_current_time
        AND v_booked_orders = 0
        AND p_is_active = TRUE
    THEN
        RAISE EXCEPTION 'An active timeslot must start in the future.';
    END IF;

    -- Check for overlapping timeslots
    IF p_is_active = TRUE
        AND EXISTS(
            SELECT 1
            FROM public.vendor_timeslots s
            WHERE s.vendor_id = v_vendor_id
                AND s.id <> p_timeslot_id
                AND s.slot_date = p_slot_date
                AND s.is_active = TRUE
                AND s.start_time < p_end_time
                AND s.end_time > p_start_time
        )
    THEN
        RAISE EXCEPTION 'Timeslot overlaps with another active timeslot.';
    END IF;

    UPDATE public.vendor_timeslots
    SET
        slot_date = p_slot_date,
        start_time = p_start_time,
        end_time = p_end_time,
        max_orders = p_max_orders,
        is_active = p_is_active
    WHERE id = p_timeslot_id;

    RETURN TRUE;
END;
$$;

-- 4. Deactive Vendor Timeslot

CREATE OR REPLACE FUNCTION public.deactivate_vendor_timeslot(
    p_timeslot_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_vendor_id UUID;
    v_booked_orders INTEGER;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'User must be logged in.';
    END IF;

    IF p_timeslot_id IS NULL THEN
        RAISE EXCEPTION 'Timeslot ID is required.';
    END IF;

    SELECT s.vendor_id
    INTO v_vendor_id
    FROM public.vendor_timeslots s
    JOIN public.vendors v
        ON v.id = s.vendor_id
    WHERE s.id = p_timeslot_id
        AND v.user_id = auth.uid()
    FOR UPDATE OF s;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Timeslot not found or access denied.';
    END IF;

    SELECT COUNT(*)::INTEGER
    INTO v_booked_orders
    FROM public.transactions t
    WHERE t.timeslot_id = p_timeslot_id
        AND t.schedule_type = 'scheduled'
        AND t.order_status <> 'cancelled';

    IF v_booked_orders > 0 THEN
        RAISE EXCEPTION 'Cannot deactivate a timeslot with existing orders.';
    END IF;

    UPDATE public.vendor_timeslots
    SET is_active = FALSE
    WHERE id = p_timeslot_id;

    RETURN TRUE;
END;
$$;

-- 5. Function Permissions

REVOKE ALL ON FUNCTION
    public.get_available_timeslots(UUID, DATE)
FROM PUBLIC;

REVOKE ALL ON FUNCTION
    public.create_vendor_timeslot(UUID, DATE, TIME, TIME, INTEGER)
FROM PUBLIC;

REVOKE ALL ON FUNCTION
    public.update_vendor_timeslot(UUID, DATE, TIME, TIME, INTEGER, BOOLEAN)
FROM PUBLIC;

REVOKE ALL ON FUNCTION
    public.deactivate_vendor_timeslot(UUID)
FROM PUBLIC;


GRANT EXECUTE ON FUNCTION
    public.get_available_timeslots(UUID, DATE)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.create_vendor_timeslot(UUID, DATE, TIME, TIME, INTEGER)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.update_vendor_timeslot(UUID, DATE, TIME, TIME, INTEGER, BOOLEAN)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.deactivate_vendor_timeslot(UUID)
TO authenticated;

COMMIT;