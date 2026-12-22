import { useEffect, useState } from "preact/hooks";

import { OrderCard } from "../../components/OrderCard";
import { ReceiptCard } from "../../components/ReceiptCard";
import { RequireAuth } from "../../components/RequireAuth";
import { fetchUserOrders, fetchUserReceipts } from "../../lib/orders";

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
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchUserReceipts(userId), fetchUserOrders(userId)])
      .then(([receiptData, orderData]) => {
        if (cancelled) return;
        setReceipts(receiptData);
        setOrders(orderData);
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

  if (loading) return <p>Loading Information...</p>;
  if (error) return <p class="text-re">{error}</p>;

  return (
    <div class="mx-auto flex max-w-lg flex-col gap-4">
      <div class="flex flex-col gap-4 print:hidden">
        <h1 class="text-4xl">My Orders</h1>

        {orders.length === 0 && <p class="text-tx-2">No orders yet.</p>}

        {orders.map((order) => (
          <OrderCard
            key={order.id}
            title={order.vendors?.name || "Deleted restaurant"}
            order={order}
          />
        ))}
      </div>
      <div class="receipts-page flex flex-col gap-4">
        <h1 class="text-4xl">Past Orders (Receipts)</h1>

        {receipts.length === 0 && <p class="text-tx-2">No receipts yet.</p>}

        {receipts.map((receipt) => (
          <ReceiptCard
            key={receipt.id}
            title={receipt.vendors?.name || "Deleted restaurant"}
            receipt={receipt}
          />
        ))}
      </div>
    </div>
  );
}
