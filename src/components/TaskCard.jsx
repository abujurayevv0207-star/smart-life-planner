// Bitta vazifa kartochkasi (ro‘yxatlarda ishlatiladi)
import { Check, Clock, CalendarDays, Pencil, Trash2, AlertTriangle, Lock } from "lucide-react";
import { useApp } from "../context/AppContext";
import { CategoryTag, PriorityBadge } from "./ui";
import { formatDuration, formatShort, fromMin, relativeDay, todayKey } from "../utils/date";

export default function TaskCard({ task, compact = false }) {
  const { toggleDone, openTaskModal, deleteTask, confirm, toast } = useApp();
  const done = task.status === "done";
  const overdue = !done && task.deadline && task.deadline < todayKey();

  const onDelete = async () => {
    const ok = await confirm({
      title: "Vazifani o‘chirish",
      message: `“${task.title}” vazifasi butunlay o‘chiriladi. Davom etasizmi?`,
      confirmText: "O‘chirish",
      danger: true,
    });
    if (ok) {
      deleteTask(task.id);
      toast("Vazifa o‘chirildi", "info");
    }
  };

  const onToggle = () => {
    toggleDone(task.id);
    toast(done ? "Vazifa qayta faollashtirildi" : "Ajoyib! Vazifa bajarildi 🎉", done ? "info" : "success");
  };

  return (
    <div className={`task-card ${done ? "is-done" : ""} ${overdue ? "is-overdue" : ""} prio-edge-${task.priority}`}>
      <button
        className={`check ${done ? "checked" : ""}`}
        onClick={onToggle}
        aria-label={done ? "Bajarilmagan deb belgilash" : "Bajarildi deb belgilash"}
        title={done ? "Bajarilmagan deb belgilash" : "Bajarildi deb belgilash"}
      >
        {done && <Check size={14} strokeWidth={3} />}
      </button>

      <div className="task-main" onClick={() => openTaskModal({ task })} role="button" tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && openTaskModal({ task })}>
        <div className="task-title">{task.title}</div>
        {!compact && task.description && <div className="task-desc">{task.description}</div>}
        <div className="task-meta">
          <CategoryTag id={task.category} />
          <PriorityBadge id={task.priority} />
          {task.status === "in_progress" && <span className="badge status-in_progress">Jarayonda</span>}
          <span className="meta-item"><Clock size={13} />{formatDuration(task.duration)}</span>
          {task.schedule && (
            <span className="meta-item">
              {task.schedule.locked ? <Lock size={12} /> : <CalendarDays size={13} />}
              {formatShort(task.schedule.date)}, {fromMin(task.schedule.start)}–{fromMin(task.schedule.end)}
            </span>
          )}
          {task.deadline && (
            <span className={`meta-item ${overdue ? "danger-text" : ""}`}>
              {overdue && <AlertTriangle size={13} />}
              Deadline: {relativeDay(task.deadline)}{task.deadlineTime ? `, ${task.deadlineTime}` : ""}
            </span>
          )}
        </div>
      </div>

      <div className="task-actions">
        <button className="icon-btn" onClick={() => openTaskModal({ task })} aria-label="Tahrirlash" title="Tahrirlash">
          <Pencil size={16} />
        </button>
        <button className="icon-btn danger" onClick={onDelete} aria-label="O‘chirish" title="O‘chirish">
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}
