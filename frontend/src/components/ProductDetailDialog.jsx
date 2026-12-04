import { useEffect, useId, useRef } from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "../utils/format";

export default function ProductDetailDialog({
  product,
  isBuyer,
  isGuest,
  inWishlist,
  canManage,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onDelete,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (product && !dialog.open) {
      dialog.showModal();
    } else if (!product && dialog.open) {
      dialog.close();
    }
  }, [product]);

  const handleBackdropClick = (e) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    const clickedOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (clickedOutside) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={titleId}
      closedby="any"
      onCancel={onClose}
      onClick={handleBackdropClick}
    >
      {product && (
        <>
          <div className="modal-header">
            <h2 id={titleId}>{product.name}</h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label="Close product details"
              onClick={onClose}
            >
              ✕
            </button>
          </div>
          <div className="modal-body stack">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="image-preview"
              style={{ maxBlockSize: 300 }}
            />
            <div className="product-card-meta">
              <span className="category-tag">{product.category}</span>
              <span className="price" style={{ fontSize: "1.25rem" }}>
                {formatPrice(product.price)}
              </span>
            </div>
            <p>{product.description || "No description provided for this item."}</p>
            {product.seller?.name && (
              <p className="product-seller">Sold by {product.seller.name}</p>
            )}
          </div>
          <div className="modal-footer">
            {isBuyer && (
              <>
                <button
                  type="button"
                  className={`btn ${inWishlist ? "btn-icon-active" : "btn-secondary"}`}
                  aria-pressed={inWishlist}
                  onClick={() => onToggleWishlist(product._id)}
                >
                  {inWishlist ? "♥ Saved" : "♡ Wishlist"}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onAddToCart(product._id)}
                >
                  Add to Cart
                </button>
              </>
            )}
            {isGuest && (
              <Link to="/login" className="btn btn-primary" onClick={onClose}>
                Login to Purchase
              </Link>
            )}
            {canManage && (
              <>
                <Link
                  to={`/products/${product._id}/edit`}
                  className="btn btn-secondary"
                  onClick={onClose}
                >
                  Edit
                </Link>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => onDelete(product)}
                >
                  Delete
                </button>
              </>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
