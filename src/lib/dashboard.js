import { supabase } from "./supabase";

export async function fetchTransactions(startTime = null, endTime = null) {
  const { data, error } = await supabase.rpc("admin_get_transactions", {
    p_start_time: startTime,
    p_end_time: endTime,
  });
  if (error) throw error;
  return data;
}
