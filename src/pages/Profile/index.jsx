import { Button } from "../../components/Buttons";

import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";

export function Profile() {
  const { user, loading } = useAuth();

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Logout failed:", error.message);
  };

  return (
    <>
      <h1>This is the profile page</h1>
      {!loading &&
        (user ? (
          <Button type="button" onClick={handleLogout}>
            Log out
          </Button>
        ) : (
          <h1>You're not supposed to be here</h1>
        ))}
    </>
  );
}
