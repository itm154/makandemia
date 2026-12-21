import { useState, useEffect } from "preact/hooks";
import logo from "../../assets/logo.png";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";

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

  function printReceipt(event) {
    //this is used to print the rceipt in PDF form.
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
        <details key={receipt.id} class="card p-4">
          <summary class="cursor-pointer">
            <span class="font-serif font-semibold">
              {receipt.vendors?.name || "Deleted restaurant"}
            </span>

            <span class="font-medium tabular-nums">
              {" — RM"}
              {Number(receipt.total_amount).toFixed(2)}
            </span>
          </summary>

          <div class="mb-6 hidden flex-col items-center justify-center print:flex">
            <img src={logo} alt="Makandemia" class="h-24 w-24 object-contain" />
          </div>

          <div class="my-3 flex justify-between">
            <p class="text-tx-2 text-sm">
              Receipt #{receipt.receipts?.receipt_number}
            </p>

            <span class="text-gr text-sm font-medium">Paid</span>
          </div>

          <p class="text-tx-2 mb-3 text-sm">
            Issued:{" "}
            {new Date(receipt.receipts?.issued_at).toLocaleString("en-MY", {
              timeZone: "Asia/Kuala_Lumpur",
            })}
          </p>

          <hr class="border-ui-3 my-3" />

          {receipt.transaction_items.map((item) => (
            <div key={item.id} class="flex justify-between gap-2">
              <span>
                {item.quantity} × {item.food_items?.name || "Deleted item"}
              </span>

              <span class="tabular-nums">
                RM
                {(item.quantity * item.unit_price).toFixed(2)}
              </span>
            </div>
          ))}

          <hr class="border-ui-3 my-3" />

          <div class="flex justify-between">
            <span>Subtotal</span>

            <span class="tabular-nums">
              RM{Number(receipt.subtotal).toFixed(2)}
            </span>
          </div>

          <div class="flex justify-between">
            <span>Discount</span>

            <span class="tabular-nums">
              RM{Number(receipt.discount_amount).toFixed(2)}
            </span>
          </div>

          <div class="mt-2 flex justify-between font-bold">
            <span>Total Paid</span>

            <span class="tabular-nums">
              RM{Number(receipt.total_amount).toFixed(2)}
            </span>
          </div>
          <button
            type="button"
            class="btn btn-primary mt-4 w-full print:hidden"
            onClick={printReceipt}
          >
            Print Receipt / Save as PDF
          </button>
        </details>
      ))}
    </div>
  );
}
