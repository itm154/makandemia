import { useEffect, useState } from "preact/hooks";
import { Save, X } from "lucide-preact";
import { Button } from "../../components/Buttons";
import { updateTransaction } from "../../lib/dashboard";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "completed",
  "cancelled",
];

const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];

const PAYMENT_METHODS = [
  { value: "", label: "Unset" },
  { value: "cod", label: "COD" },
  { value: "online_banking", label: "Online Banking" },
];

export function EditTransactionModal({ transaction, onClose, onSaved }) {
  const [orderStatus, setOrderStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!transaction) return;
    setOrderStatus(transaction.order_status ?? "pending");
    setPaymentStatus(transaction.payment_status ?? "pending");
    setPaymentMethod(transaction.payment_method ?? "");
    setError("");
  }, [transaction]);

  useEffect(() => {
    if (!transaction) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [transaction, onClose]);

  if (!transaction) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await updateTransaction({
        transactionId: transaction.transaction_id,
        orderStatus,
        paymentStatus,
        paymentMethod: paymentMethod || null,
      });
      onSaved({
        ...transaction,
        order_status: orderStatus,
        payment_status: paymentStatus,
        payment_method: paymentMethod || transaction.payment_method,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        class="bg-bg-2 flex w-full max-w-md flex-col gap-4 rounded-4xl p-6"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-2xl font-semibold">Edit Transaction</h2>
          <Button onClick={onClose} variant="secondary">
            <X />
          </Button>
        </div>

        <p class="text-tx-2 text-sm">
          {transaction.customer_username} · {transaction.vendor_name} · RM{" "}
          {Number(transaction.total_amount).toFixed(2)}
        </p>

        <form onSubmit={handleSubmit} class="flex flex-col gap-4">
          <div class="flex flex-col gap-0.5">
            <label class="px-1" for="tx-order-status">
              Order Status
            </label>
            <select
              id="tx-order-status"
              class="text-input"
              value={orderStatus}
              onChange={(e) => setOrderStatus(e.currentTarget.value)}
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div class="flex flex-col gap-0.5">
            <label class="px-1" for="tx-payment-status">
              Payment Status
            </label>
            <select
              id="tx-payment-status"
              class="text-input"
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.currentTarget.value)}
            >
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div class="flex flex-col gap-0.5">
            <label class="px-1" for="tx-payment-method">
              Payment Method
            </label>
            <select
              id="tx-payment-method"
              class="text-input"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.currentTarget.value)}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {error && <div class="text-re text-sm">{error}</div>}

          <div class="flex flex-row gap-2 pt-1">
            <Button variant="primary" type="submit" disabled={loading}>
              <Save />
              {loading ? "Saving..." : "Save"}
            </Button>
            <Button variant="secondary" type="button" onClick={onClose}>
              <X />
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
