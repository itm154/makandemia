import { formatDateTime, formatMoney } from "../lib/format";

import { Button } from "./Buttons";

const NEXT_VENDOR_STATUS = {
  pending: { status: "confirmed", label: "Confirm Order" },
  confirmed: { status: "preparing", label: "Start Preparing" },
  preparing: { status: "ready_for_pickup", label: "Ready for Pickup" },
  ready_for_pickup: { status: "completed", label: "Complete Order" },
};

export function OrderCard({ title, order, onUpdateStatus, busy = false }) {
  const status = order.order_status;
  const isPaid = order.payment_status === "paid";

  const nextAction = NEXT_VENDOR_STATUS[status];
  const canAdvance =
    Boolean(nextAction) &&
    (status !== "ready_for_pickup" ||
      (order.order_type === "pickup" && isPaid));
  const canCancel = status === "pending" || status === "confirmed";

  return (
    <div class="card flex flex-col gap-3 p-4">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h2 class="truncate font-serif text-lg font-semibold">{title}</h2>
          <p class="text-tx-2 text-xs">
            {formatDateTime(order.transaction_datetime)}
            {order.order_type && (
              <span class="capitalize"> · {order.order_type}</span>
            )}
          </p>
        </div>

        <span class="shrink-0 font-semibold tabular-nums">
          {formatMoney(order.total_amount)}
        </span>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span class="font-medium capitalize">
          {status?.replaceAll("_", " ")}
        </span>

        <span class="text-tx-2 capitalize">
          {order.payment_method
            ? `${order.payment_method.replaceAll("_", " ")} · `
            : ""}
          {order.payment_status}
        </span>
      </div>

      {order.order_type === "delivery" && order.delivery_address && (
        <p class="text-tx-2 text-sm">Deliver to: {order.delivery_address}</p>
      )}

      {(order.transaction_items ?? []).length > 0 && (
        <>
          <hr class="border-ui-3" />
          <div class="flex flex-col gap-1 text-sm">
            {order.transaction_items.map((item) => (
              <div key={item.id} class="flex justify-between gap-2">
                <span>
                  {item.quantity} × {item.food_items?.name || "Deleted item"}
                </span>
                <span class="tabular-nums">
                  {formatMoney(item.quantity * item.unit_price)}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {onUpdateStatus && (canAdvance || canCancel) && (
        <div class="flex flex-wrap gap-2 pt-1">
          {canAdvance && (
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => onUpdateStatus(order.id, nextAction.status)}
            >
              {nextAction.label}
            </Button>
          )}
          {canCancel && (
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => onUpdateStatus(order.id, "cancelled")}
            >
              Cancel
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
