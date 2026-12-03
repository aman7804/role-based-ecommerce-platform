import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function AuthPage({ mode }) {
  const isLogin = mode === "login";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      style={{ maxWidth: 320, margin: "48px auto", display: "grid", gap: 12 }}
    >
      <h2>{isLogin ? "Login" : "Register"}</h2>
      {!isLogin && (
        <input name="name" placeholder="Name" value={form.name} onChange={onChange} required />
      )}
      <input name="email" type="email" placeholder="Email" value={form.email} onChange={onChange} required />
      <input name="password" type="password" placeholder="Password" value={form.password} onChange={onChange} required />
      {error && <p style={{ color: "red" }}>{error}</p>}
      <button type="submit">{isLogin ? "Login" : "Register"}</button>
      <Link to={isLogin ? "/register" : "/login"}>
        {isLogin ? "Need an account? Register" : "Have an account? Login"}
      </Link>
    </form>
  );
}