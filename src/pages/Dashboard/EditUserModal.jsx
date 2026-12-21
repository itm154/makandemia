import { useEffect, useState } from "preact/hooks";
import { Save, X } from "lucide-preact";
import { Button } from "../../components/Buttons";
import { Modal } from "../../components/Modal";
import { TextField } from "../../components/TextField";
import { updateUser } from "../../lib/dashboard";
import { useFormChanges } from "../../hooks/useFormChanges";

const ROLES = ["customer", "vendor", "rider", "administrator"];

export function EditUserModal({ user, onClose, onSaved }) {
  const { values, hasChanges, setField, reset } = useFormChanges(
    { username: "", role: "customer", address: "" },
    { trim: ["username"] },
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    reset({
      username: user.username ?? "",
      role: user.role ?? "customer",
      address: user.address ?? "",
    });
    setError("");
  }, [user, reset]);

  if (!user) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!hasChanges) return;
    setError("");
    setLoading(true);
    try {
      const trimmedUsername = values.username.trim();
      await updateUser({
        userId: user.user_id,
        username: trimmedUsername || null,
        user_role: values.role,
        address: values.address,
      });
      onSaved({
        ...user,
        username: trimmedUsername || user.username,
        role: values.role,
        address: values.address,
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
      open={Boolean(user)}
      title="Edit User"
      onClose={onClose}
      disableClose={loading}
    >
      <p class="text-tx-2 text-sm">{user.email}</p>

      <form onSubmit={handleSubmit} class="flex flex-col gap-4">
        <TextField
          id="edit-user-username"
          label="Username"
          type="text"
          value={values.username}
          onInput={(e) => setField("username", e.currentTarget.value)}
        />

        <div class="flex flex-col gap-0.5">
          <label class="px-1" for="edit-user-role">
            Role
          </label>
          <select
            id="edit-user-role"
            class="text-input"
            value={values.role}
            onChange={(e) => setField("role", e.currentTarget.value)}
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
          value={values.address}
          onInput={(e) => setField("address", e.currentTarget.value)}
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
