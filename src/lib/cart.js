import { supabase } from "./supabase";

export async function fetchCart() {
  const { data, error } = await supabase.rpc("get_cart");
  if (error) throw error;
  return data ?? [];
}

export async function addToCart(itemId, quantity = 1) {
  const { data, error } = await supabase.rpc("add_to_cart", {
    p_item_id: itemId,
    p_quantity: quantity,
  });
  if (error) throw error;
  return data;
}

export async function updateCartQuantity(cartItemId, quantity) {
  const { data, error } = await supabase.rpc("update_cart_quantity", {
    p_cart_item_id: cartItemId,
    p_quantity: quantity,
  });
  if (error) throw error;
  return data;
}

export async function removeFromCart(cartItemId) {
  const { data, error } = await supabase.rpc("remove_from_cart", {
    p_cart_item_id: cartItemId,
  });
  if (error) throw error;
  return data;
}
