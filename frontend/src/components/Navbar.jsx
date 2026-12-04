import { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth, useShop } from "../context/store";
import { formatRole } from "../utils/format";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart, wishlist } = useShop();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const canSell = user && ["admin", "salesperson"].includes(user.role);
  const isBuyer = user?.role === "user";
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand-link" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>RoleMart</span>
        </Link>

        <button
          type="button"
          className="btn btn-secondary btn-sm nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>

        <nav
          id="primary-navigation"
          aria-label="Primary"
          className={`site-nav ${menuOpen ? "is-open" : ""}`}
        >
          <div className="nav-links">
            <NavLink to="/" end className="nav-link" onClick={closeMenu}>
              Shop
            </NavLink>

            {canSell && (
              <NavLink to="/products/new" className="nav-link" onClick={closeMenu}>
                + Add Product
              </NavLink>
            )}

            {user?.role === "salesperson" && (
              <NavLink to="/seller" className="nav-link" onClick={closeMenu}>
                Seller Dashboard
              </NavLink>
            )}

            {user?.role === "admin" && (
              <NavLink to="/admin" className="nav-link" onClick={closeMenu}>
                Admin Dashboard
              </NavLink>
            )}

            {isBuyer && (
              <>
                <NavLink to="/wishlist" className="nav-link" onClick={closeMenu}>
                  Wishlist
                  {wishlist.length > 0 && (
                    <span className="count-pill" aria-label={`${wishlist.length} items`}>
                      {wishlist.length}
                    </span>
                  )}
                </NavLink>
                <NavLink to="/cart" className="nav-link" onClick={closeMenu}>
                  Cart
                  {cart.count > 0 && (
                    <span className="count-pill" aria-label={`${cart.count} items`}>
                      {cart.count}
                    </span>
                  )}
                </NavLink>
                <NavLink to="/orders" className="nav-link" onClick={closeMenu}>
                  My Orders
                </NavLink>
              </>
            )}
          </div>

          <div className="nav-actions">
            {user ? (
              <>
                <div className="user-chip">
                  <span>{user.name}</span>
                  <span className="badge badge-accent">{formatRole(user.role)}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    logout();
                    closeMenu();
                    navigate("/");
                  }}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="btn btn-ghost btn-sm" onClick={closeMenu}>
                  Login
                </NavLink>
                <NavLink to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                  Register
                </NavLink>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
