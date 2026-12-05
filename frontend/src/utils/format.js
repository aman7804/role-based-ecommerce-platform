const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export function formatPrice(amount) {
  return priceFormatter.format(Number(amount) || 0);
}

export function formatDate(iso) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function formatRole(role) {
  if (role === "salesperson") return "Sales Person";
  if (role === "admin") return "Admin";
  return "User";
}
