import { useEffect, useState } from "react";
import { api } from "../utils/api";
import { AuthContext } from "./store";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      return;
    }
    let active = true;
    api("/api/auth/me")
      .then((d) => {
        if (active) setUser(d.user);
      })
      .catch(() => localStorage.removeItem("token"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const authenticateWith = async (path, body) => {
    const d = await api(path, { method: "POST", body });
    localStorage.setItem("token", d.token);
    setUser(d.user);
    return d.user;
  };

  const login = (email, password) =>
    authenticateWith("/api/auth/login", { email, password });

  const register = (name, email, password) =>
    authenticateWith("/api/auth/register", { name, email, password });

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
