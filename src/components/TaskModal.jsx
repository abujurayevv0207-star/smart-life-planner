// Vazifa qo‘shish / tahrirlash oynasi (tekshiruvlar bilan)
import { useState } from "react";
import { Save, Trash2 } from "lucide-react";
import Modal from "./Modal";
import { Field } from "./ui";
import { useApp } from "../context/AppContext";
import { CATEGORIES, PRIORITIES, STATUSES, DURATION_PRESETS } from "../utils/constants";
import { toMin, formatDuration } from "../utils/date";
import { checkConflict } from "../utils/scheduler";

const EMPTY = {
  title: "",
  description: "",
  category: "study",
  priority: "medium",
  date: "",
  startTime: "",
  deadline: "",
  deadlineTime: "",
  duration: 60,
  status: "todo",
};

function validate(f, ctx) {
  const e = {};
  const title = f.title.trim();
  if (!title) e.title = "Vazifa nomini kiriting";
  else if (title.length < 2) e.title = "Nom kamida 2 ta belgidan iborat bo‘lsin";
  else if (title.length > 120) e.title = "Nom 120 ta belgidan oshmasin";
  if (f.description.length > 500) e.description = "Izoh 500 ta belgidan oshmasin";

  const d = Number(f.duration);
  if (f.duration === "" || Number.isNaN(d)) e.duration = "Davomiylikni kiriting";
  else if (!Number.isInteger(d)) e.duration = "Butun son kiriting (daqiqa)";
  else if (d < 5) e.duration = "Kamida 5 daqiqa";
  else if (d > 720) e.duration = "Ko‘pi bilan 720 daqiqa (12 soat)";

  if (f.date && f.deadline && f.deadline < f.date) e.deadline = "Deadline rejalashtirilgan kundan oldin bo‘lishi mumkin emas";
  if (f.deadlineTime && !f.deadline) e.deadlineTime = "Avval deadline sanasini tanlang";

  if (f.startTime && !e.duration) {
    const s = toMin(f.startTime);
    if (s + d > 1440) e.startTime = "Vazifa yarim tundan oshib ketadi";
    else if (f.date && f.status !== "done") {
      const conflict = checkConflict({
        dateKey: f.date, start: s, end: s + d, taskId: ctx.id,
        tasks: ctx.tasks, routine: ctx.routine, settings: ctx.settings,
      });
      if (conflict) e.startTime = `Vaqt to‘qnashuvi: ${conflict}`;
    }
  }
  return e;
}

export default function TaskModal() {
  const { taskModal, closeTaskModal, addTask, updateTask, deleteTask, confirm, toast, tasks, routine, settings } = useApp();
  const editing = taskModal?.task || null;
  const [form, setForm] = useState(() => ({ ...EMPTY, ...(editing || {}), ...(taskModal?.defaults || {}) }));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState(false);

  const set = (k, v) => {
    const next = { ...form, [k]: v };
    setForm(next);
    if (touched) setErrors(validate(next, { id: editing?.id, tasks, routine, settings }));
  };

  const submit = (ev) => {
    ev.preventDefault();
    setTouched(true);
    const errs = validate(form, { id: editing?.id, tasks, routine, settings });
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast("Formada xatoliklar bor — qizil maydonlarni tekshiring", "error");
      return;
    }
    const data = {
      title: form.title, description: form.description, category: form.category, priority: form.priority,
      date: form.date, startTime: form.startTime, deadline: form.deadline, deadlineTime: form.deadlineTime,
      duration: Number(form.duration), status: form.status,
    };
    if (editing) {
      updateTask(editing.id, data);
      toast("Vazifa yangilandi");
    } else {
      addTask(data);
      toast(form.date && form.startTime ? "Vazifa qo‘shildi va jadvalga joylandi" : "Vazifa qo‘shildi. Smart Planner orqali kuningizga joylang");
    }
    closeTaskModal();
  };

  const remove = async () => {
    const ok = await confirm({
      title: "Vazifani o‘chirish",
      message: `“${editing.title}” vazifasi butunlay o‘chiriladi. Davom etasizmi?`,
      confirmText: "O‘chirish",
      danger: true,
    });
    if (ok) {
      deleteTask(editing.id);
      toast("Vazifa o‘chirildi", "info");
      closeTaskModal();
    }
  };

  return (
    <Modal
      title={editing ? "Vazifani tahrirlash" : "Yangi vazifa"}
      onClose={closeTaskModal}
      width={640}
      footer={
        <>
          {editing && (
            <button type="button" className="btn ghost danger-text mr-auto" onClick={remove}>
              <Trash2 size={16} /> O‘chirish
            </button>
          )}
          <button type="button" className="btn ghost" onClick={closeTaskModal}>Bekor qilish</button>
          <button type="submit" form="task-form" className="btn primary">
            <Save size={16} /> {editing ? "Saqlash" : "Qo‘shish"}
          </button>
        </>
      }
    >
      <form id="task-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Vazifa nomi *" error={errors.title} full>
          <input
            autoFocus
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="Masalan: Ingliz tili — 30 ta yangi so‘z"
            maxLength={140}
          />
        </Field>

        <Field label="Qisqacha izoh" error={errors.description} full>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Ixtiyoriy: nima qilish kerakligi haqida"
          />
        </Field>

        <Field label="Kategoriya">
          <select value={form.category} onChange={(e) => set("category", e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </Field>

        <Field label="Muhimlik darajasi">
          <div className="choice-row">
            {PRIORITIES.map((p) => (
              <button
                type="button"
                key={p.id}
                className={`choice priority-${p.id} ${form.priority === p.id ? "active" : ""}`}
                onClick={() => set("priority", p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Davomiyligi (daqiqa) *" error={errors.duration} hint={form.duration && !errors.duration ? formatDuration(Number(form.duration)) : ""} full>
          <div className="duration-row">
            <input
              type="number"
              min={5}
              max={720}
              step={5}
              value={form.duration}
              onChange={(e) => set("duration", e.target.value === "" ? "" : Number(e.target.value))}
            />
            <div className="chips">
              {DURATION_PRESETS.map((d) => (
                <button type="button" key={d} className={`chip ${Number(form.duration) === d ? "active" : ""}`} onClick={() => set("duration", d)}>
                  {formatDuration(d)}
                </button>
              ))}
            </div>
          </div>
        </Field>

        <Field label="Rejalashtirilgan kun" hint="Bo‘sh qoldirsangiz, Smart Planner o‘zi kun tanlaydi">
          <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>

        <Field label="Boshlash vaqti (ixtiyoriy)" error={errors.startTime} hint="Kun bilan birga berilsa — aniq shu vaqtga qo‘yiladi">
          <div className="input-with-clear">
            <input type="time" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} />
            {form.startTime && (
              <button type="button" className="link-btn" onClick={() => set("startTime", "")}>Tozalash</button>
            )}
          </div>
        </Field>

        <Field label="Deadline (oxirgi muddat)" error={errors.deadline}>
          <input type="date" value={form.deadline} onChange={(e) => set("deadline", e.target.value)} />
        </Field>

        <Field label="Deadline vaqti (ixtiyoriy)" error={errors.deadlineTime}>
          <input type="time" value={form.deadlineTime} onChange={(e) => set("deadlineTime", e.target.value)} />
        </Field>

        <Field label="Holati" full>
          <div className="choice-row">
            {STATUSES.map((s) => (
              <button
                type="button"
                key={s.id}
                className={`choice status-${s.id} ${form.status === s.id ? "active" : ""}`}
                onClick={() => set("status", s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </Field>
      </form>
    </Modal>
  );
}
