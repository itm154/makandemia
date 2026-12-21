import { useState, useEffect } from "preact/hooks";
import { fetchUserReceipts } from "../../lib/orders";
import { RequireAuth } from "../../components/RequireAuth";
import { ReceiptCard } from "../../components/ReceiptCard";

export function Orders() {
  return (
    <RequireAuth
      fallback={<p>Please log in first.</p>}
      loadingFallback={<p>Loading...</p>}
    >
      {({ user }) => <Page key={user.id} userId={user.id} />}
    </RequireAuth>
  );
}

function Page({ userId }) {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetchUserReceipts(userId)
      .then((data) => {
        if (!cancelled) setReceipts(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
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
