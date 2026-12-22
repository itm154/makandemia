import { render } from "preact";
import { LocationProvider, Route, Router } from "preact-iso";

import { Navbar } from "./components/Navbar.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import { NotFound } from "./pages/_404.jsx";
import { Browse } from "./pages/Browse/index.jsx";
import { Cart } from "./pages/Cart/index.jsx";
import { Dashboard } from "./pages/Dashboard/index.jsx";
import { MyRestaurant } from "./pages/MyRestaurant/index.jsx";
import { Orders } from "./pages/Orders/index.jsx";
import { Profile } from "./pages/Profile/index.jsx";
import { Restaurant } from "./pages/Restaurant/index.jsx";

import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";

export function App() {
  return (
    <LocationProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Navbar />
            <main class="p-4">
              <Router>
                <Route path="/" component={Browse} />
                <Route path="/index.html" component={Browse} />
                <Route path="/profile" component={Profile} />
                <Route path="/cart" component={Cart} />
                <Route path="/restaurant/:id" component={Restaurant} />
                <Route path="/orders" component={Orders} />
                <Route path="/dashboard" component={Dashboard} />
                <Route path="/manage" component={MyRestaurant} />
                <Route default component={NotFound} />
              </Router>
            </main>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </LocationProvider>
  );
}

render(<App />, document.getElementById("app"));
