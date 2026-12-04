import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "./api";

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
  });
  const [categories, setCategories] = useState([]);
  const [image, setImage] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/api/products/categories")
      .then(setCategories)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api(`/api/products/${id}`)
      .then((p) =>
        setForm({
          name: p.name,
          description: p.description || "",
          price: String(p.price),
          category: p.category,
        })
      )
      .catch((e) => setError(e.message));
  }, [id, isEdit]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (image) fd.append("image", image);
      await api(isEdit ? `/api/products/${id}` : "/api/products", {
        method: isEdit ? "PUT" : "POST",
        body: fd,
      });
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      style={{ maxWidth: 400, margin: "32px auto", display: "grid", gap: 12, padding: "0 16px" }}
    >
      <h2>{isEdit ? "Edit Product" : "Add Product"}</h2>
      <input name="name" placeholder="Name" value={form.name} onChange={onChange} required />
      <textarea name="description" placeholder="Description" value={form.description} onChange={onChange} />
      <input name="price" type="number" min="0" step="0.01" placeholder="Price" value={form.price} onChange={onChange} required />
      <select name="category" value={form.category} onChange={onChange} required>
        <option value="">Select category</option>
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <label>
        Image {isEdit && "(leave empty to keep current)"}
        <input
          type="file"
          accept="image/*"
          required={!isEdit}
          onChange={(e) => setImage(e.target.files[0] || null)}
        />
      </label>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save"}
      </button>
    </form>
  );
}