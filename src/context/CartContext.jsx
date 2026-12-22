import { createContext } from "preact";
import { useContext, useEffect, useMemo, useState } from "preact/hooks";

import {
  addToCart,
  fetchCart,
  removeFromCart,
  updateCartQuantity,
} from "../lib/cart";

import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyItemId, setBusyItemId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchCart()
      .then((rows) => {
        if (!cancelled) setItems(rows);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const byItemId = useMemo(() => {
    const map = {};
    for (const row of items) {
      map[row.item_id] = {
        cart_item_id: row.cart_item_id,
        quantity: row.quantity,
      };
    }
    return map;
  }, [items]);

  const totalCount = useMemo(
    () => items.reduce((sum, row) => sum + Number(row.quantity), 0),
    [items],
  );

  async function refresh() {
    if (!user) {
      setItems([]);
      return;
    }
    const rows = await fetchCart();
    setItems(rows);
  }

  async function increment(itemId) {
    if (!user) {
      openAuthModal();
      return;
    }

    setError(null);
    setBusyItemId(itemId);

    try {
      await addToCart(itemId, 1);
      await refresh();
      showToast("Successfully added to cart!");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyItemId(null);
    }
  }

  async function decrement(itemId) {
    const entry = byItemId[itemId];
    if (!user || !entry) return;

    setError(null);
    setBusyItemId(itemId);
    try {
      if (entry.quantity <= 1) {
        await removeFromCart(entry.cart_item_id);
      } else {
        await updateCartQuantity(entry.cart_item_id, entry.quantity - 1);
      }
      await refresh();
      showToast("Successfully removed from cart!");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyItemId(null);
    }
  }

  async function remove(cartItemId) {
    if (!user) return;
    setError(null);
    try {
      await removeFromCart(cartItemId);
      await refresh();
      showToast("Successfully removed from cart!");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <CartContext.Provider
      value={{
        items,
        byItemId,
        totalCount,
        loading,
        busyItemId,
        error,
        refresh,
        increment,
        decrement,
        remove,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
