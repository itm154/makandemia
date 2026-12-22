import { useEffect, useState } from "preact/hooks";

import { LogIn, X } from "lucide-preact";

import { useToast } from "../context/ToastContext";
import { isPasswordValid, isUsernameValid } from "../lib/checkFields";
import { supabase } from "../lib/supabase";

import { Button } from "./Buttons";
import { PasswordChecklist } from "./PasswordChecklist";
import { RadioGroup } from "./RadioGroup";
import { TextField } from "./TextField";

const ROLES = [
  { label: "Customer", value: "customer" },
  { label: "Vendor", value: "vendor" },
  { label: "Rider", value: "rider" },
];

export function AuthModal({ isOpen, onClose }) {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("customer");
  const [error, setError] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const { showToast } = useToast();

  const passwordMismatch = password.length > 0 && password !== confirmPassword;
  const passwordInvalid = !isPasswordValid(password);
  const usernameValid = isUsernameValid(username);
  const usernameInvalid = username.length > 0 && !usernameValid;

  const handleClose = () => {
    setPassword("");
    setConfirmPassword("");
    setError("");
    onClose();
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    handleClose();
  };

  const handleSignUp = async (event) => {
    event.preventDefault();
    if (passwordMismatch || passwordInvalid || !usernameValid) return;

    setError("");
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          username: username.trim(),
          role,
        },
      },
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    showToast("Check your email to confirm your account.", {
      variant: "info",
      duration: 4000,
    });
    handleClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        class="bg-bg-2 flex w-full max-w-md flex-col rounded-4xl p-6"
      >
        <div class="mb-4 flex items-center justify-between">
          <h2 class="flex items-center gap-2 text-2xl font-semibold">
            <button
              type="button"
              onClick={() => {
                setIsLogin(true);
                setError("");
              }}
              class={`cursor-pointer ${isLogin ? "text-gr" : "text-tx-3 hover:text-tx"}`}
            >
              Log in
            </button>
            <span class="text-tx-3">/</span>
            <button
              type="button"
              onClick={() => {
                setIsLogin(false);
                setError("");
              }}
              class={`cursor-pointer ${!isLogin ? "text-gr" : "text-tx-3 hover:text-tx"}`}
            >
              Sign up
            </button>
          </h2>
          <Button onClick={handleClose} variant="secondary">
            <X />
          </Button>
        </div>

        {isLogin ? (
          <form onSubmit={handleLogin} class="flex flex-col gap-4">
            <TextField
              id="email"
              label="Email:"
              type="email"
              placeholder="johndoe@mail.com"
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

            {error && <div class="text-re text-sm">{error}</div>}

            <div class="flex flex-row gap-2 pt-1">
              <Button variant="primary" type="submit" disabled={loading}>
                <LogIn />
                {loading ? "Logging in..." : "Log in"}
              </Button>
              <Button variant="secondary" onClick={handleClose}>
                <X />
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSignUp} class="flex flex-col gap-4">
            <TextField
              id="name"
              label="Username:"
              type="text"
              placeholder="John Doe"
              value={username}
              onInput={(e) => setUserName(e.currentTarget.value)}
              error={
                usernameInvalid ? "Username must contain only letters" : ""
              }
            />

            <TextField
              id="email"
              label="Email:"
              type="email"
              placeholder="johndoe@mail.com"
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

            <PasswordChecklist password={password} />

            <TextField
              id="confirm-password"
              label="Confirm Password:"
              type="password"
              value={confirmPassword}
              onInput={(e) => setConfirmPassword(e.currentTarget.value)}
            />

            {passwordMismatch && confirmPassword.length > 0 && (
              <div class="text-re text-sm">Passwords do not match</div>
            )}

            <RadioGroup
              label="Role:"
              name="role"
              options={ROLES}
              value={role}
              onChange={(e) => setRole(e.currentTarget.value)}
            />

            {error && <div class="text-re text-sm">{error}</div>}

            <div class="flex flex-row gap-2 pt-1">
              <Button
                variant="primary"
                type="submit"
                disabled={
                  loading ||
                  passwordMismatch ||
                  passwordInvalid ||
                  !usernameValid
                }
              >
                <LogIn />
                {loading ? "Signing up..." : "Sign up"}
              </Button>
              <Button variant="secondary" onClick={handleClose}>
                <X />
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
