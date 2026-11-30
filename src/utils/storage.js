// LocalStorage bilan xavfsiz ishlash
const KEY = "smart-life-planner:v1";

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.tasks) || !Array.isArray(data.routine) || !data.settings) return null;
    return data;
  } catch {
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* e'tiborsiz */
  }
}

export function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// Import qilingan JSON faylni tekshirish
export function validateImport(data) {
  if (!data || typeof data !== "object") return "Fayl formati noto‘g‘ri";
  if (!Array.isArray(data.tasks)) return "Faylda vazifalar ro‘yxati topilmadi";
  if (!Array.isArray(data.routine)) return "Faylda kun tartibi topilmadi";
  if (!data.settings || typeof data.settings !== "object") return "Faylda sozlamalar topilmadi";
  for (const t of data.tasks) {
    if (!t.id || !t.title) return "Ba'zi vazifalarda id yoki nom yo‘q";
  }
  return null;
}
