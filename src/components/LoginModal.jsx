import { Button } from "./Buttons";
import { TextField } from "./TextField";

import { useEffect, useState } from "preact/hooks";

import { Check, X } from "lucide-preact";

export function LoginModal({ isOpen, onClose, onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      await onLogin({ email: email.trim(), password });
      setEmail("");
      setPassword("");
      onClose();
    } catch (err) {
      setError(err?.message || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      class="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        class="bg-bg-2 flex flex-col rounded-4xl p-6"
      >
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-tx text-xl font-semibold">Sign in</h2>
          <Button onClick={onClose} variant="secondary">
            <X />
          </Button>
        </div>

        <form onSubmit={handleSubmit} class="flex flex-col gap-4">
          <div class="flex flex-row gap-2">
            <TextField id="fname" label="First Name:" type="text" />
            <TextField id="lname" label="Last Name:" type="text" />
          </div>
          <TextField
            id="email"
            label="Email:"
            type="email"
            placeholder="johndoe@gmail.com"
            value={email}
            onInput={(e) => setEmail(e.currentTarget.value)}
          />

          <TextField
            id="password"
            label="Password:"
            type="password"
            value={password}
            onInput={(e) => setPassword(e.currentTarget.value)}
          />

          {error && (
            <div class="bg-re text-bg rounded-full px-3 py-2 text-sm">
              {error}
            </div>
          )}

          <div class="flex flex-row gap-2 pt-1">
            <Button
              variant="primary"
              class="bg-bl!"
              type="submit"
              disabled={loading}
            >
              <Check />
              {loading ? "Signing in..." : "Sign in"}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              <X />
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
