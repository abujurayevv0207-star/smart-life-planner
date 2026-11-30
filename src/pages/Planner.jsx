import { useMemo, useState } from "react";
import {
  Sparkles, ChevronLeft, ChevronRight, AlertTriangle, CalendarClock, Lock, Unlock, Pencil, XCircle,
  CheckCircle2, Settings2, Eraser, Plus, Info,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import Agenda from "../components/Agenda";
import Modal from "../components/Modal";
import { PageHeader, Field, CategoryTag, PriorityBadge, EmptyState } from "../components/ui";
import {
  addDays, todayKey, formatLong, WEEKDAYS, weekdayOf, fromMin, toMin, formatDuration, relativeDay, formatShort,
} from "../utils/date";
import { isCandidate, taskScore, checkConflict } from "../utils/scheduler";

function ScheduleEditor({ task, onClose }) {
  const { tasks, routine, settings, setSchedule, toast } = useApp();
  const [date, setDate] = useState(task.schedule?.date || todayKey());
  const [start, setStart] = useState(task.schedule ? fromMin(task.schedule.start) : settings.dayStart);
  const [duration, setDuration] = useState(task.schedule ? task.schedule.end - task.schedule.start : task.duration);
  const [error, setError] = useState("");

  const save = () => {
    const s = toMin(start);
    const d = Number(duration);
    if (!date) return setError("Kunni tanlang");
    if (date < todayKey()) return setError("O‘tib ketgan kunga rejalashtirib bo‘lmaydi");
    if (s === null) return setError("Boshlanish vaqtini kiriting");
    if (!Number.isInteger(d) || d < 5 || d > 720) return setError("Davomiylik 5–720 daqiqa oralig‘ida bo‘lsin");
    const conflict = checkConflict({ dateKey: date, start: s, end: s + d, taskId: task.id, tasks, routine, settings });
    if (conflict) return setError(conflict);
    setSchedule(task.id, { date, start: s, end: s + d, locked: true });
    toast("Jadval yangilandi. Vazifa shu vaqtga qulflandi");
    onClose();
  };

  return (
    <Modal
      title="Vaqtni o‘zgartirish"
      onClose={onClose}
      width={460}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn primary" onClick={save}>Saqlash</button>
        </>
      }
    >
      <p className="muted small mb">“{task.title}”</p>
      <div className="form-grid">
        <Field label="Kun">
          <input type="date" value={date} min={todayKey()} onChange={(e) => { setDate(e.target.value); setError(""); }} />
        </Field>
        <Field label="Boshlanish vaqti">
          <input type="time" value={start} onChange={(e) => { setStart(e.target.value); setError(""); }} />
        </Field>
        <Field label="Davomiylik (daqiqa)" full hint={start && duration ? `Tugash: ${fromMin(toMin(start) + Number(duration))}` : ""}>
          <input type="number" min={5} max={720} step={5} value={duration} onChange={(e) => { setDuration(e.target.value); setError(""); }} />
        </Field>
      </div>
      {error && <div className="alert danger compact mt"><AlertTriangle size={16} /> {error}</div>}
      <p className="muted small mt">Qo‘lda o‘zgartirilgan vazifa “qulflanadi” — keyingi avtomatik rejalashtirishda joyidan siljimaydi.</p>
    </Modal>
  );
}

export default function Planner() {
  const { tasks, settings, routine, pageParams, runPlanner, lastPlan, acceptSuggestion, setSchedule, clearPlan, navigate, toast, confirm, openTaskModal } = useApp();
  const today = todayKey();
  const [date, setDate] = useState(pageParams.date && pageParams.date >= today ? pageParams.date : today);
  const [editing, setEditing] = useState(null);

  const candidates = useMemo(
    () => tasks.filter((t) => isCandidate(t, date)).sort((a, b) => taskScore(b, date) - taskScore(a, date)),
    [tasks, date]
  );
  const result = lastPlan && lastPlan.dateKey === date ? lastPlan : null;
  const scheduledToday = tasks.filter((t) => t.schedule && t.schedule.date === date);
  const plannedMin = scheduledToday.reduce((s, t) => s + (t.schedule.end - t.schedule.start), 0);

  const plan = () => {
    const res = runPlanner(date);
    if (!res.placements.length && !res.unscheduled.length) {
      toast(res.warnings[0] || "Rejalashtirish uchun faol vazifa yo‘q", "info");
      return;
    }
    toast(
      res.unscheduled.length
        ? `${res.placements.length} ta vazifa joylandi, ${res.unscheduled.length} tasi sig‘madi`
        : `Tayyor! ${res.placements.length} ta vazifa jadvalga joylandi`,
      res.unscheduled.length ? "warning" : "success"
    );
  };

  const clearDay = async () => {
    const removable = scheduledToday.filter((t) => t.status !== "done");
    if (!removable.length) return toast("Bu kunda tozalanadigan reja yo‘q", "info");
    const ok = await confirm({
      title: "Kun rejasini tozalash",
      message: `${removable.length} ta bajarilmagan vazifa bu kun jadvalidan olib tashlanadi (vazifalarning o‘zi o‘chmaydi).`,
      confirmText: "Tozalash",
      danger: true,
    });
    if (!ok) return;
    removable.forEach((t) => setSchedule(t.id, null));
    clearPlan();
    toast("Kun rejasi tozalandi", "info");
  };

  const reasonOf = (t) => {
    const parts = [];
    if (t.deadline) {
      if (t.deadline < date) parts.push("muddati o‘tgan");
      else parts.push(`deadline: ${relativeDay(t.deadline).toLowerCase()}`);
    }
    if (t.startTime) parts.push(`belgilangan vaqt ${t.startTime}`);
    return parts.join(" · ");
  };

  return (
    <div className="page">
      <PageHeader title="Smart Planner" subtitle="Vazifalaringizni muhimlik, deadline va bo‘sh vaqtingizga qarab avtomatik joylashtiradi">
        <button className="btn ghost" onClick={() => navigate("settings")}><Settings2 size={16} /> Bo‘sh vaqtlar</button>
        <button className="btn primary" onClick={plan}><Sparkles size={16} /> Kunimni rejalashtirish</button>
      </PageHeader>

      <div className="date-nav card">
        <button className="icon-btn" disabled={date <= today} onClick={() => setDate(addDays(date, -1))} aria-label="Oldingi kun">
          <ChevronLeft size={18} />
        </button>
        <div className="date-nav-center">
          <div className="date-nav-title">{WEEKDAYS[weekdayOf(date)]}, {formatLong(date)}</div>
          <div className="muted small">{relativeDay(date)} · {scheduledToday.length} ta vazifa · {formatDuration(plannedMin)} band</div>
        </div>
        <input type="date" className="date-input" value={date} min={today} onChange={(e) => e.target.value && setDate(e.target.value < today ? today : e.target.value)} />
        <button className="icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Keyingi kun">
          <ChevronRight size={18} />
        </button>
      </div>

      {result && (
        <section className="card plan-result">
          <div className="card-head">
            <h3><CheckCircle2 size={18} className="success-text" /> Rejalashtirish natijasi</h3>
            <button className="link-btn" onClick={clearPlan}>Yopish</button>
          </div>
          <div className="result-stats">
            <div><strong>{result.placements.length}</strong><span>joylandi</span></div>
            <div><strong>{result.unscheduled.length}</strong><span>sig‘madi</span></div>
            <div><strong>{formatDuration(result.plannedMinutes)}</strong><span>rejalashtirildi</span></div>
            <div><strong>{formatDuration(Math.max(0, result.freeMinutes - result.plannedMinutes))}</strong><span>bo‘sh qoldi</span></div>
          </div>
          {result.warnings.length > 0 && (
            <ul className="warn-list">
              {result.warnings.map((w, i) => (
                <li key={i}><AlertTriangle size={15} /> {w}</li>
              ))}
            </ul>
          )}
          {result.unscheduled.length > 0 && (
            <div className="unscheduled">
              <h4>Sig‘magan vazifalar va takliflar</h4>
              {result.unscheduled.map((u) => {
                const t = tasks.find((x) => x.id === u.taskId);
                if (!t) return null;
                return (
                  <div key={u.taskId} className="suggest-row">
                    <div className="suggest-info">
                      <div className="suggest-title">{t.title} <span className="muted small">· {formatDuration(t.duration)}</span></div>
                      <div className="muted small">{u.reason}</div>
                    </div>
                    {u.accepted ? (
                      <span className="badge status-done">Qabul qilindi</span>
                    ) : u.suggestion ? (
                      <button
                        className="btn sm primary-soft"
                        onClick={() => {
                          acceptSuggestion(u.taskId);
                          toast(`“${t.title}” ${formatShort(u.suggestion.date)} ${fromMin(u.suggestion.start)} ga ko‘chirildi`);
                        }}
                      >
                        <CalendarClock size={15} /> {formatShort(u.suggestion.date)}, {fromMin(u.suggestion.start)}–{fromMin(u.suggestion.end)} ga qo‘yish
                      </button>
                    ) : (
                      <button className="btn sm ghost" onClick={() => openTaskModal({ task: t })}>Tahrirlash</button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <div className="grid-2 planner-grid">
        <section className="card">
          <div className="card-head">
            <h3>Kun jadvali</h3>
            <button className="link-btn danger-text" onClick={clearDay}><Eraser size={14} /> Tozalash</button>
          </div>
          <Agenda
            dateKey={date}
            emptyText="Bu kun bo‘sh. “Kunimni rejalashtirish” tugmasini bosing."
            renderActions={(it) => {
              const t = it.task;
              if (it.pending) {
                return (
                  <button className="icon-btn" title="Vaqtni o‘zgartirish" onClick={() => setEditing(t)}><Pencil size={15} /></button>
                );
              }
              return (
                <>
                  <button className="icon-btn" title="Vaqtni o‘zgartirish" aria-label="Vaqtni o‘zgartirish" onClick={() => setEditing(t)}>
                    <Pencil size={15} />
                  </button>
                  <button
                    className="icon-btn"
                    title={t.schedule.locked ? "Qulfdan chiqarish" : "Shu vaqtga qulflash"}
                    aria-label="Qulflash"
                    onClick={() => {
                      setSchedule(t.id, { ...t.schedule, locked: !t.schedule.locked });
                      toast(t.schedule.locked ? "Qulfdan chiqarildi — planner uni ko‘chira oladi" : "Qulflandi — planner uni siljitmaydi", "info");
                    }}
                  >
                    {t.schedule.locked ? <Lock size={15} /> : <Unlock size={15} />}
                  </button>
                  <button
                    className="icon-btn danger"
                    title="Jadvaldan olib tashlash"
                    aria-label="Jadvaldan olib tashlash"
                    onClick={() => { setSchedule(t.id, null); toast("Vazifa jadvaldan olindi (o‘chirilmadi)", "info"); }}
                  >
                    <XCircle size={15} />
                  </button>
                </>
              );
            }}
          />
        </section>

        <div className="col">
          <section className="card">
            <div className="card-head">
              <h3>Rejalashtiriladigan vazifalar</h3>
              <span className="badge soft">{candidates.length}</span>
            </div>
            {candidates.length ? (
              <ol className="candidate-list">
                {candidates.map((t, i) => (
                  <li key={t.id} onClick={() => openTaskModal({ task: t })} role="button" tabIndex={0}>
                    <span className="rank">{i + 1}</span>
                    <div className="cand-body">
                      <div className="cand-title">{t.title}</div>
                      <div className="task-meta">
                        <CategoryTag id={t.category} />
                        <PriorityBadge id={t.priority} />
                        <span className="meta-item">{formatDuration(t.duration)}</span>
                      </div>
                      {reasonOf(t) && <div className="muted small">{reasonOf(t)}</div>}
                    </div>
                    {t.schedule && <span className="badge soft">{formatShort(t.schedule.date)} {fromMin(t.schedule.start)}</span>}
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="Rejalashtiriladigan vazifa yo‘q"
                text="Yangi vazifa qo‘shing — planner uni avtomatik joylaydi."
                action={<button className="btn primary sm" onClick={() => openTaskModal({ defaults: { date } })}><Plus size={15} /> Vazifa qo‘shish</button>}
              />
            )}
          </section>

          <section className="card info-card">
            <h3><Info size={16} /> Algoritm qanday ishlaydi?</h3>
            <ol className="how-list">
              <li>Bo‘sh vaqt oynalari: {(settings.freeWindows || []).map((w) => `${w.start}–${w.end}`).join(", ") || `${settings.dayStart}–${settings.dayEnd}`}.</li>
              <li>Kun tartibidagi {routine.filter((r) => r.active !== false).length} ta doimiy mashg‘ulot (ovqat, dam olish, uyqu...) band vaqt hisoblanadi.</li>
              <li>Boshlash vaqti berilgan vazifalar aynan o‘sha vaqtga qo‘yiladi.</li>
              <li>Qolganlari ustuvorlik balli bo‘yicha saralanadi: muhimlik + deadline yaqinligi.</li>
              <li>Har vazifadan keyin {settings.shortBreak} daqiqa, {settings.focusLength} daqiqadan uzun ishdan keyin {settings.longBreak} daqiqa tanaffus.</li>
              <li>Sig‘maganlar uchun keyingi 14 kundagi birinchi bo‘sh joy taklif qilinadi.</li>
              <li>Qulflangan <Lock size={12} /> vazifalar qayta rejalashtirishda siljimaydi.</li>
            </ol>
          </section>
        </div>
      </div>

      {editing && <ScheduleEditor task={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
