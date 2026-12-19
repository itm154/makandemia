import { render } from "preact";
import { LocationProvider, Router, Route } from "preact-iso";
import { AuthProvider } from "./context/AuthContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";

import { Browse } from "./pages/Browse/index.jsx";
import { Profile } from "./pages/Profile/index.jsx";
import { Cart } from "./pages/Cart/index.jsx";
import { Restaurant } from "./pages/Restaurant/index.jsx";
import { FoodTest } from "./pages/FoodTest/index.jsx";

import { Navbar } from "./components/Navbar.jsx";
import { NotFound } from "./pages/_404.jsx";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";

export function App() {
  return (
    <LocationProvider>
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
              {import.meta.env.DEV && (
                <Route path="/food-test" component={FoodTest} />
              )}
              <Route default component={NotFound} />
            </Router>
          </main>
        </CartProvider>
      </AuthProvider>
    </LocationProvider>
  );
}

render(<App />, document.getElementById("app"));
