import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "./api";
import { useAuth } from "./AuthContext";

const empty = { q: "", category: "", minPrice: "", maxPrice: "" };

export default function ProductList() {
  const { user } = useAuth();
  const [form, setForm] = useState(empty);
  const [filters, setFilters] = useState(empty);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/products/categories")
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v.trim()) params.set(k, v.trim());
    });
    setLoading(true);
    setError("");
    api(`/api/products?${params}`)
      .then(setProducts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [filters]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSearch = (e) => {
    e.preventDefault();
    setFilters(form);
  };

  const onReset = () => {
    setForm(empty);
    setFilters(empty);
  };

  // UI convenience only. The backend enforces this.
  const canManage = (p) =>
    user &&
    (user.role === "admin" ||
      (user.role === "salesperson" && p.seller?._id === user.id));

  const onDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await api(`/api/products/${id}`, { method: "DELETE" });
      setProducts((list) => list.filter((p) => p._id !== id));
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <form
        onSubmit={onSearch}
        style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}
      >
        <input name="q" placeholder="Search name" value={form.q} onChange={onChange} />
        <select name="category" value={form.category} onChange={onChange}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input name="minPrice" type="number" min="0" placeholder="Min price" value={form.minPrice} onChange={onChange} />
        <input name="maxPrice" type="number" min="0" placeholder="Max price" value={form.maxPrice} onChange={onChange} />
        <button type="submit">Search</button>
        <button type="button" onClick={onReset}>Reset</button>
      </form>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {loading && <p>Loading... (the first load can take up to a minute)</p>}
      {!loading && !error && products.length === 0 && <p>No products found.</p>}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
          gap: 16,
        }}
      >
        {products.map((p) => (
          <div
            key={p._id}
            style={{ border: "1px solid #ddd", borderRadius: 8, overflow: "hidden" }}
          >
            <img
              src={p.imageUrl}
              alt={p.name}
              style={{ width: "100%", height: 180, objectFit: "cover" }}
            />
            <div style={{ padding: 12 }}>
              <h3 style={{ margin: "0 0 4px" }}>{p.name}</h3>
              <p style={{ margin: "0 0 4px" }}>₹{p.price}</p>
              <small>{p.category}</small>
              {canManage(p) && (
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <Link to={`/products/${p._id}/edit`}>Edit</Link>
                  <button onClick={() => onDelete(p._id)}>Delete</button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}