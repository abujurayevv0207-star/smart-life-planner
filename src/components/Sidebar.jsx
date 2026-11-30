import { LayoutDashboard, ListTodo, Sparkles, CalendarDays, Repeat, BarChart3, Settings, X, Sun, Moon, Plus } from "lucide-react";
import { useApp } from "../context/AppContext";
import { NAV_ITEMS } from "../utils/constants";
import { todayKey } from "../utils/date";

const ICONS = {
  dashboard: LayoutDashboard,
  tasks: ListTodo,
  planner: Sparkles,
  calendar: CalendarDays,
  routine: Repeat,
  statistics: BarChart3,
  settings: Settings,
};

export default function Sidebar({ open, onClose }) {
  const { page, navigate, tasks, settings, updateSettings, openTaskModal } = useApp();
  const pending = tasks.filter((t) => t.status !== "done" && (!t.date || t.date <= todayKey())).length;
  const isDark =
    settings.theme === "dark" ||
    (settings.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  const go = (id) => {
    navigate(id);
    onClose();
  };

  return (
    <>
      <div className={`sidebar-backdrop ${open ? "show" : ""}`} onClick={onClose} />
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-logo"><CalendarDays size={18} /></div>
          <div>
            <div className="brand-name">Smart Life</div>
            <div className="brand-sub">Planner</div>
          </div>
          <button className="icon-btn sidebar-close" onClick={onClose} aria-label="Menyuni yopish">
            <X size={18} />
          </button>
        </div>

        <button className="btn primary block" onClick={() => { openTaskModal(); onClose(); }}>
          <Plus size={16} /> Yangi vazifa
        </button>

        <nav className="nav">
          {NAV_ITEMS.map((item) => {
            const Icon = ICONS[item.id];
            return (
              <button
                key={item.id}
                className={`nav-item ${page === item.id ? "active" : ""}`}
                onClick={() => go(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === "tasks" && pending > 0 && <span className="nav-count">{pending}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          <button
            className="theme-toggle"
            onClick={() => updateSettings({ theme: isDark ? "light" : "dark" })}
            aria-label="Mavzuni almashtirish"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
            {isDark ? "Yorug‘ rejim" : "Qorong‘i rejim"}
          </button>
          <div className="user-chip" onClick={() => go("settings")} role="button" tabIndex={0}>
            <div className="avatar">{(settings.name || "?").trim().charAt(0).toUpperCase()}</div>
            <div className="user-name">{settings.name}</div>
          </div>
        </div>
      </aside>
    </>
  );
}
