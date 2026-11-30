import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Check, Repeat, AlertTriangle, Save } from "lucide-react";
import { useApp } from "../context/AppContext";
import Modal from "../components/Modal";
import { PageHeader, Field, RoutineIcon, EmptyState } from "../components/ui";
import { ROUTINE_TYPES, REPEAT_OPTIONS, routineTypeById } from "../utils/constants";
import { WEEKDAYS_SHORT, todayKey, weekDays, toMin, fromMin, formatDuration } from "../utils/date";
import { routineAppliesOn, routineBlocksForDay } from "../utils/scheduler";

const TEMPLATES = [
  { title: "Uyg‘onish", startTime: "06:30", endTime: "06:45", type: "habit" },
  { title: "Ertalabki mashqlar", startTime: "06:45", endTime: "07:15", type: "habit" },
  { title: "Nonushta", startTime: "07:15", endTime: "07:45", type: "meal" },
  { title: "O‘qish", startTime: "08:00", endTime: "12:00", type: "fixed", repeat: "weekdays" },
  { title: "Ish", startTime: "14:00", endTime: "18:00", type: "fixed", repeat: "weekdays" },
  { title: "Ingliz tili", startTime: "20:00", endTime: "20:45", type: "habit" },
  { title: "Dasturlash", startTime: "20:45", endTime: "21:30", type: "habit" },
  { title: "Dam olish", startTime: "21:30", endTime: "22:15", type: "rest" },
  { title: "Uyqu", startTime: "23:00", endTime: "06:30", type: "sleep" },
];

const EMPTY = { title: "", startTime: "", endTime: "", type: "habit", repeat: "daily", days: [] };

function repeatLabel(r) {
  if (r.repeat === "custom") {
    const order = [1, 2, 3, 4, 5, 6, 0];
    return order.filter((d) => (r.days || []).includes(d)).map((d) => WEEKDAYS_SHORT[d]).join(", ") || "Kun tanlanmagan";
  }
  return REPEAT_OPTIONS.find((o) => o.id === r.repeat)?.label || "Har kuni";
}

function durationOf(r) {
  const s = toMin(r.startTime);
  const e = toMin(r.endTime);
  return e > s ? e - s : 1440 - s + e;
}

function RoutineForm({ item, preset, onClose }) {
  const { routine, addRoutine, updateRoutine, toast } = useApp();
  const [form, setForm] = useState({ ...EMPTY, ...(preset || {}), ...(item || {}) });
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleDay = (d) =>
    setForm((f) => ({ ...f, days: f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d] }));

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = "Nomini kiriting";
    else if (form.title.trim().length > 60) e.title = "Nom 60 ta belgidan oshmasin";
    if (!form.startTime) e.startTime = "Boshlanish vaqtini kiriting";
    if (!form.endTime) e.endTime = "Tugash vaqtini kiriting";
    if (form.startTime && form.endTime && form.startTime === form.endTime) e.endTime = "Boshlanish va tugash bir xil bo‘lmasin";
    if (form.repeat === "custom" && !form.days.length) e.days = "Kamida bitta kunni tanlang";
    if (!Object.keys(e).length) {
      // Boshqa doimiy mashg‘ulotlar bilan to‘qnashuvni tekshirish (haftaning har bir kuni bo‘yicha)
      const candidate = { ...form, id: "__new__", active: true };
      const others = routine.filter((r) => r.id !== item?.id && r.active !== false);
      for (const day of weekDays(todayKey())) {
        if (!routineAppliesOn(candidate, day)) continue;
        const mine = routineBlocksForDay([candidate], day);
        for (const b of routineBlocksForDay(others, day)) {
          if (mine.some((m) => m.start < b.end && b.start < m.end)) {
            e.startTime = `“${b.title}” (${fromMin(b.start)}–${fromMin(b.end)}) bilan to‘qnashadi`;
            break;
          }
        }
        if (e.startTime) break;
      }
    }
    return e;
  };

  const save = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    const data = {
      title: form.title.trim(), startTime: form.startTime, endTime: form.endTime, type: form.type,
      repeat: form.repeat, days: form.repeat === "custom" ? form.days : [],
    };
    if (item) {
      updateRoutine(item.id, data);
      toast("Kun tartibi yangilandi");
    } else {
      addRoutine(data);
      toast("Kun tartibiga qo‘shildi");
    }
    onClose();
  };

  return (
    <Modal
      title={item ? "Mashg‘ulotni tahrirlash" : "Doimiy mashg‘ulot qo‘shish"}
      onClose={onClose}
      width={520}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn primary" type="submit" form="routine-form"><Save size={16} /> Saqlash</button>
        </>
      }
    >
      <form id="routine-form" className="form-grid" onSubmit={save} noValidate>
        <Field label="Nomi *" error={errors.title} full>
          <input autoFocus value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Masalan: Ertalabki mashqlar" />
        </Field>
        <Field label="Boshlanish *" error={errors.startTime}>
          <input type="time" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} />
        </Field>
        <Field label="Tugash *" error={errors.endTime} hint={form.startTime && form.endTime && form.endTime < form.startTime ? "Yarim tundan o‘tadi (masalan, uyqu)" : ""}>
          <input type="time" value={form.endTime} onChange={(e) => set("endTime", e.target.value)} />
        </Field>
        <Field label="Turi">
          <select value={form.type} onChange={(e) => set("type", e.target.value)}>
            {ROUTINE_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Takrorlanishi">
          <select value={form.repeat} onChange={(e) => set("repeat", e.target.value)}>
            {REPEAT_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </Field>
        {form.repeat === "custom" && (
          <Field label="Hafta kunlari" error={errors.days} full>
            <div className="day-picker">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <button type="button" key={d} className={`day-btn ${form.days.includes(d) ? "active" : ""}`} onClick={() => toggleDay(d)}>
                  {WEEKDAYS_SHORT[d]}
                </button>
              ))}
            </div>
          </Field>
        )}
      </form>
    </Modal>
  );
}

export default function Routine() {
  const { routine, routineLog, updateRoutine, deleteRoutine, toggleRoutineDone, confirm, toast } = useApp();
  const [modal, setModal] = useState(null); // { item?, preset? }
  const today = todayKey();
  const doneToday = routineLog[today] || [];

  const sorted = useMemo(() => [...routine].sort((a, b) => toMin(a.startTime) - toMin(b.startTime)), [routine]);
  const todayItems = sorted.filter((r) => routineAppliesOn(r, today));
  const todayDone = todayItems.filter((r) => doneToday.includes(r.id)).length;
  const busyToday = routineBlocksForDay(routine, today).reduce((s, b) => s + (b.end - b.start), 0);

  const remove = async (r) => {
    const ok = await confirm({ title: "O‘chirish", message: `“${r.title}” kun tartibidan o‘chirilsinmi?`, confirmText: "O‘chirish", danger: true });
    if (ok) {
      deleteRoutine(r.id);
      toast("O‘chirildi", "info");
    }
  };

  const missing = TEMPLATES.filter((t) => !routine.some((r) => r.title.toLowerCase() === t.title.toLowerCase()));

  return (
    <div className="page">
      <PageHeader title="Kun tartibi" subtitle="Har kuni takrorlanadigan doimiy odat va mashg‘ulotlaringiz. Smart Planner bu vaqtlarga vazifa qo‘ymaydi.">
        <button className="btn primary" onClick={() => setModal({})}><Plus size={16} /> Qo‘shish</button>
      </PageHeader>

      <div className="grid-2 routine-grid">
        <section className="card">
          <div className="card-head">
            <h3>Barcha mashg‘ulotlar</h3>
            <span className="badge soft">{routine.length}</span>
          </div>
          {sorted.length ? (
            <ul className="routine-list">
              {sorted.map((r) => {
                const active = r.active !== false;
                return (
                  <li key={r.id} className={`routine-item ${active ? "" : "inactive"}`}>
                    <span className={`routine-icon type-${r.type}`}><RoutineIcon type={r.type} /></span>
                    <div className="routine-body">
                      <div className="routine-title">{r.title}</div>
                      <div className="muted small">
                        {r.startTime}–{r.endTime} · {formatDuration(durationOf(r))} · {repeatLabel(r)} · {routineTypeById(r.type).label}
                      </div>
                    </div>
                    <label className="switch" title={active ? "Faol" : "O‘chirilgan"}>
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => {
                          updateRoutine(r.id, { active: !active });
                          toast(active ? "Vaqtincha o‘chirildi" : "Faollashtirildi", "info");
                        }}
                      />
                      <span />
                    </label>
                    <button className="icon-btn" onClick={() => setModal({ item: r })} aria-label="Tahrirlash"><Pencil size={16} /></button>
                    <button className="icon-btn danger" onClick={() => remove(r)} aria-label="O‘chirish"><Trash2 size={16} /></button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={Repeat} title="Kun tartibi bo‘sh" text="Quyidagi shablonlardan foydalaning yoki o‘zingiz qo‘shing." />
          )}

          {missing.length > 0 && (
            <div className="templates">
              <div className="muted small">Tezkor shablonlar:</div>
              <div className="chips">
                {missing.map((t) => (
                  <button key={t.title} className="chip" onClick={() => setModal({ preset: { ...EMPTY, ...t } })}>
                    <Plus size={13} /> {t.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h3>Bugungi tartib</h3>
            <span className="muted small">{todayDone}/{todayItems.length} bajarildi</span>
          </div>
          <div className="linear mb"><div style={{ width: `${todayItems.length ? (todayDone / todayItems.length) * 100 : 0}%` }} /></div>
          <p className="muted small mb">Kun tartibi bugun {formatDuration(busyToday)} vaqtni egallaydi.</p>
          {todayItems.length ? (
            <ul className="routine-today">
              {todayItems.map((r) => {
                const done = doneToday.includes(r.id);
                return (
                  <li key={r.id} className={done ? "is-done" : ""}>
                    <button
                      className={`check ${done ? "checked" : ""}`}
                      onClick={() => toggleRoutineDone(today, r.id)}
                      aria-label="Bajarildi"
                      disabled={r.active === false}
                    >
                      {done && <Check size={14} strokeWidth={3} />}
                    </button>
                    <span className="rt-time">{r.startTime}</span>
                    <span className="rt-title">{r.title}</span>
                    {r.active === false && <span className="badge soft">o‘chirilgan</span>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={AlertTriangle} title="Bugun uchun mashg‘ulot yo‘q" />
          )}
        </section>
      </div>

      {modal && <RoutineForm item={modal.item} preset={modal.preset} onClose={() => setModal(null)} />}
    </div>
  );
}
