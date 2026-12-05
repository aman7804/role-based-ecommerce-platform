import { useState } from "react";
import { Link } from "react-router-dom";
import { useShop, useToast } from "../context/store";
import { formatPrice } from "../utils/format";

export default function Wishlist() {
  const { wishlist, toggleWishlist, addToCart } = useShop();
  const { notify } = useToast();
  const [error, setError] = useState("");

  const handleAddToCart = async (product) => {
    setError("");
    try {
      await addToCart(product._id, 1);
      notify(`Added "${product.name}" to cart`, "success");
    } catch (e) {
      setError(e.message);
    }
  };

  const handleRemove = async (product) => {
    setError("");
    try {
      await toggleWishlist(product._id);
      notify(`Removed "${product.name}" from wishlist`, "success");
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Wishlist</h1>
          <p className="page-subtitle">
            {wishlist.length} {wishlist.length === 1 ? "saved item" : "saved items"}
          </p>
        </div>
        <Link to="/" className="btn btn-secondary">
          Continue Shopping
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </div>
      )}

      {wishlist.length === 0 ? (
        <div className="empty-state">
          <h2>Your wishlist is empty</h2>
          <p>Tap the heart icon on any product in the catalog to save it for later.</p>
          <Link to="/" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {wishlist.map((p) => (
            <article key={p._id} className="product-card">
              <img src={p.imageUrl} alt={p.name} loading="lazy" />
              <div className="product-card-header">
                <div className="product-card-meta">
                  <span className="category-tag">{p.category}</span>
                  <span className="price">{formatPrice(p.price)}</span>
                </div>
                <h3>{p.name}</h3>
              </div>
              <div className="product-card-content">
                {p.description && <p className="product-description">{p.description}</p>}
              </div>
              <footer className="product-card-footer">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleAddToCart(p)}
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleRemove(p)}
                >
                  Remove
                </button>
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
