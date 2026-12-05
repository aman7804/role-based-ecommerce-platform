import { useCallback, useEffect, useState } from "react";
import { api } from "../utils/api";
import { ShopContext, useAuth } from "./store";

const emptyCart = { items: [], count: 0, total: 0 };

export function ShopProvider({ children }) {
  const { user } = useAuth();
  const isBuyer = user?.role === "user";
  const [cartState, setCartState] = useState(emptyCart);
  const [wishlistState, setWishlistState] = useState([]);

  const refreshShop = useCallback(async () => {
    if (!isBuyer) return;
    const [cartData, wishlistData] = await Promise.all([
      api("/api/cart").catch(() => emptyCart),
      api("/api/wishlist").catch(() => []),
    ]);
    setCartState(cartData);
    setWishlistState(wishlistData);
  }, [isBuyer]);

  useEffect(() => {
    if (!isBuyer) return;
    let active = true;
    Promise.all([
      api("/api/cart").catch(() => emptyCart),
      api("/api/wishlist").catch(() => []),
    ]).then(([cartData, wishlistData]) => {
      if (!active) return;
      setCartState(cartData);
      setWishlistState(wishlistData);
    });
    return () => {
      active = false;
    };
  }, [user?.id, isBuyer]);

  const cart = isBuyer ? cartState : emptyCart;
  const wishlist = isBuyer ? wishlistState : [];

  const addToCart = async (productId, quantity = 1) =>
    setCartState(await api("/api/cart", { method: "POST", body: { productId, quantity } }));

  const updateQty = async (productId, quantity) =>
    setCartState(
      await api(`/api/cart/${productId}`, { method: "PUT", body: { quantity } })
    );

  const removeFromCart = async (productId) =>
    setCartState(await api(`/api/cart/${productId}`, { method: "DELETE" }));

  const clearCart = () => setCartState(emptyCart);

  const inWishlist = (id) => wishlist.some((p) => p._id === id);

  const toggleWishlist = async (productId) =>
    setWishlistState(
      await api(`/api/wishlist/${productId}`, {
        method: inWishlist(productId) ? "DELETE" : "POST",
      })
    );

  return (
    <ShopContext.Provider
      value={{
        cart,
        wishlist,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        refreshShop,
        toggleWishlist,
        inWishlist,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
}
