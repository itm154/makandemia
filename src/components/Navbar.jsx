import { useEffect, useState } from "preact/hooks";

import { useCart } from "../context/CartContext";
import { useLocation } from "preact-iso";
import {
  ShoppingCart,
  Globe,
  Sun,
  Moon,
  User,
  LogIn,
  ReceiptText,
  MonitorActivity,
} from "lucide-preact";

import { Button } from "./Buttons";
import { useAuth } from "../context/AuthContext";
import { CookingPot } from "lucide-preact";

export function Navbar() {
  const { url } = useLocation();
  const { totalCount } = useCart();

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

  const { user, role, openAuthModal } = useAuth();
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
          {user && role === "customer" && (
            <a
              href="/orders"
              className={url === "/orders" ? "navbar-btn active" : "navbar-btn"}
            >
              <ReceiptText class="navbar-btn-icon" />
              <span class="hidden sm:inline">My Orders</span>
            </a>
          )}
          {user && role === "administrator" && (
            <a
              href="/dashboard"
              className={
                url === "/dashboard" ? "navbar-btn active" : "navbar-btn"
              }
            >
              <MonitorActivity class="navbar-btn-icon" />
              <span class="hidden sm:inline">Dashboard</span>
            </a>
          )}
          {user && role === "vendor" && (
            <a
              href="/manage"
              className={url === "/manage" ? "navbar-btn active" : "navbar-btn"}
            >
              <CookingPot class="navbar-btn-icon" />
              <span class="hidden sm:inline">My Restaurant</span>
            </a>
          )}
        </div>

        <h1 class="flex min-w-0 flex-1 items-center justify-center gap-2 px-2 text-base select-none sm:text-lg">
          <span class="truncate">Makandemia</span>
        </h1>

        <div class="flex flex-row items-center gap-1 sm:gap-2">
          {role !== "administrator" && (
            <a
              href="/cart"
              aria-label={`Cart (${totalCount} items)`}
              className={url === "/cart" ? "navbar-btn active" : "navbar-btn"}
            >
              <span class="relative inline-flex">
                <ShoppingCart class="navbar-btn-icon" />

                {totalCount > 0 && (
                  <span class="bg-gr text-bg absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold">
                    {totalCount}
                  </span>
                )}
              </span>

              <span class="hidden sm:inline">Cart</span>
            </a>
          )}

          {user ? (
            <a href="/profile" class="bg-tx text-bg btn text-sm">
              <span class="hidden max-w-28 truncate sm:inline">{username}</span>
              <User class="navbar-btn-icon" />
            </a>
          ) : (
            <Button type="button" onClick={openAuthModal}>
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
        </div>
      </nav>
    </header>
  );
}
