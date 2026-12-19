import { render } from "preact";
import { LocationProvider, Router, Route } from "preact-iso";
import { AuthProvider } from "./context/AuthContext.jsx";

import { Browse } from "./pages/Browse/index.jsx";
import { Profile } from "./pages/Profile/index.jsx";
import { Cart } from "./pages/Cart/index.jsx";
import { VendorTest } from "./pages/VendorTest/index.jsx";

import { Navbar } from "./components/Navbar.jsx";
import { NotFound } from "./pages/_404.jsx";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";

export function App() {
  return (
    <LocationProvider>
      <AuthProvider>
        <Navbar />
        <main class="p-4">
          <Router>
            <Route path="/" component={Browse} />
            <Route path="/index.html" component={Browse} />
            <Route path="/profile" component={Profile} />
            <Route path="/cart" component={Cart} />
            {import.meta.env.DEV && (
              <Route path="/vendor-test" component={VendorTest} />
            )}
            <Route default component={NotFound} />
          </Router>
        </main>
      </AuthProvider>
    </LocationProvider>
  );
}

render(<App />, document.getElementById("app"));
