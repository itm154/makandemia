import { useEffect, useState } from "preact/hooks";

import { Pencil, Printer, Trash } from "lucide-preact";

import { Button } from "../../components/Buttons";
import { ConfirmModal } from "../../components/ConfirmModal";
import { RequireAuth } from "../../components/RequireAuth";
import { SelectField } from "../../components/SelectField";
import { TextField } from "../../components/TextField";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  deleteTransaction,
  deleteUser,
  fetchTransactions,
  fetchTransactionStats,
  fetchUsers,
} from "../../lib/dashboard";
import { formatDateTime, formatMoney } from "../../lib/format";

import { EditTransactionModal } from "./EditTransactionModal";
import { EditUserModal } from "./EditUserModal";
import { TransactionsChart } from "./TransactionsChart";
import { UserChart } from "./UserChart";

const GRANULARITY_OPTIONS = [
  { value: "hour", label: "Hour" },
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

function printDashboard(event) {
  const page = event.currentTarget.closest(".dashboard-page");
  if (!page) return;

  const snapshots = [];
  for (const canvas of page.querySelectorAll("canvas")) {
    const img = document.createElement("img");
    img.src = canvas.toDataURL("image/png");
    img.className = "print-chart-snapshot";
    canvas.after(img);
    snapshots.push(img);
  }

  page.classList.add("dashboard-printing");
  window.addEventListener(
    "afterprint",
    () => {
      page.classList.remove("dashboard-printing");
      for (const img of snapshots) img.remove();
    },
    { once: true },
  );

  window.print();
}

export function Dashboard() {
  return (
    <RequireAuth role="administrator">
      <Page />
    </RequireAuth>
  );
}

function Page() {
  const [transactions, setTransactions] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState([]);
  const [error, setError] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [granularity, setGranularity] = useState("day");
  const [editingTx, setEditingTx] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [statsRefresh, setStatsRefresh] = useState(0);

  const startTime = dateFrom ? `${dateFrom}T00:00:00+08:00` : null;
  const endTime = dateTo ? `${dateTo}T23:59:59.999+08:00` : null;
  const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const { user } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    if (invalidRange) {
      setError("'From' date cannot be after 'To' date.");
      return;
    }

    let active = true;
    setError(null);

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
  }, [startTime, endTime, invalidRange]);

  useEffect(() => {
    if (invalidRange) return;

    let active = true;
    fetchTransactionStats(startTime, endTime, granularity)
      .then((data) => {
        if (active) setStats(data ?? []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [startTime, endTime, granularity, invalidRange, statsRefresh]);

  useEffect(() => {
    let active = true;
    fetchUsers()
      .then((data) => {
        if (active) setUsers(data ?? []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "user") {
        await deleteUser(deleteTarget.item.user_id);
        setUsers((prev) =>
          prev.filter((u) => u.user_id !== deleteTarget.item.user_id),
        );
        showToast(`Deleted user "${deleteTarget.item.username}".`);
      } else {
        await deleteTransaction(deleteTarget.item.transaction_id);
        setTransactions((prev) =>
          prev.filter(
            (tx) => tx.transaction_id !== deleteTarget.item.transaction_id,
          ),
        );
        setStatsRefresh((n) => n + 1);
        showToast("Transaction deleted.");
      }
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message || "Delete failed.", {
        variant: "error",
        duration: 4000,
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div class="dashboard-page m-auto flex max-w-7xl flex-col gap-4">
      <div class="flex items-center justify-between gap-2">
        <h1 class="text-4xl">Dashboard</h1>
        <Button
          variant="secondary"
          type="button"
          class="print:hidden"
          onClick={printDashboard}
        >
          <Printer size={16} />
          Print / Save as PDF
        </Button>
      </div>
      <h2 class="text-2xl">Insights</h2>
      <div class="flex flex-col gap-2 md:flex-row print:flex-col print:gap-4">
        <UserChart users={users} />
        <TransactionsChart stats={stats} granularity={granularity} />
      </div>
      <div class="flex flex-col gap-2">
        <h2 class="text-2xl">Users</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Address</th>
                <th>Joined</th>
                <th class="print:hidden"></th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colspan="6" class="empty">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.user_id}>
                    <td>{u.username}</td>
                    <td>{u.email}</td>
                    <td style="text-transform: capitalize">{u.role}</td>
                    <td>{u.address || "—"}</td>
                    <td>{formatDateTime(u.created_at)}</td>
                    <td class="print:hidden">
                      <div class="flex flex-row gap-2">
                        <Button
                          variant="secondary"
                          onClick={() => setEditingUser(u)}
                        >
                          <Pencil size={14} />
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          disabled={u.user_id === user.id}
                          onClick={() =>
                            setDeleteTarget({ type: "user", item: u })
                          }
                        >
                          <Trash size={14} />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <h2 class="text-2xl">Transactions</h2>
        <div class="flex flex-row gap-2 print:hidden">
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
          <SelectField
            id="chart-granularity"
            label="Group by"
            value={granularity}
            options={GRANULARITY_OPTIONS}
            onChange={(e) => setGranularity(e.currentTarget.value)}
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
        {(dateFrom || dateTo) && (
          <p class="hidden text-sm print:block">
            Date range: {dateFrom || "Any"} to {dateTo || "Any"} · Grouped by{" "}
            {granularity}
          </p>
        )}
        {error && <p class="text-re">{error}</p>}
        <TransactionsChart stats={stats} granularity={granularity} />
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
                <th class="print:hidden"></th>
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
                    <td>{formatDateTime(tx.transaction_datetime)}</td>
                    <td class="print:hidden">
                      <div class="flex flex-row gap-2">
                        <Button
                          variant="secondary"
                          onClick={() => setEditingTx(tx)}
                        >
                          <Pencil size={14} />
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() =>
                            setDeleteTarget({ type: "transaction", item: tx })
                          }
                        >
                          <Trash size={14} />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <EditUserModal
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onSaved={(updated) =>
          setUsers((prev) =>
            prev.map((u) => (u.user_id === updated.user_id ? updated : u)),
          )
        }
      />
      <EditTransactionModal
        transaction={editingTx}
        onClose={() => setEditingTx(null)}
        onSaved={(updated) => {
          setTransactions((prev) =>
            prev.map((tx) =>
              tx.transaction_id === updated.transaction_id ? updated : tx,
            ),
          );
          setStatsRefresh((n) => n + 1);
        }}
      />
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === "user" ? "Delete User" : "Delete Transaction"
        }
        description={
          deleteTarget?.type === "user"
            ? `Are you sure you want to permanently delete "${deleteTarget.item.username}" (${deleteTarget.item.email})?`
            : deleteTarget
              ? `Are you sure you want to permanently delete this transaction for ${deleteTarget.item.customer_username} (${formatMoney(deleteTarget.item.total_amount)})?`
              : ""
        }
        confirmLabel="Delete"
        loadingLabel="Deleting..."
        confirmIcon={Trash}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
