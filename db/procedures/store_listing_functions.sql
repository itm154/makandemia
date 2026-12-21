BEGIN;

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

CREATE OR REPLACE FUNCTION public.remove_food_item (p_item_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY INVOKER
SET
  search_path = '' AS $$
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please log in first';

END IF;

UPDATE
    public.food_items f
SET
    is_available = false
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
    );

IF NOT FOUND THEN RAISE EXCEPTION 'Food item not found or access denied';

END IF;

RETURN TRUE;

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

GRANT INSERT ON public.food_items TO authenticated;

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

REVOKE
EXECUTE ON FUNCTION public.add_food_item (TEXT, NUMERIC, TEXT, TEXT, TEXT),
public.get_food_items (UUID, BOOLEAN),
public.update_food_item (UUID, TEXT, NUMERIC, TEXT, TEXT, TEXT, BOOLEAN),
public.remove_food_item (UUID),
public.delete_food_item (UUID)
FROM
  PUBLIC,
  anon,
  authenticated;

GRANT
EXECUTE ON FUNCTION public.add_food_item (TEXT, NUMERIC, TEXT, TEXT, TEXT),
public.update_food_item (UUID, TEXT, NUMERIC, TEXT, TEXT, TEXT, BOOLEAN),
public.remove_food_item (UUID),
public.delete_food_item (UUID) TO authenticated;

GRANT
EXECUTE ON FUNCTION public.get_food_items (UUID, BOOLEAN) TO anon,
authenticated;

COMMIT;
