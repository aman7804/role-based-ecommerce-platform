import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ShopProvider } from "./context/ShopContext";
import { ToastProvider } from "./context/ToastContext";
import Navbar from "./components/Navbar";
import RequireRole from "./components/ProtectedRoute";
import AuthPage from "./pages/AuthPage";
import ProductList from "./pages/ProductList";
import ProductForm from "./pages/ProductForm";
import Cart from "./pages/Cart";
import Wishlist from "./pages/WishList";
import OrdersPage from "./pages/OrdersPage";
import SalesDashboard from "./pages/SalesDashboard";
import AdminDashboard from "./pages/AdminDashboard";

const SELLER_ROLES = ["admin", "salesperson"];
const BUYER_ROLES = ["user"];
const ADMIN_ROLES = ["admin"];

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ShopProvider>
          <BrowserRouter>
            <div className="app-shell">
              <Navbar />
              <main className="main-container">
                <Routes>
                  <Route path="/" element={<ProductList />} />
                  <Route path="/login" element={<AuthPage mode="login" />} />
                  <Route path="/register" element={<AuthPage mode="register" />} />

                  <Route
                    path="/products/new"
                    element={
                      <RequireRole roles={SELLER_ROLES}>
                        <ProductForm />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="/products/:id/edit"
                    element={
                      <RequireRole roles={SELLER_ROLES}>
                        <ProductForm />
                      </RequireRole>
                    }
                  />

                  <Route
                    path="/cart"
                    element={
                      <RequireRole roles={BUYER_ROLES}>
                        <Cart />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="/wishlist"
                    element={
                      <RequireRole roles={BUYER_ROLES}>
                        <Wishlist />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="/orders"
                    element={
                      <RequireRole roles={BUYER_ROLES}>
                        <OrdersPage />
                      </RequireRole>
                    }
                  />

                  <Route
                    path="/seller"
                    element={
                      <RequireRole roles={SELLER_ROLES}>
                        <SalesDashboard />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <RequireRole roles={ADMIN_ROLES}>
                        <AdminDashboard />
                      </RequireRole>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
          </BrowserRouter>
        </ShopProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
