import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";
import { formatDate, formatPrice } from "../utils/format";
import StatusBadge from "../components/StatusBadge";

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/orders/my")
      .then(setOrders)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Orders</h1>
          <p className="page-subtitle">
            Track your past purchases and verified Razorpay transactions.
          </p>
        </div>
        <Link to="/" className="btn btn-secondary">
          Shop More
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </div>
      )}

      {loading && <div className="panel">Loading your orders...</div>}

      {!loading && !error && orders.length === 0 && (
        <div className="empty-state">
          <h2>No orders yet</h2>
          <p>Once you complete checkout, your confirmed orders will appear here.</p>
          <Link to="/" className="btn btn-primary">
            Start Shopping
          </Link>
        </div>
      )}

      {!loading && orders.length > 0 && (
        <div className="order-list">
          {orders.map((order) => (
            <article key={order._id} className="order-card">
              <header className="order-card-header">
                <div>
                  <strong>Order #{order._id.slice(-8).toUpperCase()}</strong>
                  <div className="field-hint">{formatDate(order.createdAt)}</div>
                </div>
                <div className="field-hint mono">
                  Payment: {order.razorpayPaymentId}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <StatusBadge value={order.status} />
                  <span className="price" style={{ fontSize: "1.05rem" }}>
                    {formatPrice(order.totalAmount)}
                  </span>
                </div>
              </header>

              <div className="order-card-items">
                {order.items.map((item, idx) => (
                  <div key={`${order._id}-${idx}`} className="order-item-row">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="order-item-thumb"
                      />
                    ) : (
                      <div className="order-item-thumb" aria-hidden="true" />
                    )}
                    <div style={{ flex: 1 }}>
                      <div>
                        <strong>{item.name}</strong>
                      </div>
                      <div className="field-hint">
                        Qty: {item.quantity} × {formatPrice(item.price)}
                      </div>
                    </div>
                    <div className="price">
                      {formatPrice(item.price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
