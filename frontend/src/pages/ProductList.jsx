import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth, useShop, useToast } from "../context/store";
import ProductCard from "../components/ProductCard";
import ProductDetailDialog from "../components/ProductDetailDialog";
import ConfirmDialog from "../components/ConfirmDialog";

const EMPTY_FILTERS = {
  q: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  sort: "newest",
};

export default function ProductList() {
  const { user } = useAuth();
  const { addToCart, toggleWishlist, inWishlist } = useShop();
  const { notify } = useToast();

  const isBuyer = user?.role === "user";
  const isGuest = !user;
  const canSell = user && ["admin", "salesperson"].includes(user.role);

  const [form, setForm] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api("/api/products/categories")
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (typeof v === "string" && v.trim()) params.set(k, v.trim());
    });
    api(`/api/products?${params}`)
      .then((data) => {
        if (active) {
          setProducts(data);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSearch = (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setFilters(form);
  };

  const onReset = () => {
    setForm(EMPTY_FILTERS);
    setLoading(true);
    setError("");
    setFilters(EMPTY_FILTERS);
  };

  // UI convenience only; backend enforces ownership and role rules.
  const canManage = (p) =>
    Boolean(
      user &&
        (user.role === "admin" ||
          (user.role === "salesperson" && p.seller?._id === user.id))
    );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`/api/products/${deleteTarget._id}`, { method: "DELETE" });
      setProducts((list) => list.filter((p) => p._id !== deleteTarget._id));
      if (selectedProduct?._id === deleteTarget._id) setSelectedProduct(null);
      notify(`Deleted "${deleteTarget.name}"`, "success");
      setDeleteTarget(null);
    } catch (e) {
      setError(e.message);
      notify(e.message, "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleAdd = async (id) => {
    try {
      await addToCart(id, 1);
      notify("Added to cart", "success");
    } catch (e) {
      notify(e.message, "error");
    }
  };

  const handleWish = async (id) => {
    const wasIn = inWishlist(id);
    try {
      await toggleWishlist(id);
      notify(wasIn ? "Removed from wishlist" : "Saved to wishlist", "success");
    } catch (e) {
      notify(e.message, "error");
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Product Catalog</h1>
          <p className="page-subtitle">
            Browse curated items across categories with live search and role-based controls.
          </p>
        </div>
        {canSell && (
          <Link to="/products/new" className="btn btn-primary">
            + Add Product
          </Link>
        )}
      </div>

      <section className="filter-bar" aria-label="Search and filter products">
        <search>
          <form onSubmit={onSearch} className="filter-form">
            <div className="field">
              <label htmlFor="filter-q">Keyword</label>
              <input
                id="filter-q"
                name="q"
                type="search"
                className="input"
                placeholder="Search name or description..."
                value={form.q}
                onChange={onChange}
              />
            </div>

            <div className="field">
              <label htmlFor="filter-category">Category</label>
              <select
                id="filter-category"
                name="category"
                className="select"
                value={form.category}
                onChange={onChange}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="filter-min">Min Price (₹)</label>
              <input
                id="filter-min"
                name="minPrice"
                type="number"
                min="0"
                step="1"
                className="input"
                placeholder="0"
                value={form.minPrice}
                onChange={onChange}
              />
            </div>

            <div className="field">
              <label htmlFor="filter-max">Max Price (₹)</label>
              <input
                id="filter-max"
                name="maxPrice"
                type="number"
                min="0"
                step="1"
                className="input"
                placeholder="Any"
                value={form.maxPrice}
                onChange={onChange}
              />
            </div>

            <div className="field">
              <label htmlFor="filter-sort">Sort by</label>
              <select
                id="filter-sort"
                name="sort"
                className="select"
                value={form.sort}
                onChange={onChange}
              >
                <option value="newest">Newest first</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>

            <div className="filter-actions">
              <button type="submit" className="btn btn-primary">
                Apply
              </button>
              <button type="button" className="btn btn-secondary" onClick={onReset}>
                Reset
              </button>
            </div>
          </form>
        </search>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="panel" role="status" aria-live="polite">
          Loading products... (initial cold start on free hosting may take up to a minute)
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="empty-state">
          <h2>No products match your filters</h2>
          <p>Try clearing your search terms or adjusting the price range.</p>
          <button type="button" className="btn btn-secondary" onClick={onReset}>
            Clear all filters
          </button>
        </div>
      )}

      {!loading && products.length > 0 && (
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard
              key={p._id}
              product={p}
              isBuyer={isBuyer}
              isGuest={isGuest}
              canManage={canManage(p)}
              inWishlist={inWishlist(p._id)}
              onInspect={setSelectedProduct}
              onAddToCart={handleAdd}
              onToggleWishlist={handleWish}
              onRequestDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <ProductDetailDialog
        product={selectedProduct}
        isBuyer={isBuyer}
        isGuest={isGuest}
        inWishlist={selectedProduct ? inWishlist(selectedProduct._id) : false}
        canManage={selectedProduct ? canManage(selectedProduct) : false}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAdd}
        onToggleWishlist={handleWish}
        onDelete={(prod) => setDeleteTarget(prod)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}"?`
            : ""
        }
        confirmLabel="Delete product"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
