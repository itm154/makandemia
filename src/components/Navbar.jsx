import { useEffect, useState } from "preact/hooks";

import { useLocation } from "preact-iso";
import { ShoppingCart, Globe, Sun, Moon } from "lucide-preact";

import { Button } from "./Buttons";
import { LoginModal } from "./LoginModal";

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

  const handleLogin = async ({ email, password }) => {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      throw new Error("Sign-in failed");
    }
  };

  return (
    <header>
      <nav class="navbar">
        <div class="flex flex-row gap-2">
          <a href="/" className={url === "/" ? "navbar-btn active" : "btn"}>
            <Globe class="navbar-btn-icon" />
            Browse
          </a>
        </div>
        <div class="flex flex-row gap-2">
          <a
            href="/cart"
            className={url === "/cart" ? "navbar-btn active" : "btn"}
          >
            <ShoppingCart class="navbar-btn-icon" />
            Cart
          </a>
          <Button type="button" onClick={() => setIsLoginOpen(true)}>
            Login/Resgister
          </Button>
          <button
            type="button"
            class="navbar-btn"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={() => setIsDark((d) => !d)}
          >
            {isDark ? (
              <Sun class="navbar-btn-icon" />
            ) : (
              <Moon class="navbar-btn-icon" />
            )}
          </button>
          <LoginModal
            isOpen={isLoginOpen}
            onClose={() => setIsLoginOpen(false)}
            onLogin={handleLogin()}
          />
        </div>
      </nav>
    </header>
  );
}
