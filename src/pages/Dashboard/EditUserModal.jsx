import { useEffect, useState } from "preact/hooks";
import { Save, X } from "lucide-preact";
import { Button } from "../../components/Buttons";
import { TextField } from "../../components/TextField";
import { updateUser } from "../../lib/dashboard";

const ROLES = ["customer", "vendor", "rider", "administrator"];

export function EditUserModal({ user, onClose, onSaved }) {
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("customer");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setUsername(user.username ?? "");
    setRole(user.role ?? "customer");
    setAddress(user.address ?? "");
    setError("");
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [user, onClose]);

  if (!user) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const trimmedUsername = username.trim();
      await updateUser({
        userId: user.user_id,
        username: trimmedUsername || null,
        user_role: role,
        address,
      });
      onSaved({
        ...user,
        username: trimmedUsername || user.username,
        role,
        address,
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
          <h2 class="text-2xl font-semibold">Edit User</h2>
          <Button onClick={onClose} variant="secondary">
            <X />
          </Button>
        </div>

        <p class="text-tx-2 text-sm">{user.email}</p>

        <form onSubmit={handleSubmit} class="flex flex-col gap-4">
          <TextField
            id="edit-user-username"
            label="Username"
            type="text"
            value={username}
            onInput={(e) => setUsername(e.currentTarget.value)}
          />

          <div class="flex flex-col gap-0.5">
            <label class="px-1" for="edit-user-role">
              Role
            </label>
            <select
              id="edit-user-role"
              class="text-input"
              value={role}
              onChange={(e) => setRole(e.currentTarget.value)}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <TextField
            id="edit-user-address"
            label="Address"
            type="text"
            value={address}
            onInput={(e) => setAddress(e.currentTarget.value)}
          />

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
