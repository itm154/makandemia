-- 1. Helper functions
CREATE
OR REPLACE FUNCTION public.current_user_role () RETURNS user_role language SQL stable SECURITY DEFINER
SET
    search_path = public AS
$$
SELECT
    role
FROM
    public.profiles
WHERE
    id = auth.uid();

$$
;

CREATE
OR REPLACE FUNCTION public.is_admin () RETURNS boolean language SQL stable SECURITY DEFINER
SET
    search_path = public AS
$$
SELECT
    coalesce(
        public.current_user_role() = 'administrator',
        false
    );

$$
;

CREATE
OR REPLACE FUNCTION public.owns_vendor (vid uuid) RETURNS boolean language SQL stable SECURITY DEFINER
SET
    search_path = public AS
$$
SELECT
    EXISTS (
        SELECT
            1
        FROM
            public.vendors v
        WHERE
            v.id = vid
            AND v.user_id = auth.uid()
    );

$$
;

CREATE
OR REPLACE FUNCTION public.owns_cart (cid uuid) RETURNS boolean language SQL stable SECURITY DEFINER
SET
    search_path = public AS
$$
SELECT
    EXISTS (
        SELECT
            1
        FROM
            public.carts c
        WHERE
            c.id = cid
            AND c.user_id = auth.uid()
    );

$$
;

CREATE
OR REPLACE FUNCTION public.current_rider_id () RETURNS uuid language SQL stable SECURITY DEFINER
SET
    search_path = public AS
$$
SELECT
    id
FROM
    public.riders
WHERE
    user_id = auth.uid()
LIMIT
    1;

$$
;

-- 2. Enable RLS on all tables
ALTER TABLE
    public.profiles enable ROW LEVEL SECURITY;

ALTER TABLE
    public.vendors enable ROW LEVEL SECURITY;

ALTER TABLE
    public.riders enable ROW LEVEL SECURITY;

ALTER TABLE
    public.vendor_timeslots enable ROW LEVEL SECURITY;

ALTER TABLE
    public.food_items enable ROW LEVEL SECURITY;

ALTER TABLE
    public.carts enable ROW LEVEL SECURITY;

ALTER TABLE
    public.cart_items enable ROW LEVEL SECURITY;

ALTER TABLE
    public.transactions enable ROW LEVEL SECURITY;

ALTER TABLE
    public.transaction_items enable ROW LEVEL SECURITY;

-- 3. profiles (prototype: users can change non-admin roles on their own row)
DROP policy IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;

DROP policy IF EXISTS "Users can update their own profile" ON public.profiles;

DROP policy IF EXISTS "profiles_select_public" ON public.profiles;

CREATE policy "profiles_select_public" ON public.profiles FOR
SELECT
    USING (TRUE);

DROP policy IF EXISTS "profiles_insert_own" ON public.profiles;

CREATE policy "profiles_insert_own" ON public.profiles FOR
INSERT
    TO authenticated WITH CHECK (
        auth.uid () = id
        AND role <> 'administrator'
    );

DROP policy IF EXISTS "profiles_update_own_or_admin" ON public.profiles;

DROP policy IF EXISTS "profiles_update_own" ON public.profiles;

CREATE policy "profiles_update_own" ON public.profiles FOR
UPDATE
    TO authenticated USING (auth.uid () = id) WITH CHECK (
        auth.uid () = id
        AND role <> 'administrator'
    );

DROP policy IF EXISTS "profiles_delete_admin" ON public.profiles;

CREATE policy "profiles_delete_admin" ON public.profiles FOR DELETE TO authenticated USING (public.is_admin ());

-- 4. vendors
DROP policy IF EXISTS "Public vendors are viewable by everyone" ON public.vendors;

DROP policy IF EXISTS "vendors_select_public" ON public.vendors;

CREATE policy "vendors_select_public" ON public.vendors FOR
SELECT
    USING (TRUE);

DROP policy IF EXISTS "vendors_insert_vendor_or_admin" ON public.vendors;

DROP policy IF EXISTS "vendors_insert_vendor" ON public.vendors;

CREATE policy "vendors_insert_vendor" ON public.vendors FOR
INSERT
    TO authenticated WITH CHECK (
        auth.uid () = user_id
        AND public.current_user_role () = 'vendor'
    );

DROP policy IF EXISTS "vendors_update_own_or_admin" ON public.vendors;

DROP policy IF EXISTS "vendors_update_own" ON public.vendors;

CREATE policy "vendors_update_own" ON public.vendors FOR
UPDATE
    TO authenticated USING (
        auth.uid () = user_id
        AND public.current_user_role () = 'vendor'
    ) WITH CHECK (
        auth.uid () = user_id
        AND public.current_user_role () = 'vendor'
    );

DROP policy IF EXISTS "vendors_delete_own_or_admin" ON public.vendors;

CREATE policy "vendors_delete_own_or_admin" ON public.vendors FOR DELETE TO authenticated USING (
    (
        auth.uid () = user_id
        AND public.current_user_role () = 'vendor'
    )
    OR public.is_admin ()
);

-- 5. food_items
DROP policy IF EXISTS "Public food_items are viewable by everyone" ON public.food_items;

DROP policy IF EXISTS "food_items_select_public" ON public.food_items;

CREATE policy "food_items_select_public" ON public.food_items FOR
SELECT
    USING (TRUE);

DROP policy IF EXISTS "food_items_write_vendor_or_admin" ON public.food_items;

DROP policy IF EXISTS "food_items_insert_vendor" ON public.food_items;

DROP policy IF EXISTS "food_items_update_vendor" ON public.food_items;

DROP policy IF EXISTS "food_items_delete_vendor_or_admin" ON public.food_items;

CREATE policy "food_items_insert_vendor" ON public.food_items FOR
INSERT
    TO authenticated WITH CHECK (
        price >= 0
        AND price <= 99999999.99
        AND length (trim(name)) > 0
        AND public.owns_vendor (vendor_id)
        AND public.current_user_role () = 'vendor'
    );

CREATE policy "food_items_update_vendor" ON public.food_items FOR
UPDATE
    TO authenticated USING (
        public.owns_vendor (vendor_id)
        AND public.current_user_role () = 'vendor'
    ) WITH CHECK (
        price >= 0
        AND price <= 99999999.99
        AND length (trim(name)) > 0
        AND public.owns_vendor (vendor_id)
        AND public.current_user_role () = 'vendor'
    );

CREATE policy "food_items_delete_vendor_or_admin" ON public.food_items FOR DELETE TO authenticated USING (
    (
        public.owns_vendor (vendor_id)
        AND public.current_user_role () = 'vendor'
    )
    OR public.is_admin ()
);

-- 6. vendor_timeslots
DROP policy IF EXISTS "vendor_timeslots_select_public" ON public.vendor_timeslots;

CREATE policy "vendor_timeslots_select_public" ON public.vendor_timeslots FOR
SELECT
    USING (TRUE);

DROP policy IF EXISTS "vendor_timeslots_write_vendor_or_admin" ON public.vendor_timeslots;

DROP policy IF EXISTS "vendor_timeslots_insert_vendor" ON public.vendor_timeslots;

DROP policy IF EXISTS "vendor_timeslots_update_vendor" ON public.vendor_timeslots;

DROP policy IF EXISTS "vendor_timeslots_delete_vendor_or_admin" ON public.vendor_timeslots;

CREATE policy "vendor_timeslots_insert_vendor" ON public.vendor_timeslots FOR
INSERT
    TO authenticated WITH CHECK (
        public.owns_vendor (vendor_id)
        AND public.current_user_role () = 'vendor'
    );

CREATE policy "vendor_timeslots_update_vendor" ON public.vendor_timeslots FOR
UPDATE
    TO authenticated USING (
        public.owns_vendor (vendor_id)
        AND public.current_user_role () = 'vendor'
    ) WITH CHECK (
        public.owns_vendor (vendor_id)
        AND public.current_user_role () = 'vendor'
    );

CREATE policy "vendor_timeslots_delete_vendor_or_admin" ON public.vendor_timeslots FOR DELETE TO authenticated USING (
    (
        public.owns_vendor (vendor_id)
        AND public.current_user_role () = 'vendor'
    )
    OR public.is_admin ()
);

-- 7. riders
DROP policy IF EXISTS "riders_select_own_or_admin" ON public.riders;

CREATE policy "riders_select_own_or_admin" ON public.riders FOR
SELECT
    TO authenticated USING (
        auth.uid () = user_id
        OR public.is_admin ()
    );

DROP policy IF EXISTS "riders_insert_rider_or_admin" ON public.riders;

DROP policy IF EXISTS "riders_insert_rider" ON public.riders;

CREATE policy "riders_insert_rider" ON public.riders FOR
INSERT
    TO authenticated WITH CHECK (
        auth.uid () = user_id
        AND public.current_user_role () = 'rider'
    );

DROP policy IF EXISTS "riders_update_own_or_admin" ON public.riders;

DROP policy IF EXISTS "riders_update_own" ON public.riders;

CREATE policy "riders_update_own" ON public.riders FOR
UPDATE
    TO authenticated USING (
        auth.uid () = user_id
        AND public.current_user_role () = 'rider'
    ) WITH CHECK (
        auth.uid () = user_id
        AND public.current_user_role () = 'rider'
    );

DROP policy IF EXISTS "riders_delete_admin" ON public.riders;

CREATE policy "riders_delete_admin" ON public.riders FOR DELETE TO authenticated USING (public.is_admin ());

-- 8. carts & cart_items
DROP policy IF EXISTS "carts_all_own_or_admin" ON public.carts;

DROP policy IF EXISTS "carts_select_own_or_admin" ON public.carts;

DROP policy IF EXISTS "carts_insert_own" ON public.carts;

DROP policy IF EXISTS "carts_update_own" ON public.carts;

DROP policy IF EXISTS "carts_delete_own_or_admin" ON public.carts;

CREATE policy "carts_select_own_or_admin" ON public.carts FOR
SELECT
    TO authenticated USING (
        auth.uid () = user_id
        OR public.is_admin ()
    );

CREATE policy "carts_insert_own" ON public.carts FOR
INSERT
    TO authenticated WITH CHECK (auth.uid () = user_id);

CREATE policy "carts_update_own" ON public.carts FOR
UPDATE
    TO authenticated USING (auth.uid () = user_id) WITH CHECK (auth.uid () = user_id);

CREATE policy "carts_delete_own_or_admin" ON public.carts FOR DELETE TO authenticated USING (
    auth.uid () = user_id
    OR public.is_admin ()
);

DROP policy IF EXISTS "cart_items_all_own_or_admin" ON public.cart_items;

DROP policy IF EXISTS "cart_items_select_own_or_admin" ON public.cart_items;

DROP policy IF EXISTS "cart_items_insert_own" ON public.cart_items;

DROP policy IF EXISTS "cart_items_update_own" ON public.cart_items;

DROP policy IF EXISTS "cart_items_delete_own_or_admin" ON public.cart_items;

CREATE policy "cart_items_select_own_or_admin" ON public.cart_items FOR
SELECT
    TO authenticated USING (
        public.owns_cart (cart_id)
        OR public.is_admin ()
    );

CREATE policy "cart_items_insert_own" ON public.cart_items FOR
INSERT
    TO authenticated WITH CHECK (
        quantity > 0
        AND EXISTS (
            SELECT
                1
            FROM
                public.carts c
                JOIN public.food_items f ON f.vendor_id = c.vendor_id
            WHERE
                c.id = cart_items.cart_id
                AND c.user_id = auth.uid ()
                AND f.id = cart_items.item_id
                AND f.is_available = TRUE
        )
    );

CREATE policy "cart_items_update_own" ON public.cart_items FOR
UPDATE
    TO authenticated USING (public.owns_cart (cart_id)) WITH CHECK (
        quantity > 0
        AND EXISTS (
            SELECT
                1
            FROM
                public.carts c
                JOIN public.food_items f ON f.vendor_id = c.vendor_id
            WHERE
                c.id = cart_items.cart_id
                AND c.user_id = auth.uid ()
                AND f.id = cart_items.item_id
                AND f.is_available = TRUE
        )
    );

CREATE policy "cart_items_delete_own_or_admin" ON public.cart_items FOR DELETE TO authenticated USING (
    public.owns_cart (cart_id)
    OR public.is_admin ()
);

-- 9. transactions (order creation, totals, and rider claiming belong in SECURITY DEFINER RPCs)
DROP policy IF EXISTS "transactions_select_scoped" ON public.transactions;

CREATE policy "transactions_select_scoped" ON public.transactions FOR
SELECT
    TO authenticated USING (
        auth.uid () = user_id
        OR public.owns_vendor (vendor_id)
        OR rider_id = public.current_rider_id ()
        OR (
            public.current_user_role () = 'rider'
            AND order_type = 'delivery'
            AND rider_id IS NULL
            AND order_status IN ('confirmed', 'preparing', 'ready_for_pickup')
        )
        OR public.is_admin ()
    );

DROP policy IF EXISTS "transactions_insert_own_or_admin" ON public.transactions;

DROP policy IF EXISTS "transactions_insert_own" ON public.transactions;

CREATE policy "transactions_insert_own" ON public.transactions FOR
INSERT
    TO authenticated WITH CHECK (
        auth.uid () = user_id
        AND payment_status = 'pending'
        AND order_status = 'pending'
    );

DROP policy IF EXISTS "transactions_update_scoped" ON public.transactions;

CREATE policy "transactions_update_scoped" ON public.transactions FOR
UPDATE
    TO authenticated USING (
        public.owns_vendor (vendor_id)
        OR rider_id = public.current_rider_id ()
    ) WITH CHECK (
        public.owns_vendor (vendor_id)
        OR rider_id = public.current_rider_id ()
    );

DROP policy IF EXISTS "transactions_delete_admin" ON public.transactions;

CREATE policy "transactions_delete_admin" ON public.transactions FOR DELETE TO authenticated USING (public.is_admin ());

-- 10. transaction_items
DROP policy IF EXISTS "transaction_items_select_scoped" ON public.transaction_items;

CREATE policy "transaction_items_select_scoped" ON public.transaction_items FOR
SELECT
    TO authenticated USING (
        EXISTS (
            SELECT
                1
            FROM
                public.transactions t
            WHERE
                t.id = transaction_id
        )
        OR public.is_admin ()
    );

DROP policy IF EXISTS "transaction_items_insert_own_or_admin" ON public.transaction_items;

DROP policy IF EXISTS "transaction_items_insert_own" ON public.transaction_items;

CREATE policy "transaction_items_insert_own" ON public.transaction_items FOR
INSERT
    TO authenticated WITH CHECK (
        EXISTS (
            SELECT
                1
            FROM
                public.transactions t
            WHERE
                t.id = transaction_id
                AND t.user_id = auth.uid ()
                AND t.order_status = 'pending'
        )
    );

DROP policy IF EXISTS "transaction_items_update_admin" ON public.transaction_items;

DROP policy IF EXISTS "transaction_items_delete_admin" ON public.transaction_items;

CREATE policy "transaction_items_delete_admin" ON public.transaction_items FOR DELETE TO authenticated USING (public.is_admin ());

-- 11. vendor_images bucket
DROP policy IF EXISTS "vendor_images_insert_own_folder" ON STORAGE.objects;

CREATE policy "vendor_images_insert_own_folder" ON STORAGE.objects FOR
INSERT
    TO authenticated WITH CHECK (
        bucket_id = 'vendor_images'
        AND (STORAGE.foldername (name)) [1] = auth.uid ()::text
        AND public.current_user_role () = 'vendor'
    );

DROP policy IF EXISTS "vendor_images_update_own_folder" ON STORAGE.objects;

CREATE policy "vendor_images_update_own_folder" ON STORAGE.objects FOR
UPDATE
    TO authenticated USING (
        bucket_id = 'vendor_images'
        AND (STORAGE.foldername (name)) [1] = auth.uid ()::text
        AND public.current_user_role () = 'vendor'
    ) WITH CHECK (
        bucket_id = 'vendor_images'
        AND (STORAGE.foldername (name)) [1] = auth.uid ()::text
        AND public.current_user_role () = 'vendor'
    );

DROP policy IF EXISTS "vendor_images_delete_own_folder" ON STORAGE.objects;

CREATE policy "vendor_images_delete_own_folder" ON STORAGE.objects FOR DELETE TO authenticated USING (
    bucket_id = 'vendor_images'
    AND (
        (
            (STORAGE.foldername (name)) [1] = auth.uid ()::text
            AND public.current_user_role () = 'vendor'
        )
        OR public.is_admin ()
    )
);

-- 12. food_images bucket
DROP policy IF EXISTS "food_images_insert_vendor_or_admin" ON STORAGE.objects;

DROP policy IF EXISTS "food_images_insert_vendor" ON STORAGE.objects;

CREATE policy "food_images_insert_vendor" ON STORAGE.objects FOR
INSERT
    TO authenticated WITH CHECK (
        bucket_id = 'food_images'
        AND (STORAGE.foldername (name)) [1] = auth.uid ()::text
        AND public.current_user_role () = 'vendor'
    );

DROP policy IF EXISTS "food_images_update_vendor_or_admin" ON STORAGE.objects;

DROP policy IF EXISTS "food_images_update_vendor" ON STORAGE.objects;

CREATE policy "food_images_update_vendor" ON STORAGE.objects FOR
UPDATE
    TO authenticated USING (
        bucket_id = 'food_images'
        AND (STORAGE.foldername (name)) [1] = auth.uid ()::text
        AND public.current_user_role () = 'vendor'
    ) WITH CHECK (
        bucket_id = 'food_images'
        AND (STORAGE.foldername (name)) [1] = auth.uid ()::text
        AND public.current_user_role () = 'vendor'
    );

DROP policy IF EXISTS "food_images_delete_vendor_or_admin" ON STORAGE.objects;

CREATE policy "food_images_delete_vendor_or_admin" ON STORAGE.objects FOR DELETE TO authenticated USING (
    bucket_id = 'food_images'
    AND (
        (
            (STORAGE.foldername (name)) [1] = auth.uid ()::text
            AND public.current_user_role () = 'vendor'
        )
        OR public.is_admin ()
    )
);
