import { useEffect, useState } from "react";
import { apiRequest } from "./api";
import { CartContext } from "./cartStore";

const emptyCart = { items: [], itemCount: 0, total: 0 };

function getCartId() {
  const savedId = localStorage.getItem("goodfood-cart-id");
  if (savedId) return savedId;

  const newId = window.crypto.randomUUID();
  localStorage.setItem("goodfood-cart-id", newId);
  return newId;
}

export function CartProvider({ children }) {
  const [cartId] = useState(getCartId);
  const [cart, setCart] = useState(emptyCart);
  const [cartError, setCartError] = useState("");
  const [isCartLoading, setIsCartLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest(`/api/cart/${cartId}`)
      .then((nextCart) => {
        if (active) setCart(nextCart);
      })
      .catch((error) => {
        if (active) setCartError(error.message);
      })
      .finally(() => {
        if (active) setIsCartLoading(false);
      });

    return () => {
      active = false;
    };
  }, [cartId]);

  async function addItem(productId, quantity = 1) {
    const nextCart = await apiRequest(`/api/cart/${cartId}/items`, {
      method: "POST",
      body: JSON.stringify({ productId, quantity }),
    });
    setCart(nextCart);
    setCartError("");
    return nextCart;
  }

  async function updateQuantity(productId, quantity) {
    const nextCart = await apiRequest(`/api/cart/${cartId}/items/${productId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    });
    setCart(nextCart);
    setCartError("");
    return nextCart;
  }

  async function removeItem(productId) {
    const nextCart = await apiRequest(`/api/cart/${cartId}/items/${productId}`, {
      method: "DELETE",
    });
    setCart(nextCart);
    setCartError("");
    return nextCart;
  }

  return (
    <CartContext.Provider value={{ cart, cartError, isCartLoading, addItem, updateQuantity, removeItem }}>
      {children}
    </CartContext.Provider>
  );
}