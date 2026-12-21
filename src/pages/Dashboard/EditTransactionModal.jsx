import { useEffect, useState } from "preact/hooks";
import { Save, X } from "lucide-preact";
import { Button } from "../../components/Buttons";
import { Modal } from "../../components/Modal";
import { updateTransaction } from "../../lib/dashboard";
import { useFormChanges } from "../../hooks/useFormChanges";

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
  const { values, hasChanges, setField, reset } = useFormChanges({
    orderStatus: "",
    paymentStatus: "",
    paymentMethod: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!transaction) return;
    reset({
      orderStatus: transaction.order_status ?? "pending",
      paymentStatus: transaction.payment_status ?? "pending",
      paymentMethod: transaction.payment_method ?? "",
    });
    setError("");
  }, [transaction, reset]);

  if (!transaction) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!hasChanges) return;
    setError("");
    setLoading(true);
    try {
      await updateTransaction({
        transactionId: transaction.transaction_id,
        orderStatus: values.orderStatus,
        paymentStatus: values.paymentStatus,
        paymentMethod: values.paymentMethod || null,
      });
      onSaved({
        ...transaction,
        order_status: values.orderStatus,
        payment_status: values.paymentStatus,
        payment_method: values.paymentMethod || transaction.payment_method,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={Boolean(transaction)}
      title="Edit Transaction"
      onClose={onClose}
      disableClose={loading}
    >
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
            value={values.orderStatus}
            onChange={(e) => setField("orderStatus", e.currentTarget.value)}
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
            value={values.paymentStatus}
            onChange={(e) => setField("paymentStatus", e.currentTarget.value)}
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
            value={values.paymentMethod}
            onChange={(e) => setField("paymentMethod", e.currentTarget.value)}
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
          <Button
            variant="primary"
            type="submit"
            disabled={loading || !hasChanges}
          >
            <Save />
            {loading ? "Saving..." : "Save"}
          </Button>
          <Button
            variant="secondary"
            type="button"
            disabled={loading}
            onClick={onClose}
          >
            <X />
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
