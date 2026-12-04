import { render } from "preact";
import { LocationProvider, Router, Route } from "preact-iso";

import { Browse } from "./pages/Browse/index.jsx";
import { Login } from "./pages/Login/index.jsx";
import { Cart } from "./pages/Cart/index.jsx";

import { Navbar } from "./components/Navbar.jsx";
import { NotFound } from "./pages/_404.jsx";
import "./style.css";

export function App() {
  return (
    <LocationProvider>
      <Navbar />
      <main>
        <Router>
          <Route path="/" component={Browse} />
          <Route path="/index.html" component={Browse} />
          <Route path="/login" component={Login} />
          <Route path="/cart" component={Cart} />
          <Route default component={NotFound} />
        </Router>
      </main>
    </LocationProvider>
  );
}

render(<App />, document.getElementById("app"));
