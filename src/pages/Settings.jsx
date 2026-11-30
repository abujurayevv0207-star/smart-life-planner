import { useRef, useState } from "react";
import { Save, Sun, Moon, Monitor, Download, Upload, RotateCcw, Trash2, Plus, X, User, Clock, Coffee, Palette, Database } from "lucide-react";
import { useApp } from "../context/AppContext";
import { PageHeader, Field, Segmented } from "../components/ui";
import { toMin } from "../utils/date";
import { uid } from "../utils/storage";

const THEMES = [
  { id: "light", label: "Yorug‘", icon: Sun },
  { id: "dark", label: "Qorong‘i", icon: Moon },
  { id: "system", label: "Tizim", icon: Monitor },
];

function validate(f) {
  const e = {};
  if (!f.name.trim()) e.name = "Ismingizni kiriting";
  else if (f.name.trim().length > 30) e.name = "Ism 30 ta belgidan oshmasin";
  const ds = toMin(f.dayStart);
  const de = toMin(f.dayEnd);
  if (ds === null) e.dayStart = "Vaqtni kiriting";
  if (de === null) e.dayEnd = "Vaqtni kiriting";
  if (ds !== null && de !== null && de - ds < 120) e.dayEnd = "Kun tugashi boshlanishidan kamida 2 soat keyin bo‘lsin";
  const wErr = {};
  f.freeWindows.forEach((w) => {
    const s = toMin(w.start);
    const en = toMin(w.end);
    if (s === null || en === null) wErr[w.id] = "Ikkala vaqtni kiriting";
    else if (en <= s) wErr[w.id] = "Tugash boshlanishdan keyin bo‘lsin";
    else if (ds !== null && de !== null && (s < ds || en > de)) wErr[w.id] = `Kun chegarasi ichida bo‘lsin (${f.dayStart}–${f.dayEnd})`;
  });
  if (Object.keys(wErr).length) e.windows = wErr;
  const num = (v, min, max, key, label) => {
    const n = Number(v);
    if (v === "" || !Number.isInteger(n) || n < min || n > max) e[key] = `${label}: ${min}–${max} oralig‘idagi butun son`;
  };
  num(f.focusLength, 25, 240, "focusLength", "Diqqat bloki");
  num(f.shortBreak, 0, 60, "shortBreak", "Qisqa tanaffus");
  num(f.longBreak, 0, 120, "longBreak", "Uzun tanaffus");
  return e;
}

export default function Settings() {
  const { settings, updateSettings, exportData, importData, resetDemo, clearAll, confirm, toast, tasks, routine } = useApp();
  const [form, setForm] = useState(() => ({ ...settings, freeWindows: (settings.freeWindows || []).map((w) => ({ ...w })) }));
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setWin = (id, k, v) => setForm((f) => ({ ...f, freeWindows: f.freeWindows.map((w) => (w.id === id ? { ...w, [k]: v } : w)) }));
  const addWin = () => set("freeWindows", [...form.freeWindows, { id: uid("fw"), start: "18:00", end: "21:00" }]);
  const removeWin = (id) => set("freeWindows", form.freeWindows.filter((w) => w.id !== id));

  const save = (ev) => {
    ev.preventDefault();
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length) {
      toast("Sozlamalarda xatolik bor — qizil maydonlarni tekshiring", "error");
      return;
    }
    updateSettings({
      name: form.name.trim(),
      dayStart: form.dayStart,
      dayEnd: form.dayEnd,
      freeWindows: form.freeWindows,
      focusLength: Number(form.focusLength),
      shortBreak: Number(form.shortBreak),
      longBreak: Number(form.longBreak),
    });
    toast("Sozlamalar saqlandi");
  };

  const onImport = (ev) => {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast("Fayl juda katta (5 MB dan oshmasin)", "error");
    const reader = new FileReader();
    reader.onload = async () => {
      let data;
      try {
        data = JSON.parse(reader.result);
      } catch {
        toast("JSON faylni o‘qib bo‘lmadi", "error");
        return;
      }
      const ok = await confirm({
        title: "Ma'lumotlarni import qilish",
        message: "Joriy barcha ma'lumotlar fayldagi ma'lumotlar bilan almashtiriladi. Davom etasizmi?",
        confirmText: "Import qilish",
      });
      if (!ok) return;
      const err = importData(data);
      if (err) toast(err, "error");
      else {
        toast("Ma'lumotlar muvaffaqiyatli import qilindi");
        setForm({ ...data.settings, freeWindows: data.settings.freeWindows || [] });
      }
    };
    reader.readAsText(file);
  };

  const onReset = async () => {
    const ok = await confirm({
      title: "Demo ma'lumotlarni tiklash",
      message: "Barcha joriy vazifalar va kun tartibi o‘chirilib, namunaviy ma'lumotlar yuklanadi.",
      confirmText: "Tiklash",
      danger: true,
    });
    if (ok) {
      resetDemo();
      toast("Demo ma'lumotlar yuklandi", "info");
      setTimeout(() => window.location.reload(), 300);
    }
  };

  const onClear = async () => {
    const ok = await confirm({
      title: "Barcha ma'lumotlarni tozalash",
      message: `${tasks.length} ta vazifa va ${routine.length} ta kun tartibi elementi butunlay o‘chiriladi. Bu amalni qaytarib bo‘lmaydi. Avval eksport qilib olishni tavsiya qilamiz.`,
      confirmText: "Hammasini o‘chirish",
      danger: true,
    });
    if (ok) {
      clearAll();
      toast("Barcha ma'lumotlar tozalandi", "info");
    }
  };

  return (
    <div className="page">
      <PageHeader title="Sozlamalar" subtitle="Profil, kun chegaralari, bo‘sh vaqtlar, mavzu va ma'lumotlar" />

      <form className="settings-grid" onSubmit={save} noValidate>
        <section className="card">
          <h3 className="section-title"><User size={17} /> Profil</h3>
          <Field label="Ismingiz" error={errors.name}>
            <input value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={40} />
          </Field>
        </section>

        <section className="card">
          <h3 className="section-title"><Palette size={17} /> Ko‘rinish</h3>
          <Field label="Mavzu">
            <Segmented
              options={THEMES}
              value={settings.theme}
              onChange={(t) => { updateSettings({ theme: t }); set("theme", t); }}
            />
          </Field>
        </section>

        <section className="card">
          <h3 className="section-title"><Clock size={17} /> Kun chegaralari va bo‘sh vaqtlar</h3>
          <div className="form-grid">
            <Field label="Kun boshlanishi" error={errors.dayStart}>
              <input type="time" value={form.dayStart} onChange={(e) => set("dayStart", e.target.value)} />
            </Field>
            <Field label="Kun tugashi" error={errors.dayEnd}>
              <input type="time" value={form.dayEnd} onChange={(e) => set("dayEnd", e.target.value)} />
            </Field>
          </div>
          <div className="field-label mt">Vazifalar uchun bo‘sh vaqt oynalari</div>
          <p className="muted small">Smart Planner vazifalarni faqat shu oynalar ichiga (kun tartibidan tashqari vaqtga) joylaydi. Bo‘sh qoldirilsa — butun kun ishlatiladi.</p>
          <div className="windows">
            {form.freeWindows.map((w) => (
              <div key={w.id} className="window-row">
                <input type="time" value={w.start} onChange={(e) => setWin(w.id, "start", e.target.value)} aria-label="Boshlanish" />
                <span>—</span>
                <input type="time" value={w.end} onChange={(e) => setWin(w.id, "end", e.target.value)} aria-label="Tugash" />
                <button type="button" className="icon-btn danger" onClick={() => removeWin(w.id)} aria-label="O‘chirish"><X size={16} /></button>
                {errors.windows?.[w.id] && <span className="field-error full-row">{errors.windows[w.id]}</span>}
              </div>
            ))}
            <button type="button" className="btn ghost sm" onClick={addWin}><Plus size={15} /> Oyna qo‘shish</button>
          </div>
        </section>

        <section className="card">
          <h3 className="section-title"><Coffee size={17} /> Ishlash va dam olish vaqti</h3>
          <div className="form-grid">
            <Field label="Diqqat bloki (daqiqa)" error={errors.focusLength} hint="Shundan uzun vazifadan keyin uzun tanaffus" full>
              <input type="number" min={25} max={240} step={5} value={form.focusLength} onChange={(e) => set("focusLength", e.target.value === "" ? "" : Number(e.target.value))} />
            </Field>
            <Field label="Qisqa tanaffus (daqiqa)" error={errors.shortBreak}>
              <input type="number" min={0} max={60} step={5} value={form.shortBreak} onChange={(e) => set("shortBreak", e.target.value === "" ? "" : Number(e.target.value))} />
            </Field>
            <Field label="Uzun tanaffus (daqiqa)" error={errors.longBreak}>
              <input type="number" min={0} max={120} step={5} value={form.longBreak} onChange={(e) => set("longBreak", e.target.value === "" ? "" : Number(e.target.value))} />
            </Field>
          </div>
          <p className="muted small">Ovqatlanish va dam olish vaqtlarini “Kun tartibi” bo‘limida belgilang.</p>
        </section>

        <div className="settings-save">
          <button type="submit" className="btn primary lg"><Save size={17} /> Sozlamalarni saqlash</button>
        </div>
      </form>

      <section className="card mt">
        <h3 className="section-title"><Database size={17} /> Ma'lumotlar</h3>
        <p className="muted small">Barcha ma'lumotlar brauzeringizning LocalStorage xotirasida avtomatik saqlanadi. Zaxira nusxa olish uchun eksport qiling.</p>
        <div className="data-actions">
          <button className="btn ghost" onClick={() => { exportData(); toast("Ma'lumotlar JSON faylga yuklab olindi"); }}><Download size={16} /> Eksport (JSON)</button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}><Upload size={16} /> Import</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
          <button className="btn ghost" onClick={onReset}><RotateCcw size={16} /> Demo ma'lumotlarni tiklash</button>
          <button className="btn danger" onClick={onClear}><Trash2 size={16} /> Hammasini tozalash</button>
        </div>
      </section>
    </div>
  );
}
