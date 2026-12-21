import { supabase } from "./supabase";
import { formatMoney } from "./format";

const VENDOR_BUCKET =
  import.meta.env.VITE_SUPABASE_VENDOR_BUCKET || "vendor_images";
const FOOD_BUCKET = import.meta.env.VITE_SUPABASE_FOOD_BUCKET || "food_images";

function formatPriceRange(minPrice, maxPrice) {
  if (minPrice == null || maxPrice == null) {
    return { minPrice: null, maxPrice: null, priceRange: "No items yet" };
  }

  const min = Number(minPrice);
  const max = Number(maxPrice);
  const priceRange =
    min === max
      ? formatMoney(min)
      : `${formatMoney(min)} - ${formatMoney(max)}`;

  return { minPrice: min, maxPrice: max, priceRange };
}

export function getPriceRange(foodItems = []) {
  const prices = foodItems
    .filter((item) => item.is_available)
    .map((item) => Number(item.price));

  if (prices.length === 0) {
    return formatPriceRange(null, null);
  }

  return formatPriceRange(Math.min(...prices), Math.max(...prices));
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
  const { data, error } = await supabase.rpc("get_vendors");
  if (error) throw error;

  return (data ?? []).map((v) => ({
    id: v.id,
    name: v.name,
    image: v.images,
    category: v.category,
    address: v.address,
    ...formatPriceRange(v.min_price, v.max_price),
  }));
}

export async function fetchVendorById(id) {
  const [vendorRes, itemsRes] = await Promise.all([
    supabase.rpc("get_vendor_by_id", { p_vendor_id: id }).single(),
    supabase.rpc("get_food_items", {
      p_vendor_id: id,
      p_include_unavailable: true,
    }),
  ]);

  if (vendorRes.error) throw vendorRes.error;
  if (itemsRes.error) throw itemsRes.error;

  return {
    ...vendorRes.data,
    food_items: (itemsRes.data ?? []).map((item) => ({
      id: item.item_id,
      name: item.food_name,
      image: item.image,
      category: item.category,
      description: item.description,
      price: item.price,
      is_available: item.is_available,
    })),
  };
}

export async function fetchVendorByUserId(user_id) {
  const { data, error } = await supabase
    .rpc("get_vendor_by_user_id", { p_user_id: user_id })
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createVendor({ name, category, address, imageUrl }) {
  const { data, error } = await supabase
    .rpc("create_vendor", {
      p_name: name.trim(),
      p_address: address?.trim() || "",
      p_category: category?.trim() || null,
      p_images: imageUrl || null,
    })
    .single();

  if (error) throw error;
  return data;
}

export async function updateVendor(id, updates) {
  const { data, error } = await supabase
    .rpc("update_vendor", {
      p_vendor_id: id,
      p_name: updates.name ?? null,
      p_address: updates.address ?? null,
      p_category: updates.category ?? null,
      p_images: updates.images ?? null,
    })
    .single();

  if (error) throw error;
  return data;
}

export async function deleteVendor(id) {
  const { error } = await supabase.rpc("delete_vendor", { p_vendor_id: id });
  if (error) throw error;
}

export async function uploadVendorImage(userId, file) {
  return uploadImageToBucket(VENDOR_BUCKET, userId, file);
}

export async function uploadFoodImage(userId, file) {
  return uploadImageToBucket(FOOD_BUCKET, userId, file);
}

async function uploadImageToBucket(bucket, userId, file) {
  const optimized = await optimizeImage(file);
  const ext =
    optimized.type === "image/webp" ? "webp" : file.name.split(".").pop();
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, optimized, { contentType: optimized.type || file.type });

  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function createFoodItem({
  name,
  category,
  description,
  price,
  isAvailable = true,
  imageUrl,
}) {
  const trimmedName = name.trim();
  const trimmedCategory = category?.trim() || null;
  const trimmedDescription = description?.trim() || null;
  const numericPrice = Number(price);

  const { data: itemId, error } = await supabase.rpc("add_food_item", {
    p_name: trimmedName,
    p_price: numericPrice,
    p_image: imageUrl,
    p_category: trimmedCategory,
    p_description: trimmedDescription,
  });

  if (error) throw error;

  if (!isAvailable) {
    const { error: availError } = await supabase.rpc("update_food_item", {
      p_item_id: itemId,
      p_name: trimmedName,
      p_price: numericPrice,
      p_is_available: false,
    });
    if (availError) throw availError;
  }

  return {
    id: itemId,
    name: trimmedName,
    image: imageUrl,
    category: trimmedCategory,
    description: trimmedDescription,
    price: numericPrice,
    is_available: isAvailable,
  };
}

export async function updateFoodItem(id, updates) {
  const { error } = await supabase.rpc("update_food_item", {
    p_item_id: id,
    p_name: updates.name,
    p_price: Number(updates.price),
    p_category: updates.category ?? null,
    p_description: updates.description ?? null,
    p_image: updates.image ?? null,
    p_is_available: updates.is_available ?? null,
  });

  if (error) throw error;
  return { id, ...updates };
}

export async function deleteFoodItem(id) {
  const { error } = await supabase.rpc("delete_food_item", { p_item_id: id });
  if (error) throw error;
}
