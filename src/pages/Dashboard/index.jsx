import { fetchTransactions } from "../../lib/dashboard";
import { useState, useEffect } from "preact/hooks";
import { Pencil } from "lucide-preact";
import { TextField } from "../../components/TextField";
import { Button } from "../../components/Buttons";
import { EditTransactionModal } from "./EditTransactionModal";

const dateFormatter = new Intl.DateTimeFormat("en-MY", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kuching",
});

export function Dashboard() {
  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [editingTx, setEditingTx] = useState(null);

  useEffect(() => {
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setError("'From' date cannot be after 'To' date.");
      return;
    }

    let active = true;
    setError(null);

    const startTime = dateFrom ? `${dateFrom}T00:00:00+08:00` : null;
    const endTime = dateTo ? `${dateTo}T23:59:59.999+08:00` : null;

    fetchTransactions(startTime, endTime)
      .then((data) => {
        if (active) setTransactions(data ?? []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [dateFrom, dateTo]);

  return (
    <div class="m-auto flex max-w-7xl flex-col gap-4">
      <h1 class="text-4xl">Dashboard</h1>
      <div class="flex flex-col gap-2">
        <h2 class="text-2xl">Transactions</h2>
        <div class="flex flex-row gap-2">
          <TextField
            id="date-from"
            label="From"
            type="date"
            value={dateFrom}
            max={dateTo || undefined}
            onInput={(e) => setDateFrom(e.currentTarget.value)}
          />
          <TextField
            id="date-to"
            label="To"
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onInput={(e) => setDateTo(e.currentTarget.value)}
          />
          {(dateFrom || dateTo) && (
            <Button
              variant="secondary"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
            >
              Clear
            </Button>
          )}
        </div>
        {error && <p class="text-re">{error}</p>}
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Restaurant Name</th>
                <th class="num">Amount (RM)</th>
                <th>Order Status</th>
                <th>Payment Status</th>
                <th>Datetime</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colspan="7" class="empty">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.transaction_id}>
                    <td>{tx.customer_username}</td>
                    <td>{tx.vendor_name}</td>
                    <td class="num">{Number(tx.total_amount).toFixed(2)}</td>
                    <td style="text-transform: capitalize">
                      {tx.order_status?.replaceAll("_", " ")}
                    </td>
                    <td style="text-transform: capitalize">
                      {tx.payment_status}
                    </td>
                    <td>
                      {dateFormatter.format(new Date(tx.transaction_datetime))}
                    </td>
                    <td>
                      <Button
                        variant="secondary"
                        onClick={() => setEditingTx(tx)}
                      >
                        <Pencil size={14} />
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <EditTransactionModal
        transaction={editingTx}
        onClose={() => setEditingTx(null)}
        onSaved={(updated) =>
          setTransactions((prev) =>
            prev.map((tx) =>
              tx.transaction_id === updated.transaction_id ? updated : tx,
            ),
          )
        }
      />
    </div>
  );
}
