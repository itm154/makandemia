BEGIN;

-- 1. Record Payment
--    Save customer's selected payment method
--    Only the transaction owner can record payment
--    Payment must still be pending

CREATE OR REPLACE FUNCTION public.record_payment(
    p_transaction_id UUID,
    p_payment_method public.payment_method
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_payment_status public.payment_status;
    v_order_status public.order_status;
BEGIN
    -- Check login
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'User must be logged in.';
    END IF;

    -- Validate transaction ID
    IF p_transaction_id IS NULL THEN
        RAISE EXCEPTION 'Transaction ID is required.';
    END IF;

    -- Validate payment method
    IF p_payment_method IS NULL THEN
        RAISE EXCEPTION 'Payment method is required.';
    END IF;

    -- Check transaction ownership and payment status
    SELECT t.payment_status, t.order_status
    INTO v_payment_status, v_order_status
    FROM public.transactions t
    WHERE t.id = p_transaction_id
        AND t.user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN 
        RAISE EXCEPTION 'Transaction not found or access denied.';
    END IF;

    -- Check order status
    IF v_order_status = 'cancelled' THEN
        RAISE EXCEPTION 'Cannot record payment for cancelled orders.';
    END IF;

    -- Check payment status: Only pending payments can be recorded
    IF v_payment_status <> 'pending' THEN
        RAISE EXCEPTION
            'Payment can only be recorded for pending transactions.';
    END IF;

    -- Save payment method
    UPDATE public.transactions
    SET payment_method = p_payment_method
    WHERE id = p_transaction_id
        AND user_id = auth.uid();

    RETURN TRUE;
END;
$$;

-- 2. Get Payment Details
--    Retrieve payment info for a transaction
--    RLS controls which ransactions the caller can view

CREATE OR REPLACE FUNCTION public.get_payment_details(
    p_transaction_id UUID
)
RETURNS TABLE(
    transaction_id UUID,
    total_amount NUMERIC,
    payment_method public.payment_method,
    payment_status public.payment_status,
    transaction_datetime TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT
        t.id,
        t.total_amount,
        t.payment_method,
        t.payment_status,
        t.transaction_datetime
    FROM public.transactions t
    WHERE t.id = p_transaction_id;
$$;

-- 3. Confirm Cash Payment
--    Vendor or admin confirms that cash has been received
--    Only the transaction's vendor or admin can confirm

CREATE OR REPLACE FUNCTION public.confirm_cash_payment(
    p_transaction_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_payment_method public.payment_method;
    v_payment_status public.payment_status;
    v_order_status public.order_status;
    v_vendor_id UUID;
BEGIN
    -- Check login
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'User must be logged in.';
    END IF;

    -- Validate transaction ID
    IF p_transaction_id IS NULL THEN
        RAISE EXCEPTION 'Transaction ID is required.';
    END IF;

    -- Retrive transaction info
    SELECT
        t.payment_method,
        t.payment_status,
        t.order_status,
        t.vendor_id
    INTO
        v_payment_method,
        v_payment_status,
        v_order_status,
        v_vendor_id
    FROM public.transactions t
    WHERE t.id = p_transaction_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Transaction not found.';
    END IF;

    -- Check vendor ownership or admin permission
    IF NOT(
        EXISTS(
            SELECT 1
            FROM public.vendors v
            WHERE v.id = v_vendor_id AND v.user_id = auth.uid()
        )
        OR public.is_admin()
    )THEN
        RAISE EXCEPTION 'Access denied.';
    END IF;

    -- Check order status
    IF v_order_status = 'cancelled' THEN
        RAISE EXCEPTION 'Cannot confirm payment for cancelled orders.';
    END IF;

    -- Check payment method
    IF v_payment_method IS DISTINCT FROM 'cash' THEN
        RAISE EXCEPTION 'This transaction does not use cash payment.';
    END IF;

    -- Check payment status
    IF v_payment_status <> 'pending' THEN
        RAISE EXCEPTION 'Only pending cash payments can be confirmed.';
    END IF;

    -- Confirm payment
    UPDATE public.transactions
    SET payment_status = 'paid'
    WHERE id = p_transaction_id;

    RETURN TRUE;
END;
$$;

-- 4. Update Online Payment Status
--    Admin updates online payment status after verification
--    Online payment must be verified before marking as paid

CREATE OR REPLACE FUNCTION public.update_online_payment_status(
    p_transaction_id UUID,
    p_payment_status public.payment_status
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_payment_method public.payment_method;
    v_current_status public.payment_status;
    v_order_status public.order_status;
BEGIN
    -- Check login
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'User must be logged in.';
    END IF;

    -- Check admin permission
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Only administrators can update online payment status.';
    END IF;
    
    -- Validate transaction ID
    IF p_transaction_id IS NULL THEN
        RAISE EXCEPTION 'Transaction ID is required.';
    END IF;

    -- Check payment status
    IF p_payment_status IS NULL THEN
        RAISE EXCEPTION 'Payment status is required.';
    END IF;

    -- Retrive transaction and lock it
    SELECT
        t.payment_method,
        t.payment_status,
        t.order_status
    INTO
        v_payment_method,
        v_current_status,
        v_order_status
    FROM public.transactions t
    WHERE t.id = p_transaction_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Transaction not found.';
    END IF;

    IF v_order_status = 'cancelled'
        AND NOT(
            v_current_status = 'paid'
            AND p_payment_status = 'refunded'
        )
    THEN
        RAISE EXCEPTION 'Cancelled orders can only be updated for refunds.';
    END IF;

    -- Only online paments can use this function
    IF v_payment_method IS DISTINCT FROM 'online' THEN
        RAISE EXCEPTION 'This transaction does not use online payment.';
    END IF;

    -- Validate allowed status transitions
    IF NOT(
        (
            v_current_status = 'pending'
            AND p_payment_status IN ('paid', 'failed')
        )
        OR
        (
            v_current_status = 'paid'
            AND p_payment_status = 'refunded'
        )
    )THEN
        RAISE EXCEPTION 'Invalid payment status transition.';
    END IF;

    --Update payment status
    UPDATE public.transactions
    SET payment_status = p_payment_status
    WHERE id = p_transaction_id;

    RETURN TRUE;
END;
$$;

-- 5. Get Payment History
-- Retrieve payment history of the logged-in customer

CREATE OR REPLACE FUNCTION public.get_payment_history()
RETURNS TABLE(
    transaction_id UUID,
    total_amount NUMERIC,
    payment_method public.payment_method,
    payment_status public.payment_status,
    transaction_datetime TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT
        t.id,
        t.total_amount,
        t.payment_method,
        t.payment_status,
        t.transaction_datetime
    FROM public.transactions t
    WHERE t.user_id = auth.uid()
    ORDER BY t.transaction_datetime DESC;
$$;

-- 6. Function Permissions

-- Remove default public execution permissions
REVOKE ALL ON FUNCTION
    public.record_payment(UUID, public.payment_method)
FROM PUBLIC;

REVOKE ALL ON FUNCTION
    public.get_payment_details(UUID)
FROM PUBLIC;

REVOKE ALL ON FUNCTION
    public.confirm_cash_payment(UUID)
FROM PUBLIC;

REVOKE ALL ON FUNCTION
    public.update_online_payment_status(UUID, public.payment_status)
FROM PUBLIC;

REVOKE ALL ON FUNCTION
    public.get_payment_history()
FROM PUBLIC;

-- Allow authenticated users to execute functions
GRANT EXECUTE ON FUNCTION
    public.record_payment(UUID, public.payment_method)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.get_payment_details(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.confirm_cash_payment(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.update_online_payment_status(UUID, public.payment_status)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.get_payment_history()
TO authenticated;

-- Required SELECT permissions for invoker functions
GRANT SELECT(
    id,
    user_id,
    total_amount,
    payment_method,
    payment_status,
    transaction_datetime
)
ON public.transactions
TO authenticated;

COMMIT;