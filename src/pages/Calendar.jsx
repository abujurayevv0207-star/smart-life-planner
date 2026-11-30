import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, CalendarDays, CalendarRange, Calendar as CalIcon, Sparkles, Check } from "lucide-react";
import { useApp } from "../context/AppContext";
import TaskCard from "../components/TaskCard";
import { PageHeader, Segmented, EmptyState } from "../components/ui";
import {
  todayKey, addDays, fromKey, monthGrid, weekDays, MONTHS, WEEKDAYS, WEEKDAYS_SHORT, weekdayOf, formatLong,
  formatShort, toMin, fromMin, nowMin,
} from "../utils/date";
import { categoryById } from "../utils/constants";
import { buildTimeline } from "../utils/scheduler";
import { tasksOnDay } from "../utils/stats";

const VIEWS = [
  { id: "day", label: "Kunlik", icon: CalIcon },
  { id: "week", label: "Haftalik", icon: CalendarRange },
  { id: "month", label: "Oylik", icon: CalendarDays },
];

const HOUR_H = 52;

function TimeGrid({ days, onSelectDay }) {
  const { tasks, routine, settings, openTaskModal, toggleDone } = useApp();
  const startH = Math.floor((toMin(settings.dayStart) ?? 360) / 60);
  const endH = Math.ceil((toMin(settings.dayEnd) ?? 1380) / 60);
  const hours = Array.from({ length: endH - startH }, (_, i) => startH + i);
  const top = (m) => ((m - startH * 60) / 60) * HOUR_H;
  const today = todayKey();
  const now = nowMin();

  return (
    <div className={`time-grid cols-${days.length}`}>
      <div className="tg-head">
        <div className="tg-gutter" />
        {days.map((d) => (
          <button key={d} className={`tg-day ${d === today ? "today" : ""}`} onClick={() => onSelectDay(d)}>
            <span>{days.length > 1 ? WEEKDAYS_SHORT[weekdayOf(d)] : WEEKDAYS[weekdayOf(d)]}</span>
            <strong>{fromKey(d).getDate()}</strong>
          </button>
        ))}
      </div>
      <div className="tg-body" style={{ height: hours.length * HOUR_H }}>
        <div className="tg-gutter">
          {hours.map((h) => (
            <div key={h} className="tg-hour" style={{ height: HOUR_H }}>{String(h).padStart(2, "0")}:00</div>
          ))}
        </div>
        {days.map((d) => {
          const items = buildTimeline(d, tasks, routine)
            .map((it) => ({ ...it, start: Math.max(it.start, startH * 60), end: Math.min(it.end, endH * 60) }))
            .filter((it) => it.end > it.start);
          return (
            <div key={d} className="tg-col" onDoubleClick={() => openTaskModal({ defaults: { date: d } })}>
              {hours.map((h) => <div key={h} className="tg-line" style={{ top: top(h * 60) }} />)}
              {d === today && now >= startH * 60 && now <= endH * 60 && <div className="tg-now" style={{ top: top(now) }} />}
              {items.map((it) => {
                const h = Math.max(18, top(it.end) - top(it.start) - 2);
                if (it.kind === "routine") {
                  return (
                    <div key={it.id} className="tg-block routine" style={{ top: top(it.start), height: h }} title={`${it.title} ${fromMin(it.start)}–${fromMin(it.end)}`}>
                      <span className="tg-title">{it.title}</span>
                    </div>
                  );
                }
                const cat = categoryById(it.task.category);
                const done = it.task.status === "done";
                return (
                  <div
                    key={it.id}
                    className={`tg-block task ${done ? "is-done" : ""}`}
                    style={{ top: top(it.start), height: h, "--accent": cat.color }}
                    onClick={(e) => { e.stopPropagation(); openTaskModal({ task: it.task }); }}
                    onDoubleClick={(e) => e.stopPropagation()}
                    title={`${it.title} ${fromMin(it.start)}–${fromMin(it.end)}`}
                  >
                    <button
                      className={`mini-check ${done ? "checked" : ""}`}
                      onClick={(e) => { e.stopPropagation(); toggleDone(it.task.id); }}
                      aria-label="Bajarildi"
                    >
                      {done && <Check size={10} strokeWidth={3} />}
                    </button>
                    <span className="tg-title">{it.title}</span>
                    {h > 34 && <span className="tg-time">{fromMin(it.start)}–{fromMin(it.end)}</span>}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Calendar() {
  const { tasks, openTaskModal, navigate, runPlanner, toast } = useApp();
  const today = todayKey();
  const [view, setView] = useState("month");
  const [selected, setSelected] = useState(today);
  const sel = fromKey(selected);
  const [ym, setYm] = useState({ y: sel.getFullYear(), m: sel.getMonth() });

  const grid = useMemo(() => monthGrid(ym.y, ym.m), [ym]);
  const week = weekDays(selected);
  const dayTasks = tasksOnDay(tasks, selected).sort((a, b) => (a.schedule?.start ?? 9999) - (b.schedule?.start ?? 9999));

  const select = (d) => {
    setSelected(d);
    const dt = fromKey(d);
    setYm({ y: dt.getFullYear(), m: dt.getMonth() });
  };

  const shift = (dir) => {
    if (view === "month") {
      const m = ym.m + dir;
      const ny = { y: ym.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
      setYm(ny);
      setSelected(`${ny.y}-${String(ny.m + 1).padStart(2, "0")}-01`);
    } else if (view === "week") select(addDays(selected, dir * 7));
    else select(addDays(selected, dir));
  };

  const title =
    view === "month"
      ? `${MONTHS[ym.m]} ${ym.y}`
      : view === "week"
        ? `${formatShort(week[0])} – ${formatShort(week[6])}`
        : `${WEEKDAYS[weekdayOf(selected)]}, ${formatLong(selected)}`;

  const planSelected = () => {
    const res = runPlanner(selected);
    toast(`${res.placements.length} ta vazifa jadvalga joylandi`, res.unscheduled.length ? "warning" : "success");
    navigate("planner", { date: selected });
  };

  return (
    <div className="page">
      <PageHeader title="Kalendar" subtitle="Kunni tanlang va o‘sha kunga vazifa qo‘shing">
        <Segmented options={VIEWS} value={view} onChange={setView} />
      </PageHeader>

      <div className="cal-toolbar card">
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Oldingi"><ChevronLeft size={18} /></button>
        <h3 className="cal-title">{title}</h3>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="Keyingi"><ChevronRight size={18} /></button>
        <button className="btn ghost sm" onClick={() => select(today)}>Bugun</button>
        <button className="btn primary sm ml-auto" onClick={() => openTaskModal({ defaults: { date: selected } })}>
          <Plus size={15} /> {formatShort(selected)} ga vazifa
        </button>
      </div>

      {view === "month" && (
        <div className="grid-cal-layout">
          <div className="card month">
            <div className="month-head">
              {[1, 2, 3, 4, 5, 6, 0].map((w) => <div key={w}>{WEEKDAYS_SHORT[w]}</div>)}
            </div>
            <div className="month-grid">
              {grid.map((d) => {
                const dt = fromKey(d);
                const list = tasksOnDay(tasks, d);
                const doneCount = list.filter((t) => t.status === "done").length;
                const outside = dt.getMonth() !== ym.m;
                return (
                  <button
                    key={d}
                    className={`month-cell ${outside ? "outside" : ""} ${d === today ? "today" : ""} ${d === selected ? "selected" : ""}`}
                    onClick={() => select(d)}
                    onDoubleClick={() => openTaskModal({ defaults: { date: d } })}
                  >
                    <span className="mc-num">{dt.getDate()}</span>
                    <div className="mc-items">
                      {list.slice(0, 3).map((t) => (
                        <span key={t.id} className={`mc-chip ${t.status === "done" ? "is-done" : ""}`}>
                          <i style={{ background: categoryById(t.category).color }} />
                          <span>{t.title}</span>
                        </span>
                      ))}
                      {list.length > 3 && <span className="mc-more">+{list.length - 3} ta</span>}
                    </div>
                    {list.length > 0 && (
                      <span className="mc-dots" aria-label={`${list.length} ta vazifa`}>
                        {doneCount}/{list.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="card day-panel">
            <div className="card-head">
              <div>
                <h3>{WEEKDAYS[weekdayOf(selected)]}</h3>
                <div className="muted small">{formatLong(selected)}</div>
              </div>
              <button className="btn ghost sm" onClick={() => setView("day")}>Kunlik ko‘rinish</button>
            </div>
            <div className="row-actions">
              <button className="btn primary sm" onClick={() => openTaskModal({ defaults: { date: selected } })}><Plus size={15} /> Vazifa qo‘shish</button>
              {selected >= today && (
                <button className="btn ghost sm" onClick={planSelected}><Sparkles size={15} /> Rejalashtirish</button>
              )}
            </div>
            {dayTasks.length ? (
              <div className="task-list compact">
                {dayTasks.map((t) => <TaskCard key={t.id} task={t} compact />)}
              </div>
            ) : (
              <EmptyState icon={CalendarDays} title="Bu kunda vazifa yo‘q" text="Kalendar katagini ikki marta bosib ham vazifa qo‘shishingiz mumkin." />
            )}
          </aside>
        </div>
      )}

      {view === "week" && (
        <div className="card no-pad scroll-x">
          <TimeGrid days={week} onSelectDay={(d) => { select(d); setView("day"); }} />
        </div>
      )}

      {view === "day" && (
        <div className="grid-cal-layout">
          <div className="card no-pad">
            <TimeGrid days={[selected]} onSelectDay={() => {}} />
          </div>
          <aside className="card day-panel">
            <div className="card-head">
              <h3>Kun vazifalari</h3>
              <span className="badge soft">{dayTasks.length}</span>
            </div>
            <div className="row-actions">
              <button className="btn primary sm" onClick={() => openTaskModal({ defaults: { date: selected } })}><Plus size={15} /> Vazifa qo‘shish</button>
              {selected >= today && (
                <button className="btn ghost sm" onClick={planSelected}><Sparkles size={15} /> Rejalashtirish</button>
              )}
            </div>
            {dayTasks.length ? (
              <div className="task-list compact">
                {dayTasks.map((t) => <TaskCard key={t.id} task={t} compact />)}
              </div>
            ) : (
              <EmptyState icon={CalendarDays} title="Bu kunda vazifa yo‘q" />
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
