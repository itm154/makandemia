import { useLocation } from "preact-iso";
import { ShoppingCart, User, Globe } from "lucide-preact";

export function Navbar() {
  const { url } = useLocation();

  return (
    <header>
      <nav class="navbar">
        <div class="flex flex-row gap-2">
          <a
            href="/"
            className={url === "/" ? "navbar-btn active" : "navbar-btn"}
          >
            <Globe class="icon" />
            Browse
          </a>
        </div>
        <div class="flex flex-row gap-2">
          <a
            href="/cart"
            className={url === "/cart" ? "navbar-btn active" : "navbar-btn"}
          >
            <ShoppingCart class="icon" />
            Cart
          </a>
          <a
            href="/login"
            className={
              url === "/login"
                ? "navbar-btn active bg-ctp-blue text-ctp-base"
                : "navbar-btn bg-ctp-blue text-ctp-base"
            }
          >
            <User class="icon" />
            Login/Register
          </a>
        </div>
      </nav>
    </header>
  );
}
