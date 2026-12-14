import { Button } from "../../components/Buttons";
import { PasswordChecklist } from "../../components/PasswordChecklist";
import { TextField } from "../../components/TextField";

import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { useState, useEffect } from "preact/hooks";

import { UserRoundPen, LogOut } from "lucide-preact";

import { NotFound } from "../_404";
import { isPasswordValid } from "../../lib/checkPassword";

export function Profile() {
  const { user, loading: authLoading } = useAuth();

  if (authLoading) return null;
  if (!user) return <NotFound />;

  const [email, setEmail] = useState("");
  const [username, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updateLoading, setUpdateLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setEmail(user.email ?? "");
    setUserName(user.user_metadata?.username ?? "");
  }, [user]);

  // Only send changed fields
  const originalEmail = user?.email ?? "";
  const originalUsername = user?.user_metadata?.username ?? "";

  const emailChanged = (email ?? "").trim() !== originalEmail;
  const usernameChanged = (username ?? "").trim() !== originalUsername;
  const passwordChanged = password.length > 0;
  const passwordMismatch = passwordChanged && password !== confirmPassword;
  const passwordInvalid = passwordChanged && !isPasswordValid(password);

  const hasChanges = emailChanged || usernameChanged || passwordChanged;

  const updates = {};
  if (emailChanged) updates.email = email.trim();
  if (passwordChanged) updates.password = password;
  if (usernameChanged) updates.data = { username: username.trim() };

  const handleUpdateProfile = async (event) => {
    event.preventDefault();
    if (
      passwordMismatch ||
      passwordInvalid ||
      Object.keys(updates).length === 0
    )
      return;

    setError("");
    setUpdateLoading(true);
    const { error } = await supabase.auth.updateUser(updates);
    setUpdateLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setPassword("");
    setConfirmPassword("");
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Logout failed:", error.message);
  };

  return (
    <>
      {!authLoading &&
        (user ? (
          <div class="mx-auto flex max-w-md flex-col gap-2">
            <form onSubmit={handleUpdateProfile} class="flex flex-col gap-4">
              <h1 class="text-4xl">My profile</h1>
              <TextField
                id="name"
                label="Username:"
                value={username}
                onInput={(e) => setUserName(e.currentTarget.value)}
              />
              <TextField
                id="email"
                label="Email:"
                value={email}
                onInput={(e) => setEmail(e.currentTarget.value)}
              />
              <h1 class="mt-4 text-3xl">Change Password</h1>
              <TextField
                type="password"
                id="password"
                label="New Password:"
                value={password}
                onInput={(e) => setPassword(e.currentTarget.value)}
              />
              <PasswordChecklist password={password} />
              <TextField
                type="password"
                id="confirm-password"
                label="Confirm Password:"
                value={confirmPassword}
                onInput={(e) => setConfirmPassword(e.currentTarget.value)}
              />
              {passwordMismatch && confirmPassword.length > 0 && (
                <div class="text-re text-sm">Passwords do not match</div>
              )}
              {error && <div class="text-re text-sm">{error}</div>}
              <Button
                variant="primary"
                type="submit"
                disabled={
                  updateLoading ||
                  !hasChanges ||
                  passwordMismatch ||
                  passwordInvalid
                }
              >
                <UserRoundPen />
                {updateLoading ? "Updating Profile..." : "Update profile"}
              </Button>
            </form>
            <Button variant="destructive" type="button" onClick={handleLogout}>
              <LogOut />
              Log out
            </Button>
          </div>
        ) : (
          <h1>You're not supposed to be here</h1>
        ))}
    </>
  );
}
