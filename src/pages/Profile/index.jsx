import { Button } from "../../components/Buttons";
import { PasswordChecklist } from "../../components/PasswordChecklist";
import { TextField } from "../../components/TextField";
import { TextArea } from "../../components/TextArea";
import { RadioGroup } from "../../components/RadioGroup";
import { VendorForm } from "../../components/VendorForm";

import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { useState, useEffect } from "preact/hooks";

import { UserRoundPen, LogOut } from "lucide-preact";

import { NotFound } from "../_404";
import { isPasswordValid } from "../../lib/checkPassword";

const ROLE_OPTIONS = [
  { value: "customer", label: "Customer" },
  { value: "vendor", label: "Vendor" },
  { value: "rider", label: "Rider" },
  { value: "administrator", label: "Administrator" },
];

export function Profile() {
  const { user, role: userRole, loading: authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [username, setUserName] = useState("");
  const [address, setAddress] = useState("");
  const [originalAddress, setOriginalAddress] = useState("");
  const [role, setRole] = useState("");
  const [originalRole, setOriginalRole] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updateLoading, setUpdateLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setEmail(user.email ?? "");
    setUserName(user.user_metadata?.username ?? "");

    let cancelled = false;
    supabase
      .from("profiles")
      .select("address, role")
      .eq("id", user.id)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setError(error.message);
          return;
        }
        const addr = data?.address ?? "";
        setAddress(addr);
        setOriginalAddress(addr);
        const r = data?.role ?? "";
        setRole(r);
        setOriginalRole(r);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (authLoading) return null;
  if (!user) return <NotFound />;

  // Only send changed fields
  const originalEmail = user.email ?? "";
  const originalUsername = user.user_metadata?.username ?? "";

  const emailChanged = (email ?? "").trim() !== originalEmail;
  const usernameChanged = (username ?? "").trim() !== originalUsername;
  const addressChanged = (address ?? "").trim() !== originalAddress;
  const roleChanged = role !== originalRole;
  const passwordChanged = password.length > 0;
  const passwordMismatch = passwordChanged && password !== confirmPassword;
  const passwordInvalid = passwordChanged && !isPasswordValid(password);

  const hasChanges =
    emailChanged ||
    usernameChanged ||
    addressChanged ||
    roleChanged ||
    passwordChanged;

  const handleUpdateProfile = async (event) => {
    event.preventDefault();
    if (passwordMismatch || passwordInvalid || !hasChanges) return;

    const authUpdates = {};
    if (emailChanged) authUpdates.email = email.trim();
    if (passwordChanged) authUpdates.password = password;
    if (usernameChanged) authUpdates.data = { username: username.trim() };

    const profileUpdates = {};
    const trimmedAddress = address.trim();
    if (addressChanged) profileUpdates.address = trimmedAddress || null;
    if (roleChanged) profileUpdates.role = role;

    setError("");
    setUpdateLoading(true);

    if (Object.keys(authUpdates).length > 0) {
      const { error } = await supabase.auth.updateUser(authUpdates);
      if (error) {
        setError(error.message);
        setUpdateLoading(false);
        return;
      }
    }

    if (Object.keys(profileUpdates).length > 0) {
      const { error } = await supabase
        .from("profiles")
        .update(profileUpdates)
        .eq("id", user.id);

      if (error) {
        setError(error.message);
        setUpdateLoading(false);
        return;
      }
      if (addressChanged) {
        setOriginalAddress(trimmedAddress);
        setAddress(trimmedAddress);
      }
      if (roleChanged) {
        setOriginalRole(role);
      }
    }

    setUpdateLoading(false);
    setPassword("");
    setConfirmPassword("");
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Logout failed:", error.message);
  };

  return (
    <div class="mx-auto flex max-w-md flex-col gap-2">
      <form onSubmit={handleUpdateProfile} class="flex flex-col gap-4">
        <h1 class="text-4xl">My profile</h1>
        <RadioGroup
          label="I am a:"
          name="role"
          options={ROLE_OPTIONS}
          value={role}
          onChange={(e) => setRole(e.currentTarget.value)}
        />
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
        <TextArea
          id="address"
          label="Address:"
          value={address}
          onInput={(e) => setAddress(e.currentTarget.value)}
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
            updateLoading || !hasChanges || passwordMismatch || passwordInvalid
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
      {userRole === "vendor" ? <VendorForm /> : <></>}
    </div>
  );
}
