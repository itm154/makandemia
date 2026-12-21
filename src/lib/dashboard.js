import { supabase } from "./supabase";

export async function fetchTransactions(startTime = null, endTime = null) {
  const { data, error } = await supabase.rpc("admin_get_transactions", {
    p_start_time: startTime,
    p_end_time: endTime,
  });
  if (error) throw error;
  return data;
}

export async function updateTransaction({
  transactionId,
  orderStatus = null,
  paymentStatus = null,
  paymentMethod = null,
}) {
  const { data, error } = await supabase.rpc("admin_update_transaction", {
    p_transaction_id: transactionId,
    p_order_status: orderStatus,
    p_payment_status: paymentStatus,
    p_payment_method: paymentMethod,
  });
  if (error) throw error;
  return data;
}
