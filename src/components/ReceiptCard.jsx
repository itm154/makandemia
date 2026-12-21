import logo from "../assets/logo.png";
import { formatDateTime, formatMoney } from "../lib/format";

function printReceipt(event) {
  const receipt = event.currentTarget.closest("details");
  if (!receipt) return;

  receipt.classList.add("receipt-printing");
  window.addEventListener(
    "afterprint",
    () => {
      receipt.classList.remove("receipt-printing");
    },
    { once: true },
  );

  window.print();
}

export function ReceiptCard({ title, receipt }) {
  const receiptNumber = receipt.receipts?.receipt_number;
  const timestamp = receipt.receipts?.issued_at || receipt.transaction_datetime;
  const isPaid = !receipt.payment_status || receipt.payment_status === "paid";

  return (
    <details class="card p-4">
      <summary class="cursor-pointer">
        <span class="font-serif font-semibold">{title}</span>

        <span class="font-medium tabular-nums">
          {" — "}
          {formatMoney(receipt.total_amount)}
        </span>
      </summary>

      <div class="mb-6 hidden flex-col items-center justify-center print:flex">
        <img src={logo} alt="Makandemia" class="h-24 w-24 object-contain" />
      </div>

      <div class="my-3 flex justify-between">
        <p class="text-tx-2 text-sm">
          {receiptNumber != null
            ? `Receipt #${receiptNumber}`
            : `Order: ${receipt.order_status?.replaceAll("_", " ")}`}
        </p>

        <span
          class={`text-sm font-medium capitalize ${isPaid ? "text-gr" : "text-tx-2"}`}
        >
          {receipt.payment_status || "Paid"}
        </span>
      </div>

      <p class="text-tx-2 mb-3 text-sm">
        {receiptNumber != null ? "Issued: " : "Ordered: "}
        {formatDateTime(timestamp)}
      </p>

      <hr class="border-ui-3 my-3" />

      {(receipt.transaction_items ?? []).map((item) => (
        <div key={item.id} class="flex justify-between gap-2">
          <span>
            {item.quantity} × {item.food_items?.name || "Deleted item"}
          </span>

          <span class="tabular-nums">
            {formatMoney(item.quantity * item.unit_price)}
          </span>
        </div>
      ))}

      <hr class="border-ui-3 my-3" />

      <div class="flex justify-between">
        <span>Subtotal</span>

        <span class="tabular-nums">{formatMoney(receipt.subtotal)}</span>
      </div>

      <div class="flex justify-between">
        <span>Discount</span>

        <span class="tabular-nums">{formatMoney(receipt.discount_amount)}</span>
      </div>

      <div class="mt-2 flex justify-between font-bold">
        <span>{isPaid ? "Total Paid" : "Total"}</span>

        <span class="tabular-nums">{formatMoney(receipt.total_amount)}</span>
      </div>

      <button
        type="button"
        class="btn btn-primary mt-4 w-full print:hidden"
        onClick={printReceipt}
      >
        Print Receipt / Save as PDF
      </button>
    </details>
  );
}
