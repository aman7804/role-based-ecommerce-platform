const STATUS_STYLES = {
  paid: { tone: "accent", icon: "✓", label: "Paid" },
  shipped: { tone: "warning", icon: "→", label: "Shipped" },
  delivered: { tone: "success", icon: "★", label: "Delivered" },
  cancelled: { tone: "danger", icon: "✕", label: "Cancelled" },
  admin: { tone: "danger", icon: "◆", label: "Admin" },
  salesperson: { tone: "accent", icon: "▲", label: "Sales Person" },
  user: { tone: "neutral", icon: "●", label: "User" },
};

export default function StatusBadge({ value }) {
  const meta = STATUS_STYLES[value] || { tone: "neutral", icon: "•", label: value };
  return (
    <span className={`badge badge-${meta.tone}`}>
      <span aria-hidden="true">{meta.icon}</span>
      <span>{meta.label}</span>
    </span>
  );
}
