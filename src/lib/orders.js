import { supabase } from "./supabase";

const BASE_TRANSACTION_SELECT = `
  id,
  transaction_datetime,
  subtotal,
  discount_amount,
  total_amount,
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
      receipts!inner(
        receipt_number,
        issued_at
      ),
      vendors(name)
    `,
    )
    .eq("user_id", userId)
    .eq("payment_status", "paid")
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
      receipts(
        receipt_number,
        issued_at
      ),
      profiles(username)
    `,
    )
    .eq("vendor_id", vendorId)
    .order("transaction_datetime", { ascending: false });

  if (error) throw error;
  return data ?? [];
}
