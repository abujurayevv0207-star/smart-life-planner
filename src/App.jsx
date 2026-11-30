import { useState } from "react";
import { Menu, Plus } from "lucide-react";
import { useApp } from "./context/AppContext";
import Sidebar from "./components/Sidebar";
import TaskModal from "./components/TaskModal";
import { Toasts, ConfirmDialog } from "./components/Overlays";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Planner from "./pages/Planner";
import Calendar from "./pages/Calendar";
import Routine from "./pages/Routine";
import Statistics from "./pages/Statistics";
import Settings from "./pages/Settings";
import { NAV_ITEMS } from "./utils/constants";

const PAGES = {
  dashboard: Dashboard,
  tasks: Tasks,
  planner: Planner,
  calendar: Calendar,
  routine: Routine,
  statistics: Statistics,
  settings: Settings,
};

export default function App() {
  const { page, taskModal, openTaskModal } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const Page = PAGES[page] || Dashboard;
  const title = NAV_ITEMS.find((n) => n.id === page)?.label || "Dashboard";

  return (
    <div className="app">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="main">
        <header className="mobile-bar">
          <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Menyuni ochish">
            <Menu size={20} />
          </button>
          <span className="mobile-title">{title}</span>
          <button className="icon-btn primary-soft" onClick={() => openTaskModal()} aria-label="Yangi vazifa">
            <Plus size={20} />
          </button>
        </header>

        <main className="content" key={page}>
          <Page />
        </main>
      </div>

      {taskModal && <TaskModal key={taskModal.task?.id || JSON.stringify(taskModal.defaults || {})} />}
      <ConfirmDialog />
      <Toasts />
    </div>
  );
}
