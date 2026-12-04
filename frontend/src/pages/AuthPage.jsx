import { useId, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth, useToast } from "../context/store";

export default function AuthPage({ mode }) {
  const isLogin = mode === "login";
  const { login, register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const formTitleId = useId();

  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = isLogin
        ? await login(form.email, form.password)
        : await register(form.name, form.email, form.password);
      notify(`Welcome, ${user.name}!`, "success");
      if (user.role === "admin") navigate("/admin");
      else if (user.role === "salesperson") navigate("/seller");
      else navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="panel form-card">
      <form onSubmit={onSubmit} aria-labelledby={formTitleId} className="stack">
        <div>
          <h1 id={formTitleId}>{isLogin ? "Sign in to RoleMart" : "Create an account"}</h1>
          <p className="page-subtitle">
            {isLogin
              ? "Access your storefront, wishlist, cart, or role dashboard."
              : "Register as a buyer to shop, save items, and track orders."}
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <span aria-hidden="true">⚠</span>
            <span>{error}</span>
          </div>
        )}

        {!isLogin && (
          <div className="field">
            <label htmlFor="auth-name">Full name</label>
            <input
              id="auth-name"
              name="name"
              type="text"
              className="input"
              autoComplete="name"
              placeholder="Alex Rivera"
              value={form.name}
              onChange={onChange}
              required
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="auth-email">Email address</label>
          <input
            id="auth-email"
            name="email"
            type="email"
            className="input"
            autoComplete={isLogin ? "username" : "email"}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
            value={form.email}
            onChange={onChange}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="auth-password">Password</label>
          <div className="input-with-action">
            <input
              id="auth-password"
              name="password"
              type={showPassword ? "text" : "password"}
              className="input"
              autoComplete={isLogin ? "current-password" : "new-password"}
              minLength={6}
              placeholder={isLogin ? "Enter password" : "Minimum 6 characters"}
              value={form.password}
              onChange={onChange}
              required
            />
            <button
              type="button"
              className="input-action-btn"
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((s) => !s)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
        </button>

        <p className="field-hint">
          {isLogin ? "New to RoleMart? " : "Already have an account? "}
          <Link to={isLogin ? "/register" : "/login"}>
            {isLogin ? "Register here" : "Sign in"}
          </Link>
        </p>
      </form>
    </div>
  );
}
