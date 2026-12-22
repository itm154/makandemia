import { useState, useEffect } from "preact/hooks";
import { fetchVendorTransactions, updateOrderStatus } from "../../lib/orders";
import { fetchVendorByUserId } from "../../lib/vendors";
import { useToast } from "../../context/ToastContext";
import { RequireAuth } from "../../components/RequireAuth";
import { OrderCard } from "../../components/OrderCard";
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
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [error, setError] = useState("");
  const { showToast } = useToast();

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

  const handleUpdateStatus = async (orderId, nextStatus) => {
    setBusyOrderId(orderId);
    try {
      const updatedStatus = await updateOrderStatus(orderId, nextStatus);
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.id === orderId ? { ...tx, order_status: updatedStatus } : tx,
        ),
      );
      showToast(`Order marked as ${updatedStatus.replaceAll("_", " ")}.`);
    } catch (err) {
      showToast(err.message || "Failed to update order status.", {
        variant: "error",
        duration: 4000,
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  const ongoingOrders = transactions.filter(
    (tx) => tx.order_status !== "completed" && tx.order_status !== "cancelled",
  );

  return (
    <div class="mx-auto flex max-w-lg flex-col gap-4">
      <div class="flex flex-col gap-4 print:hidden">
        <h1 class="text-4xl">Ongoing Orders</h1>

        {ongoingOrders.length === 0 && (
          <p class="text-tx-2">No ongoing orders.</p>
        )}

        {ongoingOrders.map((order) => (
          <OrderCard
            key={order.id}
            title={order.profiles?.username || "Customer"}
            order={order}
            busy={busyOrderId === order.id}
            onUpdateStatus={handleUpdateStatus}
          />
        ))}
      </div>

      <div class="receipts-page flex flex-col gap-4">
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
    </div>
  );
}
