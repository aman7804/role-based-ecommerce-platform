import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth, useToast } from "../context/store";
import { formatDate, formatPrice } from "../utils/format";
import StatusBadge from "../components/StatusBadge";

const ORDER_STATUSES = ["paid", "shipped", "delivered", "cancelled"];
const USER_ROLES = ["user", "salesperson", "admin"];

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    totalSales: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalUsers: 0,
    statusCounts: {},
  });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([api("/api/orders"), api("/api/users")])
      .then(([ordersRes, usersRes]) => {
        if (!active) return;
        setOrders(ordersRes.orders || []);
        setStats(
          ordersRes.stats || {
            totalSales: 0,
            totalOrders: 0,
            totalProducts: 0,
            totalUsers: 0,
            statusCounts: {},
          }
        );
        setUsers(usersRes || []);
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
  }, []);

  const handleStatusChange = async (orderId, status) => {
    setUpdatingId(orderId);
    try {
      const updated = await api(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        body: { status },
      });
      setOrders((list) => {
        const next = list.map((o) => (o._id === orderId ? updated : o));
        const totalSales = next
          .filter((o) => o.status !== "cancelled")
          .reduce((sum, o) => sum + o.totalAmount, 0);
        setStats((s) => ({
          ...s,
          totalSales: Math.round(totalSales * 100) / 100,
        }));
        return next;
      });
      notify(`Order updated to ${status}`, "success");
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setUpdatingId("");
    }
  };

  const handleRoleChange = async (userId, role) => {
    setUpdatingId(userId);
    try {
      const updated = await api(`/api/users/${userId}/role`, {
        method: "PATCH",
        body: { role },
      });
      setUsers((list) => list.map((u) => (u._id === userId ? updated : u)));
      notify(`Updated ${updated.name}'s role to ${role}`, "success");
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="page-subtitle">
            Monitor store sales, manage all customer orders, and control user roles.
          </p>
        </div>
        <div className="filter-actions">
          <Link to="/products/new" className="btn btn-primary">
            + Add Product
          </Link>
          <Link to="/" className="btn btn-secondary">
            Manage Products
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Sales (Active Orders)</span>
          <span className="stat-value">{formatPrice(stats.totalSales)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Orders</span>
          <span className="stat-value">{stats.totalOrders}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Products</span>
          <span className="stat-value">{stats.totalProducts}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Registered Users</span>
          <span className="stat-value">{stats.totalUsers}</span>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Admin sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "orders"}
          className={`btn btn-sm ${tab === "orders" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setTab("orders")}
        >
          All Orders ({orders.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "users"}
          className={`btn btn-sm ${tab === "users" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setTab("users")}
        >
          Users &amp; Roles ({users.length})
        </button>
      </div>

      {loading && <div className="panel">Loading admin dashboard...</div>}

      {!loading && tab === "orders" && (
        <>
          {orders.length === 0 ? (
            <div className="empty-state">
              <h2>No orders placed yet</h2>
              <p>Orders verified through Razorpay checkout will appear here.</p>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="admin-orders-caption"
              className="table-wrapper"
            >
              <table className="data-table">
                <caption id="admin-orders-caption">Customer Orders</caption>
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Update Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td data-label="Order ID" className="mono">
                        #{order._id.slice(-8).toUpperCase()}
                      </td>
                      <td data-label="Customer">
                        <div>
                          <strong>{order.user?.name || "Unknown"}</strong>
                        </div>
                        <div className="field-hint">{order.user?.email || "—"}</div>
                      </td>
                      <td data-label="Items">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="field-hint">
                            {item.quantity}× {item.name}
                          </div>
                        ))}
                      </td>
                      <td data-label="Total" className="price">
                        {formatPrice(order.totalAmount)}
                      </td>
                      <td data-label="Status">
                        <StatusBadge value={order.status} />
                      </td>
                      <td data-label="Update Status">
                        <select
                          aria-label={`Status for order ${order._id.slice(-8)}`}
                          className="select"
                          style={{ minBlockSize: 36, minInlineSize: 130 }}
                          value={order.status}
                          disabled={updatingId === order._id}
                          onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s.charAt(0).toUpperCase() + s.slice(1)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td data-label="Date">{formatDate(order.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {!loading && tab === "users" && (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="admin-users-caption"
          className="table-wrapper"
        >
          <table className="data-table">
            <caption id="admin-users-caption">Users &amp; Role Management</caption>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Current Role</th>
                <th>Change Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u._id === currentUser?.id;
                return (
                  <tr key={u._id}>
                    <td data-label="Name">
                      <strong>{u.name}</strong> {isSelf && "(You)"}
                    </td>
                    <td data-label="Email">{u.email}</td>
                    <td data-label="Current Role">
                      <StatusBadge value={u.role} />
                    </td>
                    <td data-label="Change Role">
                      <select
                        aria-label={`Role for ${u.name}`}
                        className="select"
                        style={{ minBlockSize: 36, minInlineSize: 140 }}
                        value={u.role}
                        disabled={isSelf || updatingId === u._id}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      >
                        {USER_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r === "salesperson"
                              ? "Sales Person"
                              : r.charAt(0).toUpperCase() + r.slice(1)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td data-label="Joined">{formatDate(u.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
