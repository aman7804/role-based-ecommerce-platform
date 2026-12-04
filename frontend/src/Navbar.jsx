import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const canSell = user && ["admin", "salesperson"].includes(user.role);

  return (
    <nav
      style={{
        display: "flex",
        gap: 16,
        alignItems: "center",
        padding: "12px 24px",
        borderBottom: "1px solid #ddd",
        flexWrap: "wrap",
      }}
    >
      <Link to="/">
        <strong>Shop</strong>
      </Link>
      {canSell && <Link to="/products/new">Add Product</Link>}
      <span style={{ marginLeft: "auto" }} />
      {user ? (
        <>
          <span>
            {user.name} ({user.role})
          </span>
          <button
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            Logout
          </button>
        </>
      ) : (
        <>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </>
      )}
    </nav>
  );
}