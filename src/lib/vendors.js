import { supabase } from "./supabase";

const VENDOR_BUCKET =
  import.meta.env.VITE_SUPABASE_VENDOR_BUCKET || "vendor_images";

const VENDOR_DETAIL_SELECT = `
  id,
  user_id,
  name,
  address,
  category,
  images,
  food_items (
    id,
    name,
    image,
    category,
    description,
    price,
    is_available
  )
`;

export function getPriceRange(foodItems = []) {
  const prices = foodItems
    .filter((item) => item.is_available)
    .map((item) => Number(item.price));

  if (prices.length === 0) {
    return { minPrice: null, maxPrice: null, priceRange: "No items yet" };
  }

  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange =
    minPrice === maxPrice
      ? `RM${minPrice.toFixed(2)}`
      : `RM${minPrice.toFixed(2)} - RM${maxPrice.toFixed(2)}`;

  return { minPrice, maxPrice, priceRange };
}

async function optimizeImage(file, { maxSize = 1024, quality = 0.8 } = {}) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );
    return blob ?? file;
  } finally {
    bitmap.close();
  }
}

export async function fetchVendors() {
  const { data, error } = await supabase.from("vendors").select(`
    id,
    name,
    address,
    category,
    images,
    food_items (
      price,
      is_available
    )
  `);

  if (error) throw error;

  return (data ?? []).map((v) => ({
    id: v.id,
    name: v.name,
    image: v.images,
    category: v.category,
    address: v.address,
    ...getPriceRange(v.food_items),
  }));
}

export async function fetchVendorById(id) {
  const { data, error } = await supabase
    .from("vendors")
    .select(VENDOR_DETAIL_SELECT)
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function fetchVendorByUserId(user_id) {
  const { data, error } = await supabase
    .from("vendors")
    .select(VENDOR_DETAIL_SELECT)
    .eq("user_id", user_id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createVendor({
  userId,
  name,
  category,
  address,
  imageUrl,
}) {
  const { data, error } = await supabase
    .from("vendors")
    .insert({
      user_id: userId,
      name: name.trim(),
      category: category?.trim() || null,
      address: address?.trim() || null,
      images: imageUrl || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateVendor(id, updates) {
  const { data, error } = await supabase
    .from("vendors")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteVendor(id) {
  const { error } = await supabase.from("vendors").delete().eq("id", id);
  if (error) throw error;
}

export async function uploadVendorImage(userId, file) {
  const optimized = await optimizeImage(file);
  const ext =
    optimized.type === "image/webp" ? "webp" : file.name.split(".").pop();
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(VENDOR_BUCKET)
    .upload(path, optimized, { contentType: optimized.type || file.type });

  if (error) throw error;

  const { data } = supabase.storage.from(VENDOR_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
