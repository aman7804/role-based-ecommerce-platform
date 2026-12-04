import { Link } from "react-router-dom";
import { formatPrice } from "../utils/format";

export default function ProductCard({
  product,
  isBuyer,
  isGuest,
  canManage,
  inWishlist,
  onInspect,
  onAddToCart,
  onToggleWishlist,
  onRequestDelete,
}) {
  return (
    <article className="product-card">
      <img src={product.imageUrl} alt={product.name} loading="lazy" />

      <div className="product-card-header">
        <div className="product-card-meta">
          <span className="category-tag">{product.category}</span>
          <span className="price">{formatPrice(product.price)}</span>
        </div>
        <button
          type="button"
          className="product-title-btn"
          onClick={() => onInspect(product)}
        >
          {product.name}
        </button>
      </div>

      <div className="product-card-content">
        {product.description && (
          <p className="product-description">{product.description}</p>
        )}
        {product.seller?.name && (
          <p className="product-seller">Seller: {product.seller.name}</p>
        )}
      </div>

      <footer className="product-card-footer">
        {isBuyer && (
          <>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onAddToCart(product._id)}
            >
              Add to Cart
            </button>
            <button
              type="button"
              className={`btn btn-sm ${inWishlist ? "btn-icon-active" : "btn-secondary"}`}
              aria-pressed={inWishlist}
              aria-label={inWishlist ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
              onClick={() => onToggleWishlist(product._id)}
            >
              {inWishlist ? "♥" : "♡"}
            </button>
          </>
        )}

        {isGuest && (
          <Link to="/login" className="btn btn-secondary btn-sm">
            Login to Buy
          </Link>
        )}

        {canManage && (
          <>
            <Link to={`/products/${product._id}/edit`} className="btn btn-secondary btn-sm">
              Edit
            </Link>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onRequestDelete(product)}
            >
              Delete
            </button>
          </>
        )}
      </footer>
    </article>
  );
}
