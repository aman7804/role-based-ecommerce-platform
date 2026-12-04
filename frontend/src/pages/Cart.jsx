import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, useShop, useToast } from "../context/store";
import { api } from "../utils/api";
import { formatPrice } from "../utils/format";
import { loadRazorpaySdk } from "../utils/razorpay";

export default function Cart() {
  const { user } = useAuth();
  const { cart, updateQty, removeFromCart, clearCart } = useShop();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  const run = async (fn) => {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleCheckout = async () => {
    setError("");
    setCheckingOut(true);
    try {
      const [RazorpayCtor, checkout] = await Promise.all([
        loadRazorpaySdk(),
        api("/api/orders/checkout", { method: "POST" }),
      ]);

      const rzp = new RazorpayCtor({
        key: checkout.keyId,
        amount: checkout.amount,
        currency: checkout.currency,
        name: "RoleMart",
        description: `Order Payment (${cart.count} items)`,
        order_id: checkout.razorpayOrderId,
        prefill: {
          name: user?.name || "",
          email: user?.email || "",
        },
        theme: { color: "#4f46e5" },
        modal: {
          ondismiss: () => setCheckingOut(false),
        },
        handler: async (response) => {
          try {
            await api("/api/orders/verify", {
              method: "POST",
              body: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
            });
            clearCart();
            notify("Payment verified and order placed!", "success");
            navigate("/orders");
          } catch (err) {
            setError(err.message);
            notify(err.message, "error");
          } finally {
            setCheckingOut(false);
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        setError(resp.error?.description || "Payment failed. Please try again.");
        setCheckingOut(false);
      });

      rzp.open();
    } catch (err) {
      setError(err.message);
      setCheckingOut(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Shopping Cart</h1>
          <p className="page-subtitle">
            {cart.count} {cart.count === 1 ? "item" : "items"} ready for checkout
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

      {cart.items.length === 0 ? (
        <div className="empty-state">
          <h2>Your cart is empty</h2>
          <p>Explore the catalog and add products to your cart to begin checkout.</p>
          <Link to="/" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="panel" aria-label="Cart items">
            {cart.items.map(({ product, quantity }) => (
              <div key={product._id} className="cart-item">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="cart-thumb"
                />
                <div style={{ flex: "1 1 180px", minInlineSize: 0 }}>
                  <h3>{product.name}</h3>
                  <div className="field-hint">{product.category}</div>
                  <div className="price">{formatPrice(product.price)}</div>
                </div>

                <div className="qty-stepper" aria-label={`Quantity for ${product.name}`}>
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1 || checkingOut}
                    onClick={() => run(() => updateQty(product._id, quantity - 1))}
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= 99 || checkingOut}
                    onClick={() => run(() => updateQty(product._id, quantity + 1))}
                  >
                    +
                  </button>
                </div>

                <div className="price" style={{ minInlineSize: "5.5rem", textAlign: "end" }}>
                  {formatPrice(product.price * quantity)}
                </div>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={checkingOut}
                  onClick={() => run(() => removeFromCart(product._id))}
                >
                  Remove
                </button>
              </div>
            ))}
          </section>

          <aside className="panel stack" aria-label="Order summary">
            <h2>Order Summary</h2>
            <div>
              <div className="summary-row">
                <span>Items ({cart.count})</span>
                <span className="price">{formatPrice(cart.total)}</span>
              </div>
              <div className="summary-row">
                <span>Delivery</span>
                <span className="badge badge-success">Free</span>
              </div>
              <div className="summary-row summary-total">
                <span>Total</span>
                <span className="price">{formatPrice(cart.total)}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={checkingOut}
              onClick={handleCheckout}
            >
              {checkingOut
                ? "Opening Razorpay..."
                : `Pay ${formatPrice(cart.total)} with Razorpay`}
            </button>

            <p className="field-hint">
              Razorpay Test Mode: payment signature is verified on the backend before your order is recorded.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
