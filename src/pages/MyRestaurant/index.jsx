import { useState, useEffect } from "preact/hooks";
import { fetchVendorTransactions } from "../../lib/orders";
import { fetchVendorByUserId } from "../../lib/vendors";
import { RequireAuth } from "../../components/RequireAuth";
import { ReceiptCard } from "../../components/ReceiptCard";

export function MyRestaurant() {
  return (
    <RequireAuth role="vendor" loadingFallback={<p>Loading...</p>}>
      {({ user }) => <Page key={user.id} userId={user.id} />}
    </RequireAuth>
  );
}

function Page({ userId }) {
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

        const data = await fetchVendorTransactions(vendorData.id);
        if (!cancelled) setTransactions(data);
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
