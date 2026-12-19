import logo from "../assets/logo.png";
import { useEffect, useState } from "preact/hooks";

import { useLocation } from "preact-iso";
import { ShoppingCart, Globe, Sun, Moon, User, LogIn, ReceiptText} from "lucide-preact";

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
        <div class="flex flex-row items-center gap-1 sm:gap-2">
          <a
            href="/"
            className={url === "/" ? "navbar-btn active" : "navbar-btn"}
          >
            <Globe class="navbar-btn-icon" />
            <span class="hidden sm:inline">Browse</span>
          </a>
          {user && (
            <a
              href="/receipts"
              aria-lael="Receipts"
              className={url === "/receipts" ? "navbar-btn active" : "navbar-btn"}
              >
                <ReceiptText class="navbar-btn-icon" />
                <span class="hidden sm:inline">Receipts</span>
              </a>
          )}
        </div>

        <h1 class="flex min-w-0 flex-1 items-center justify-center gap-2 px-2 text-base select-none sm:text-lg">
          <img
            src={logo}
            alt=""
            class="h-8 w-8 shrink-0 object-contain sm:h-10 sm:w-10"
          />

          <span class="truncate">Makandemia</span>
        </h1>

        <div class="flex flex-row items-center gap-1 sm:gap-2">
          <a
            href="/cart"
            className={url === "/cart" ? "navbar-btn active" : "navbar-btn"}
          >
            <ShoppingCart class="navbar-btn-icon" />
            <span class="hidden sm:inline">Cart</span>
          </a>
          {user ? (
            <a href="/profile" class="bg-tx text-bg btn text-sm">
              <span class="hidden max-w-28 truncate sm:inline">{username}</span>
              <User class="navbar-btn-icon" />
            </a>
          ) : (
            <Button type="button" onClick={() => setIsLoginOpen(true)}>
              <LogIn class="navbar-btn-icon sm:hidden" />
              <span class="hidden sm:inline">Login/Register</span>
            </Button>
          )}
          <Button
            variant="secondary"
            class="navbar-btn hidden sm:inline-flex"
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
