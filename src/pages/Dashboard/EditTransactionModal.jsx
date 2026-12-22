import { useEffect, useState } from "preact/hooks";

import { Save, X } from "lucide-preact";

import { Button } from "../../components/Buttons";
import { Modal } from "../../components/Modal";
import { SelectField } from "../../components/SelectField";
import { useFormChanges } from "../../hooks/useFormChanges";
import { updateTransaction } from "../../lib/dashboard";
import { formatMoney } from "../../lib/format";

const ORDER_STATUS_OPTIONS = [
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "completed",
  "cancelled",
].map((s) => ({ value: s, label: s.replaceAll("_", " ") }));

const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];

const PAYMENT_METHODS = [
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
        {transaction.customer_username} · {transaction.vendor_name} ·{" "}
        {formatMoney(transaction.total_amount)}
      </p>

      <form onSubmit={handleSubmit} class="flex flex-col gap-4">
        <SelectField
          id="tx-order-status"
          label="Order Status"
          value={values.orderStatus}
          options={ORDER_STATUS_OPTIONS}
          onChange={(e) => setField("orderStatus", e.currentTarget.value)}
        />

        <SelectField
          id="tx-payment-status"
          label="Payment Status"
          value={values.paymentStatus}
          options={PAYMENT_STATUSES}
          onChange={(e) => setField("paymentStatus", e.currentTarget.value)}
        />

        <SelectField
          id="tx-payment-method"
          label="Payment Method"
          value={values.paymentMethod}
          options={PAYMENT_METHODS}
          onChange={(e) => setField("paymentMethod", e.currentTarget.value)}
        />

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
