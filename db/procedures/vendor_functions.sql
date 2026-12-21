BEGIN;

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

REVOKE ALL ON FUNCTION public.get_vendors (),
public.get_vendor_by_id (UUID),
public.get_vendor_by_user_id (UUID),
public.create_vendor (TEXT, TEXT, TEXT, TEXT),
public.update_vendor (UUID, TEXT, TEXT, TEXT, TEXT),
public.delete_vendor (UUID)
FROM
  PUBLIC,
  anon,
  authenticated;

GRANT
EXECUTE ON FUNCTION public.get_vendors (),
public.get_vendor_by_id (UUID) TO anon,
authenticated;

GRANT
EXECUTE ON FUNCTION public.get_vendor_by_user_id (UUID),
public.create_vendor (TEXT, TEXT, TEXT, TEXT),
public.update_vendor (UUID, TEXT, TEXT, TEXT, TEXT),
public.delete_vendor (UUID) TO authenticated;

COMMIT;
