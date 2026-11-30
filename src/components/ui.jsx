// Kichik, qayta ishlatiladigan UI bo‘laklari
import { Flag, Utensils, Coffee, Bed, Repeat, Lock } from "lucide-react";
import { categoryById, priorityById, statusById } from "../utils/constants";

export function CategoryTag({ id }) {
  const c = categoryById(id);
  return (
    <span className="tag">
      <span className="dot" style={{ background: c.color }} />
      {c.label}
    </span>
  );
}

export function PriorityBadge({ id }) {
  const p = priorityById(id);
  return (
    <span className={`badge priority-${p.id}`}>
      <Flag size={12} />
      {p.label}
    </span>
  );
}

export function StatusBadge({ id }) {
  const s = statusById(id);
  return <span className={`badge status-${s.id}`}>{s.label}</span>;
}

export function RoutineIcon({ type, size = 16 }) {
  if (type === "meal") return <Utensils size={size} />;
  if (type === "rest") return <Coffee size={size} />;
  if (type === "sleep") return <Bed size={size} />;
  if (type === "fixed") return <Lock size={size} />;
  return <Repeat size={size} />;
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="empty">
      {Icon && (
        <div className="empty-icon">
          <Icon size={26} />
        </div>
      )}
      <h4>{title}</h4>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

export function Field({ label, error, hint, children, full }) {
  return (
    <div className={`field ${full ? "full" : ""} ${error ? "has-error" : ""}`} role="group" aria-label={label}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error" role="alert">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          className={value === o.id ? "active" : ""}
          onClick={() => onChange(o.id)}
        >
          {o.icon && <o.icon size={15} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}
