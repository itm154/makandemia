import { useEffect, useState } from "preact/hooks";

import { useLocation } from "preact-iso";
import { ShoppingCart, Globe, Sun, Moon, User } from "lucide-preact";

import { Button } from "./Buttons";
import { AuthModal } from "./AuthModal";
import { useAuth } from "../context/AuthContext";

export function Navbar() {
  const { url } = useLocation();

  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem("theme");
    return saved
      ? saved === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
  }, [isDark]);

  const { user } = useAuth();
  const username = user?.user_metadata?.username;

  return (
    <header>
      <nav class="navbar">
        <div class="flex flex-row gap-2">
          <a href="/" className={url === "/" ? "navbar-btn active" : "btn"}>
            <Globe class="navbar-btn-icon" />
            Browse
          </a>
        </div>
        <h1 class="m-auto px-3 text-lg select-none">Makandemia</h1>
        <div class="flex flex-row gap-2">
          <a
            href="/cart"
            className={url === "/cart" ? "navbar-btn active" : "btn"}
          >
            <ShoppingCart class="navbar-btn-icon" />
            Cart
          </a>
          {user ? (
            <a href="/profile" class="bg-tx text-bg btn text-sm">
              {username}
              <User class="navbar-btn-icon" />
            </a>
          ) : (
            <Button type="button" onClick={() => setIsLoginOpen(true)}>
              Login/Resgister
            </Button>
          )}
          <Button
            variant="secondary"
            class="navbar-btn"
            onClick={() => setIsDark((d) => !d)}
          >
            {isDark ? (
              <Sun class="navbar-btn-icon" />
            ) : (
              <Moon class="navbar-btn-icon" />
            )}
          </Button>
          <AuthModal
            isOpen={isLoginOpen}
            onClose={() => setIsLoginOpen(false)}
          />
        </div>
      </nav>
    </header>
  );
}
