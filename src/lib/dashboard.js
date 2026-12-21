import { supabase } from "./supabase";

export async function fetchTransactions(startTime = null, endTime = null) {
  const { data, error } = await supabase.rpc("admin_get_transactions", {
    p_start_time: startTime,
    p_end_time: endTime,
  });
  if (error) throw error;
  return data;
}

export async function fetchTransactionStats(
  startTime = null,
  endTime = null,
  granularity = "day",
) {
  const { data, error } = await supabase.rpc("admin_get_transaction_stats", {
    p_start_time: startTime,
    p_end_time: endTime,
    p_granularity: granularity,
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

export async function deleteTransaction(transactionId) {
  const { data, error } = await supabase.rpc("admin_delete_transaction", {
    p_transaction_id: transactionId,
  });
  if (error) throw error;
  return data;
}

export async function fetchUsers() {
  const { data, error } = await supabase.rpc("admin_get_users");
  if (error) throw error;
  return data;
}

export async function updateUser({
  userId,
  username = null,
  user_role = null,
  address = null,
}) {
  const { data, error } = await supabase.rpc("admin_update_user", {
    p_user_id: userId,
    p_role: user_role,
    p_username: username,
    p_address: address,
  });
  if (error) throw error;
  return data;
}

export async function deleteUser(userId) {
  const { data, error } = await supabase.rpc("admin_delete_user", {
    p_user_id: userId,
  });
  if (error) throw error;
  return data;
}
