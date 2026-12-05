import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth, useToast } from "../context/store";
import { formatDate, formatPrice } from "../utils/format";
import StatusBadge from "../components/StatusBadge";
import ConfirmDialog from "../components/ConfirmDialog";

export default function SalesDashboard() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState("orders");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    Promise.all([
      api(`/api/products?seller=${encodeURIComponent(user.id)}`),
      api("/api/orders/sales"),
    ])
      .then(([prodData, orderData]) => {
        if (!active) return;
        setProducts(prodData);
        setOrders(orderData);
        setError("");
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + (o.sellerSubtotal || 0), 0);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`/api/products/${deleteTarget._id}`, { method: "DELETE" });
      setProducts((list) => list.filter((p) => p._id !== deleteTarget._id));
      notify(`Deleted "${deleteTarget.name}"`, "success");
      setDeleteTarget(null);
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Seller Dashboard</h1>
          <p className="page-subtitle">
            Manage your own catalog listings and track customer orders containing your products.
          </p>
        </div>
        <Link to="/products/new" className="btn btn-primary">
          + Add Product
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">My Products</span>
          <span className="stat-value">{products.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Orders with My Products</span>
          <span className="stat-value">{orders.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">My Sales Revenue</span>
          <span className="stat-value">{formatPrice(totalRevenue)}</span>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Seller dashboard sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "orders"}
          className={`btn btn-sm ${tab === "orders" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setTab("orders")}
        >
          Customer Orders ({orders.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "products"}
          className={`btn btn-sm ${tab === "products" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setTab("products")}
        >
          My Products ({products.length})
        </button>
      </div>

      {loading && <div className="panel">Loading seller data...</div>}

      {!loading && tab === "orders" && (
        <>
          {orders.length === 0 ? (
            <div className="empty-state">
              <h2>No orders yet</h2>
              <p>Orders containing your products will show up here once customers check out.</p>
            </div>
          ) : (
            <div className="order-list">
              {orders.map((order) => (
                <article key={order._id} className="order-card">
                  <header className="order-card-header">
                    <div>
                      <strong>Order #{order._id.slice(-8).toUpperCase()}</strong>
                      <div className="field-hint">
                        Buyer: {order.user?.name || "Customer"} ({order.user?.email || "—"}) ·{" "}
                        {formatDate(order.createdAt)}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <StatusBadge value={order.status} />
                      <span className="price">
                        Your Share: {formatPrice(order.sellerSubtotal)}
                      </span>
                    </div>
                  </header>

                  <div className="order-card-items">
                    {order.sellerItems.map((item, idx) => (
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
                          <strong>{item.name}</strong>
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
        </>
      )}

      {!loading && tab === "products" && (
        <>
          {products.length === 0 ? (
            <div className="empty-state">
              <h2>No products listed yet</h2>
              <p>Publish your first product with a Cloudinary image to start selling.</p>
              <Link to="/products/new" className="btn btn-primary">
                + Add Product
              </Link>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="seller-products-caption"
              className="table-wrapper"
            >
              <table className="data-table">
                <caption id="seller-products-caption">My Listed Products</caption>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td data-label="Product">
                        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="order-item-thumb"
                          />
                          <strong>{p.name}</strong>
                        </div>
                      </td>
                      <td data-label="Category">
                        <span className="category-tag">{p.category}</span>
                      </td>
                      <td data-label="Price" className="price">
                        {formatPrice(p.price)}
                      </td>
                      <td data-label="Created">{formatDate(p.createdAt)}</td>
                      <td data-label="Actions">
                        <div className="filter-actions">
                          <Link
                            to={`/products/${p._id}/edit`}
                            className="btn btn-secondary btn-sm"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setDeleteTarget(p)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}"?`
            : ""
        }
        confirmLabel="Delete product"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
