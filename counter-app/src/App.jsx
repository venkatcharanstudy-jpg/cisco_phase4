
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Home from "./components/Home";
import Food from "./components/Food";
import Login from "./components/Login";
import Signup from "./components/Signup";
import Cart from "./components/Cart";
import { CartProvider } from "./CartContext";
import { AuthProvider } from "./AuthContext";

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <div className="app-background">
            <div className="app-shell">

              <Navbar />

              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/food/:category" element={<Food />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
              </Routes>

              <footer className="footer">
                <h3>GoodFood</h3>
                <p>Fresh Food. Fast Delivery. Happy Moments.</p>
                <p>© 2026 GoodFood. All Rights Reserved.</p>
              </footer>

            </div>
          </div>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
