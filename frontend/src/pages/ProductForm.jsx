import { useEffect, useId, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useToast } from "../context/store";

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { notify } = useToast();
  const formTitleId = useId();

  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
  });
  const [categories, setCategories] = useState([]);
  const [image, setImage] = useState(null);
  const [savedImageUrl, setSavedImageUrl] = useState("");
  const [objectUrl, setObjectUrl] = useState("");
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
      .then((p) => {
        setForm({
          name: p.name,
          description: p.description || "",
          price: String(p.price),
          category: p.category,
        });
        setSavedImageUrl(p.imageUrl || "");
      })
      .catch((e) => setError(e.message));
  }, [id, isEdit]);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files[0] || null;
    setImage(file);
    setObjectUrl(file ? URL.createObjectURL(file) : "");
  };

  const previewUrl = objectUrl || savedImageUrl;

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
      notify(isEdit ? "Product updated" : "Product created", "success");
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel form-card" style={{ inlineSize: "min(560px, 100%)" }}>
      <form onSubmit={onSubmit} aria-labelledby={formTitleId} className="stack">
        <div>
          <h1 id={formTitleId}>{isEdit ? "Edit Product" : "Add New Product"}</h1>
          <p className="page-subtitle">
            Images are uploaded directly to Cloudinary and linked to your product listing.
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <span aria-hidden="true">⚠</span>
            <span>{error}</span>
          </div>
        )}

        <div className="field">
          <label htmlFor="prod-name">Product name</label>
          <input
            id="prod-name"
            name="name"
            className="input"
            placeholder="Wireless Noise-Canceling Headphones"
            value={form.name}
            onChange={onChange}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="prod-desc">Description</label>
          <textarea
            id="prod-desc"
            name="description"
            className="textarea"
            placeholder="Key specs, condition, and what's in the box..."
            value={form.description}
            onChange={onChange}
          />
        </div>

        <div className="field">
          <label htmlFor="prod-price">Price (₹)</label>
          <input
            id="prod-price"
            name="price"
            type="number"
            min="0"
            step="0.01"
            className="input"
            placeholder="1499.00"
            value={form.price}
            onChange={onChange}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="prod-category">Category</label>
          <select
            id="prod-category"
            name="category"
            className="select"
            value={form.category}
            onChange={onChange}
            required
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="prod-image">
            Product image {isEdit && "(optional — leave empty to keep current)"}
          </label>
          <input
            id="prod-image"
            type="file"
            accept="image/*"
            className="input"
            required={!isEdit}
            onChange={handleFileChange}
          />
        </div>

        {previewUrl && (
          <img src={previewUrl} alt="Product preview" className="image-preview" />
        )}

        <div className="filter-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Uploading & Saving..." : isEdit ? "Save Changes" : "Publish Product"}
          </button>
          <Link to="/" className="btn btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
