import { Button } from "../../components/Buttons";
import { ConfirmModal } from "../../components/ConfirmModal";
import { PasswordChecklist } from "../../components/PasswordChecklist";
import { TextField } from "../../components/TextField";
import { TextArea } from "../../components/TextArea";
import { RadioGroup } from "../../components/RadioGroup";
import { VendorForm } from "../../components/VendorForm";

import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { useState, useEffect } from "preact/hooks";
import { useFormChanges } from "../../hooks/useFormChanges";

import { UserRoundPen, LogOut } from "lucide-preact";

import { NotFound } from "../_404";
import { isPasswordValid, isUsernameValid } from "../../lib/checkFields";

const ROLE_OPTIONS = [
  { value: "customer", label: "Customer" },
  { value: "vendor", label: "Vendor" },
  { value: "rider", label: "Rider" },
];

export function Profile() {
  const { user, role: userRole, loading: authLoading } = useAuth();

  const { values, changed, changes, hasChanges, setField, sync } =
    useFormChanges(
      { email: "", username: "", address: "", role: "", password: "" },
      { trim: ["email", "username", "address"] },
    );
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updateLoading, setUpdateLoading] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    sync({
      email: user.email ?? "",
      username: user.user_metadata?.username ?? "",
    });

    let cancelled = false;
    supabase
      .from("profiles")
      .select("username, address, role")
      .eq("id", user.id)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setError(error.message);
          return;
        }
        sync({
          username: data?.username ?? user.user_metadata?.username ?? "",
          address: data?.address ?? "",
          role: data?.role ?? "",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [user, sync]);

  if (authLoading) return null;
  if (!user) return <NotFound />;

  const passwordMismatch =
    changed.password && values.password !== confirmPassword;
  const passwordInvalid = changed.password && !isPasswordValid(values.password);
  const usernameInvalid = changed.username && !isUsernameValid(values.username);

  const handleUpdateProfile = async (event) => {
    event.preventDefault();
    if (passwordMismatch || passwordInvalid || usernameInvalid || !hasChanges)
      return;

    const authUpdates = {};
    if (changed.email) authUpdates.email = changes.email;
    if (changed.password) authUpdates.password = values.password;
    if (changed.username) authUpdates.data = { username: changes.username };

    const profileUpdates = {};
    if (changed.username) profileUpdates.username = changes.username;
    if (changed.address) profileUpdates.address = changes.address || null;
    if (changed.role) profileUpdates.role = values.role;

    setError("");
    setUpdateLoading(true);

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
      sync({
        username: changed.username ? changes.username : values.username,
        address: changed.address ? changes.address : values.address,
        role: values.role,
      });
    }

    if (Object.keys(authUpdates).length > 0) {
      const { error } = await supabase.auth.updateUser(authUpdates);
      if (error) {
        setError(error.message);
        setUpdateLoading(false);
        return;
      }
    }

    setUpdateLoading(false);
    sync({ password: "" });
    setConfirmPassword("");
  };

  const handleLogout = async () => {
    setLogoutLoading(true);
    const { error } = await supabase.auth.signOut();
    setLogoutLoading(false);
    setConfirmLogoutOpen(false);
    if (error) console.error("Logout failed:", error.message);
  };

  return (
    <div class="mx-auto flex max-w-md flex-col gap-2">
      <form onSubmit={handleUpdateProfile} class="flex flex-col gap-4">
        <h1 class="text-4xl">My profile</h1>
        <RadioGroup
          label="Role"
          name="role"
          options={ROLE_OPTIONS}
          value={values.role}
          columns={1}
          onChange={(e) => setField("role", e.currentTarget.value)}
        />
        <TextField
          id="name"
          label="Username:"
          value={values.username}
          onInput={(e) => setField("username", e.currentTarget.value)}
          error={usernameInvalid ? "Username must contain only letters" : ""}
        />
        <TextField
          id="email"
          label="Email:"
          value={values.email}
          onInput={(e) => setField("email", e.currentTarget.value)}
        />
        <TextArea
          id="address"
          label="Address:"
          value={values.address}
          onInput={(e) => setField("address", e.currentTarget.value)}
        />
        <h1 class="mt-4 text-3xl">Change Password</h1>
        <TextField
          type="password"
          id="password"
          label="New Password:"
          value={values.password}
          onInput={(e) => setField("password", e.currentTarget.value)}
        />
        <PasswordChecklist password={values.password} />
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
        <div class="flex flex-col gap-2">
          <Button
            variant="primary"
            type="submit"
            disabled={
              updateLoading ||
              !hasChanges ||
              passwordMismatch ||
              passwordInvalid ||
              usernameInvalid
            }
          >
            <UserRoundPen />
            {updateLoading ? "Updating Profile..." : "Update profile"}
          </Button>
          <Button
            variant="destructive"
            type="button"
            onClick={() => setConfirmLogoutOpen(true)}
          >
            <LogOut />
            Log out
          </Button>
        </div>
      </form>
      {userRole === "vendor" ? <VendorForm /> : <></>}
      <ConfirmModal
        open={confirmLogoutOpen}
        title="Log out"
        description="Are you sure you want to log out?"
        confirmLabel="Log out"
        loadingLabel="Logging out..."
        confirmIcon={LogOut}
        loading={logoutLoading}
        onConfirm={handleLogout}
        onClose={() => setConfirmLogoutOpen(false)}
      />
    </div>
  );
}
