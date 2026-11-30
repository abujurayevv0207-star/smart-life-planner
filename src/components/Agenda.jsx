// Kunlik jadval — ro‘yxat ko‘rinishida (kun tartibi + vazifalar + bo‘sh oraliqlar)
import { Check, Lock, Clock } from "lucide-react";
import { useApp } from "../context/AppContext";
import { RoutineIcon } from "./ui";
import { categoryById, routineTypeById } from "../utils/constants";
import { fromMin, formatDuration, nowMin, todayKey, toMin } from "../utils/date";
import { buildTimeline } from "../utils/scheduler";

export default function Agenda({ dateKey, renderActions, showGaps = true, onlyTasks = false, emptyText }) {
  const { tasks, routine, settings, toggleDone, openTaskModal, toast } = useApp();
  const dayStart = toMin(settings.dayStart) ?? 0;
  const dayEnd = toMin(settings.dayEnd) ?? 1440;

  // Kun chegarasidan tashqaridagi kun tartibi bloklari (masalan, tungi uyqu) ko‘rsatilmaydi
  let items = buildTimeline(dateKey, tasks, routine).filter(
    (i) => i.kind === "task" || (i.end > dayStart && i.start < dayEnd)
  );
  if (onlyTasks) items = items.filter((i) => i.kind === "task");
  const isToday = dateKey === todayKey();
  const now = nowMin();

  // Bo‘sh oraliqlarni qo‘shish
  const rows = [];
  let cursor = dayStart;
  for (const it of items) {
    if (showGaps && it.start - cursor >= 20 && it.start > dayStart && cursor < dayEnd) {
      rows.push({ kind: "gap", id: `gap-${cursor}`, start: cursor, end: Math.min(it.start, dayEnd) });
    }
    rows.push(it);
    cursor = Math.max(cursor, it.end);
  }
  if (showGaps && dayEnd - cursor >= 20) rows.push({ kind: "gap", id: `gap-${cursor}`, start: cursor, end: dayEnd });

  if (!items.length) {
    return <div className="agenda-empty muted">{emptyText || "Bu kun uchun hali hech narsa rejalashtirilmagan."}</div>;
  }

  return (
    <ul className="agenda">
      {rows.map((it) => {
        const current = isToday && now >= it.start && now < it.end;
        if (it.kind === "gap") {
          return (
            <li key={it.id} className="agenda-row gap">
              <div className="agenda-time">{fromMin(it.start)}</div>
              <div className="agenda-gap">Bo‘sh vaqt · {formatDuration(it.end - it.start)}</div>
            </li>
          );
        }
        if (it.kind === "routine") {
          return (
            <li key={it.id} className={`agenda-row routine ${current ? "current" : ""}`}>
              <div className="agenda-time">
                {fromMin(it.start)}
                <span>{fromMin(it.end)}</span>
              </div>
              <div className="agenda-card routine-card">
                <span className="routine-icon"><RoutineIcon type={it.type} size={15} /></span>
                <div className="agenda-body">
                  <div className="agenda-title">{it.title}</div>
                  <div className="agenda-sub">{routineTypeById(it.type).label}</div>
                </div>
              </div>
            </li>
          );
        }
        const t = it.task;
        const done = t.status === "done";
        const cat = categoryById(t.category);
        return (
          <li key={it.id} className={`agenda-row task ${current ? "current" : ""} ${done ? "is-done" : ""}`}>
            <div className="agenda-time">
              {fromMin(it.start)}
              <span>{fromMin(it.end)}</span>
            </div>
            <div className="agenda-card" style={{ "--accent": cat.color }}>
              <button
                className={`check ${done ? "checked" : ""}`}
                onClick={() => {
                  toggleDone(t.id);
                  toast(done ? "Vazifa qayta faollashtirildi" : "Ajoyib! Vazifa bajarildi 🎉", done ? "info" : "success");
                }}
                aria-label="Bajarildi"
              >
                {done && <Check size={14} strokeWidth={3} />}
              </button>
              <div className="agenda-body" role="button" tabIndex={0} onClick={() => openTaskModal({ task: t })}
                onKeyDown={(e) => e.key === "Enter" && openTaskModal({ task: t })}>
                <div className="agenda-title">{t.title}</div>
                <div className="agenda-sub">
                  <span className="dot" style={{ background: cat.color }} />
                  {cat.label} · <Clock size={12} /> {formatDuration(it.end - it.start)}
                  {it.locked && <span className="lock-chip"><Lock size={11} /> qulflangan</span>}
                  {it.pending && <span className="lock-chip">belgilangan vaqt</span>}
                  <span className={`prio-dot prio-${t.priority}`} />
                </div>
              </div>
              {renderActions && <div className="agenda-actions">{renderActions(it)}</div>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
