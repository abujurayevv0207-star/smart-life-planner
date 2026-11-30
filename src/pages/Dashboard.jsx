import { useMemo } from "react";
import {
  CalendarCheck, CheckCircle2, Circle, Flame, Sparkles, ArrowRight, Clock, AlertTriangle, Plus, Quote, Check,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import Agenda from "../components/Agenda";
import { Ring, CategoryBars } from "../components/Charts";
import { CategoryTag, PriorityBadge } from "../components/ui";
import { WEEKDAYS, formatLong, todayKey, greeting, dayOfYear, nowMin, fromMin, formatDuration, toMin } from "../utils/date";
import { QUOTES, CATEGORIES } from "../utils/constants";
import { dayStats, computeStreak } from "../utils/stats";
import { getTaskSlot, routineBlocksForDay, taskScore } from "../utils/scheduler";

export default function Dashboard() {
  const { tasks, routine, settings, navigate, runPlanner, toggleDone, openTaskModal, toast } = useApp();
  const today = todayKey();
  const now = nowMin();
  const stats = dayStats(tasks, today);
  const streak = useMemo(() => computeStreak(tasks), [tasks]);
  const quote = QUOTES[dayOfYear() % QUOTES.length];

  const overdue = tasks.filter((t) => t.status !== "done" && t.deadline && t.deadline < today);
  const unscheduled = tasks.filter((t) => t.status !== "done" && !t.schedule && (!t.date || t.date <= today));

  // Keyingi vazifa: bugungi jadvaldan hozirdan keyingi bajarilmagan vazifa, bo‘lmasa eng ustuvor vazifa
  const nextTask = useMemo(() => {
    const scheduled = tasks
      .filter((t) => t.status !== "done")
      .map((t) => ({ t, slot: getTaskSlot(t, today) }))
      .filter((x) => x.slot && x.slot.end > now)
      .sort((a, b) => a.slot.start - b.slot.start);
    if (scheduled.length) return { ...scheduled[0], scheduled: true };
    const pending = tasks
      .filter((t) => t.status !== "done" && (!t.date || t.date <= today))
      .sort((a, b) => taskScore(b, today) - taskScore(a, today));
    return pending.length ? { t: pending[0], slot: null, scheduled: false } : null;
  }, [tasks, today, now]);

  // Bugungi vaqt taqsimoti
  const distribution = useMemo(() => {
    const map = {};
    let taskMin = 0;
    for (const t of tasks) {
      const slot = getTaskSlot(t, today);
      if (!slot) continue;
      const m = slot.end - slot.start;
      map[t.category] = (map[t.category] || 0) + m;
      taskMin += m;
    }
    const dayStart = toMin(settings.dayStart);
    const dayEnd = toMin(settings.dayEnd);
    let routineMin = 0;
    for (const b of routineBlocksForDay(routine, today)) {
      routineMin += Math.max(0, Math.min(b.end, dayEnd) - Math.max(b.start, dayStart));
    }
    const freeMin = Math.max(0, dayEnd - dayStart - routineMin - taskMin);
    return {
      cats: CATEGORIES.map((c) => ({ ...c, minutes: map[c.id] || 0 })).filter((c) => c.minutes > 0),
      taskMin, routineMin, freeMin,
    };
  }, [tasks, routine, settings, today]);

  const planToday = () => {
    const res = runPlanner(today);
    if (res.placements.length || res.unscheduled.length) {
      toast(`${res.placements.length} ta vazifa jadvalga joylandi`, res.unscheduled.length ? "warning" : "success");
    } else {
      toast("Rejalashtirish uchun faol vazifa topilmadi", "info");
    }
    navigate("planner", { date: today });
  };

  const wd = WEEKDAYS[new Date().getDay()];

  return (
    <div className="page">
      <section className="hero">
        <div>
          <p className="hero-date">{wd}, {formatLong(today)}</p>
          <h1>{greeting()}, {settings.name}! 👋</h1>
          <p className="hero-quote"><Quote size={16} /> {quote}</p>
        </div>
        <div className="hero-actions">
          <button className="btn primary lg" onClick={planToday}>
            <Sparkles size={18} /> Kunimni rejalashtirish
          </button>
          <button className="btn ghost lg" onClick={() => openTaskModal({ defaults: { date: today } })}>
            <Plus size={18} /> Vazifa qo‘shish
          </button>
        </div>
      </section>

      <section className="stat-grid">
        <button className="stat-card" onClick={() => navigate("tasks", { filter: "today" })}>
          <div className="stat-icon blue"><CalendarCheck size={20} /></div>
          <div><div className="stat-value">{stats.total}</div><div className="stat-label">Bugungi vazifalar</div></div>
        </button>
        <button className="stat-card" onClick={() => navigate("tasks", { filter: "done" })}>
          <div className="stat-icon green"><CheckCircle2 size={20} /></div>
          <div><div className="stat-value">{stats.done}</div><div className="stat-label">Bajarilgan</div></div>
        </button>
        <button className="stat-card" onClick={() => navigate("tasks", { filter: "today" })}>
          <div className="stat-icon orange"><Circle size={20} /></div>
          <div><div className="stat-value">{stats.pending}</div><div className="stat-label">Bajarilmagan</div></div>
        </button>
        <button className="stat-card" onClick={() => navigate("statistics")}>
          <div className="stat-icon red"><Flame size={20} /></div>
          <div><div className="stat-value">{streak} kun</div><div className="stat-label">Ketma-ket (streak)</div></div>
        </button>
      </section>

      {overdue.length > 0 && (
        <div className="alert warning">
          <AlertTriangle size={18} />
          <span><strong>{overdue.length} ta vazifaning</strong> muddati o‘tib ketgan.</span>
          <button className="link-btn" onClick={() => navigate("tasks", { filter: "overdue" })}>Ko‘rish <ArrowRight size={14} /></button>
        </div>
      )}

      <div className="grid-2">
        <div className="col">
          <section className="card">
            <div className="card-head">
              <h3>Kunlik samaradorlik</h3>
              <span className="muted small">{stats.done}/{stats.total} bajarildi</span>
            </div>
            <div className="progress-block">
              <Ring percent={stats.percent} label="bugun" />
              <div className="progress-text">
                <p>
                  {stats.total === 0
                    ? "Bugun uchun vazifalar yo‘q. Yangi vazifa qo‘shing yoki kuningizni rejalashtiring."
                    : stats.percent >= 80
                      ? "Zo‘r natija! Shu tempda davom eting."
                      : stats.percent >= 40
                        ? "Yaxshi ketyapsiz. Qolgan vazifalarga e'tibor bering."
                        : "Kun hali tugamadi — birinchi vazifadan boshlang!"}
                </p>
                <div className="linear"><div style={{ width: `${stats.percent}%` }} /></div>
              </div>
            </div>
          </section>

          <section className="card next-card">
            <div className="card-head">
              <h3>Keyingi vazifa</h3>
              {nextTask?.slot && <span className="badge soft"><Clock size={12} /> {fromMin(nextTask.slot.start)}–{fromMin(nextTask.slot.end)}</span>}
            </div>
            {nextTask ? (
              <div className="next-task">
                <div className="next-title">{nextTask.t.title}</div>
                {nextTask.t.description && <p className="muted small">{nextTask.t.description}</p>}
                <div className="task-meta">
                  <CategoryTag id={nextTask.t.category} />
                  <PriorityBadge id={nextTask.t.priority} />
                  <span className="meta-item"><Clock size={13} /> {formatDuration(nextTask.t.duration)}</span>
                </div>
                {!nextTask.scheduled && <p className="muted small">Bu vazifa hali jadvalga qo‘yilmagan.</p>}
                <div className="row-actions">
                  <button
                    className="btn primary sm"
                    onClick={() => { toggleDone(nextTask.t.id); toast("Ajoyib! Vazifa bajarildi 🎉"); }}
                  >
                    <Check size={15} /> Bajarildi
                  </button>
                  {nextTask.scheduled ? (
                    <button className="btn ghost sm" onClick={() => openTaskModal({ task: nextTask.t })}>Tahrirlash</button>
                  ) : (
                    <button className="btn ghost sm" onClick={planToday}><Sparkles size={15} /> Rejalashtirish</button>
                  )}
                </div>
              </div>
            ) : tasks.length === 0 ? (
              <div className="next-task">
                <p className="muted">Hali birorta vazifa yo‘q. Birinchi vazifangizni qo‘shing!</p>
                <div className="row-actions">
                  <button className="btn primary sm" onClick={() => openTaskModal({ defaults: { date: today } })}>
                    <Plus size={15} /> Vazifa qo‘shish
                  </button>
                </div>
              </div>
            ) : (
              <p className="muted">Barcha vazifalar bajarilgan. Dam olishingiz mumkin! ☕</p>
            )}
          </section>

          <section className="card">
            <div className="card-head">
              <h3>Bugungi vaqt taqsimoti</h3>
            </div>
            <div className="time-split">
              <div><span className="ts-val">{formatDuration(distribution.taskMin)}</span><span className="ts-lbl">Vazifalar</span></div>
              <div><span className="ts-val">{formatDuration(distribution.routineMin)}</span><span className="ts-lbl">Kun tartibi</span></div>
              <div><span className="ts-val">{formatDuration(distribution.freeMin)}</span><span className="ts-lbl">Bo‘sh vaqt</span></div>
            </div>
            <CategoryBars data={distribution.cats} />
          </section>
        </div>

        <section className="card">
          <div className="card-head">
            <h3>Bugungi jadval</h3>
            <button className="link-btn" onClick={() => navigate("planner", { date: today })}>Smart Planner <ArrowRight size={14} /></button>
          </div>
          {unscheduled.length > 0 && (
            <div className="alert info compact">
              <Sparkles size={16} />
              <span>{unscheduled.length} ta vazifa hali jadvalga qo‘yilmagan.</span>
              <button className="link-btn" onClick={planToday}>Joylashtirish</button>
            </div>
          )}
          <Agenda dateKey={today} />
        </section>
      </div>
    </div>
  );
}
