import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import AuthPage from "./AuthPage";
import Navbar from "./Navbar";
import ProductList from "./ProductList";
import ProductForm from "./ProductForm";

function RequireRole({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

const sellerRoles = ["admin", "salesperson"];

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<ProductList />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route
            path="/products/new"
            element={
              <RequireRole roles={sellerRoles}>
                <ProductForm />
              </RequireRole>
            }
          />
          <Route
            path="/products/:id/edit"
            element={
              <RequireRole roles={sellerRoles}>
                <ProductForm />
              </RequireRole>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
