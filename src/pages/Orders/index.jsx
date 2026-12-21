import { useState, useEffect } from "preact/hooks";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { ReceiptCard } from "../../components/ReceiptCard";

export function Orders() {
  const { user, loading } = useAuth();

  if (loading) return <p>Loading...</p>;
  if (!user) return <p>Please log in first.</p>;

  return <ReceiptList key={user.id} userId={user.id} />;
}

function ReceiptList({ userId }) {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    //fetches the receipts from the database based on the ID
    async function fetchReceipts() {
      const { data, error } = await supabase
        .from("transactions")
        .select(
          `
          id,
          transaction_datetime,
          subtotal,
          discount_amount,
          total_amount,
          receipts!inner(
            receipt_number,
            issued_at
          ),
          vendors(name),
          transaction_items(
            id,
            quantity,
            unit_price,
            food_items(name)
          )
        `,
        )
        .eq("user_id", userId)
        .eq("payment_status", "paid")
        .order("transaction_datetime", {
          ascending: false,
        });

      if (error) {
        setError(error.message);
      } else {
        setReceipts(data ?? []);
      }

      setLoading(false);
    }

    fetchReceipts();
  }, [userId]);

  if (loading) return <p>Loading receipts...</p>;
  if (error) return <p class="text-re">{error}</p>;

  return (
    <div class="receipts-page mx-auto flex max-w-lg flex-col gap-4">
      <h1 class="text-4xl">Receipts</h1>

      {receipts.length === 0 && <p class="text-tx-2">No receipts yet.</p>}

      {receipts.map((receipt) => (
        <ReceiptCard
          key={receipt.id}
          title={receipt.vendors?.name || "Deleted restaurant"}
          receipt={receipt}
        />
      ))}
    </div>
  );
}
