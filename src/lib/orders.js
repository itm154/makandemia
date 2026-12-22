import { supabase } from "./supabase";

const BASE_TRANSACTION_SELECT = `
  id,
  order_type,
  delivery_address,
  transaction_datetime,
  subtotal,
  discount_amount,
  total_amount,
  payment_method,
  payment_status,
  order_status,
  transaction_items(
    id,
    quantity,
    unit_price,
    food_items(name)
  )
`;

export async function fetchUserReceipts(userId) {
  const { data, error } = await supabase
    .from("transactions")
    .select(
      `
      ${BASE_TRANSACTION_SELECT},
      vendors(name)
    `,
    )
    .eq("user_id", userId)
    .eq("payment_status", "paid")
    .order("transaction_datetime", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function fetchUserOrders(userId) {
  const { data, error } = await supabase
    .from("transactions")
    .select(
      `
      ${BASE_TRANSACTION_SELECT},
      vendors(name)
    `,
    )
    .eq("user_id", userId)
    .neq("order_status", "cancelled")
    .neq("order_status", "completed")
    .order("transaction_datetime", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function fetchVendorTransactions(vendorId) {
  const { data, error } = await supabase
    .from("transactions")
    .select(
      `
      ${BASE_TRANSACTION_SELECT},
      profiles(username)
    `,
    )
    .eq("vendor_id", vendorId)
    .order("transaction_datetime", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function updateOrderStatus(transactionId, newStatus) {
  const { data, error } = await supabase.rpc("update_order_status", {
    p_transaction_id: transactionId,
    p_new_status: newStatus,
  });

  if (error) throw error;
  return data;
}
