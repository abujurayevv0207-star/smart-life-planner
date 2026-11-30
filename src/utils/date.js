// Sana va vaqt bilan ishlash uchun yordamchi funksiyalar.
// Barcha sanalar "YYYY-MM-DD" (mahalliy vaqt) ko‘rinishidagi kalit sifatida saqlanadi.

export const WEEKDAYS = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
export const WEEKDAYS_SHORT = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];
export const MONTHS = [
  "Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun",
  "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr",
];

const pad = (n) => String(n).padStart(2, "0");

export function toKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey() {
  return toKey(new Date());
}

export function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export function diffDays(fromK, toK) {
  const a = fromKey(fromK);
  const b = fromKey(toK);
  return Math.round((b - a) / 86400000);
}

export function weekdayOf(key) {
  return fromKey(key).getDay();
}

// Hafta dushanbadan boshlanadi
export function startOfWeek(key) {
  const wd = weekdayOf(key);
  const shift = wd === 0 ? -6 : 1 - wd;
  return addDays(key, shift);
}

export function weekDays(key) {
  const start = startOfWeek(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

// Oylik kalendar uchun 6x7 katak
export function monthGrid(year, month) {
  const first = toKey(new Date(year, month, 1));
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function formatLong(key) {
  const d = fromKey(key);
  return `${d.getDate()}-${MONTHS[d.getMonth()].toLowerCase()}, ${d.getFullYear()}`;
}

export function formatShort(key) {
  if (!key) return "—";
  const d = fromKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3).toLowerCase()}`;
}

export function relativeDay(key) {
  if (!key) return "";
  const diff = diffDays(todayKey(), key);
  if (diff === 0) return "Bugun";
  if (diff === 1) return "Ertaga";
  if (diff === -1) return "Kecha";
  if (diff < 0) return `${Math.abs(diff)} kun oldin`;
  return `${diff} kundan keyin`;
}

// "HH:MM" <-> daqiqa
export function toMin(hhmm) {
  if (!hhmm || typeof hhmm !== "string" || !hhmm.includes(":")) return null;
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function fromMin(min) {
  const m = Math.max(0, Math.min(1440, Math.round(min)));
  if (m === 1440) return "24:00";
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

export function nowMin() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

export function formatDuration(min) {
  const m = Math.round(min || 0);
  if (m < 60) return `${m} daq`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} soat ${r} daq` : `${h} soat`;
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Xayrli tun";
  if (h < 12) return "Xayrli tong";
  if (h < 18) return "Xayrli kun";
  return "Xayrli kech";
}

export function dayOfYear(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date - start) / 86400000);
}
