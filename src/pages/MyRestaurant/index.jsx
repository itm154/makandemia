import { useState, useEffect } from "preact/hooks";
import { supabase } from "../../lib/supabase";
import { fetchVendorByUserId } from "../../lib/vendors";
import { useAuth } from "../../context/AuthContext";
import { ReceiptCard } from "../../components/ReceiptCard";
import { NotFound } from "../_404";

export function MyRestaurant() {
  const { user, role, loading } = useAuth();

  if (loading) return <p>Loading...</p>;
  if (!user || role !== "vendor") return <NotFound />;

  return <VendorReceipts key={user.id} userId={user.id} />;
}

function VendorReceipts({ userId }) {
  const [vendor, setVendor] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const vendorData = await fetchVendorByUserId(userId);
        if (cancelled) return;
        setVendor(vendorData);

        if (!vendorData) {
          setTransactions([]);
          return;
        }

        const { data, error: txError } = await supabase
          .from("transactions")
          .select(
            `
            id,
            transaction_datetime,
            subtotal,
            discount_amount,
            total_amount,
            payment_status,
            order_status,
            profiles(username),
            receipts(
              receipt_number,
              issued_at
            ),
            transaction_items(
              id,
              quantity,
              unit_price,
              food_items(name)
            )
          `,
          )
          .eq("vendor_id", vendorData.id)
          .order("transaction_datetime", { ascending: false });

        if (cancelled) return;
        if (txError) {
          setError(txError.message);
        } else {
          setTransactions(data ?? []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) return <p>Loading transactions...</p>;
  if (error) return <p class="text-re">{error}</p>;
  if (!vendor) {
    return (
      <div class="mx-auto flex max-w-lg flex-col gap-2">
        <h1 class="text-4xl">My Restaurant</h1>
        <p class="text-tx-2">You haven't created a restaurant yet.</p>
      </div>
    );
  }

  return (
    <div class="receipts-page mx-auto flex max-w-lg flex-col gap-4">
      <h1 class="text-4xl">Transactions</h1>

      {transactions.length === 0 && (
        <p class="text-tx-2">No transactions yet.</p>
      )}

      {transactions.map((tx) => (
        <ReceiptCard
          key={tx.id}
          title={tx.profiles?.username || "Customer"}
          receipt={tx}
        />
      ))}
    </div>
  );
}
