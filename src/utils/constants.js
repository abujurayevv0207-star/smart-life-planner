// Ilova bo‘ylab ishlatiladigan doimiy qiymatlar.
// Kategoriya ranglari CSS o‘zgaruvchilari orqali beriladi (light/dark rejimda alohida qiymat).

export const CATEGORIES = [
  { id: "study", label: "O‘qish", color: "var(--cat-1)" },
  { id: "work", label: "Ish", color: "var(--cat-2)" },
  { id: "coding", label: "Dasturlash", color: "var(--cat-3)" },
  { id: "english", label: "Ingliz tili", color: "var(--cat-4)" },
  { id: "sport", label: "Sport", color: "var(--cat-5)" },
  { id: "personal", label: "Shaxsiy ishlar", color: "var(--cat-6)" },
  { id: "other", label: "Boshqa", color: "var(--cat-7)" },
];

export const categoryById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

export const PRIORITIES = [
  { id: "high", label: "Yuqori", weight: 3 },
  { id: "medium", label: "O‘rta", weight: 2 },
  { id: "low", label: "Past", weight: 1 },
];

export const priorityById = (id) => PRIORITIES.find((p) => p.id === id) || PRIORITIES[1];

export const STATUSES = [
  { id: "todo", label: "Bajarilmagan" },
  { id: "in_progress", label: "Jarayonda" },
  { id: "done", label: "Bajarildi" },
];

export const statusById = (id) => STATUSES.find((s) => s.id === id) || STATUSES[0];

export const DURATION_PRESETS = [15, 30, 45, 60, 90, 120, 180];

export const ROUTINE_TYPES = [
  { id: "habit", label: "Odat / mashg‘ulot" },
  { id: "meal", label: "Ovqatlanish" },
  { id: "rest", label: "Dam olish" },
  { id: "sleep", label: "Uyqu" },
  { id: "fixed", label: "Doimiy band vaqt" },
];

export const routineTypeById = (id) => ROUTINE_TYPES.find((t) => t.id === id) || ROUTINE_TYPES[0];

export const REPEAT_OPTIONS = [
  { id: "daily", label: "Har kuni" },
  { id: "weekdays", label: "Ish kunlari (Du–Ju)" },
  { id: "weekends", label: "Dam olish kunlari (Sh–Ya)" },
  { id: "custom", label: "Tanlangan kunlar" },
];

// Streak uchun: kun "muvaffaqiyatli" hisoblanadigan minimal bajarilish foizi
export const STREAK_THRESHOLD = 80;

export const QUOTES = [
  "Katta natijalar kichik, lekin har kungi qadamlardan boshlanadi.",
  "Rejasiz kun — shamolda qolgan qog‘oz. Bugun yo‘nalishni o‘zing tanla.",
  "Eng qiyin vazifani birinchi bajar — qolgani yengil ko‘rinadi.",
  "Intizom — bu o‘zingga bergan va bajargan va’dalaring yig‘indisi.",
  "Mukammallikni kutma. Boshla, keyin yaxshila.",
  "Vaqt — eng qimmat resurs. Uni ongli ravishda sarfla.",
  "Bugungi sa’y-harakatlaring ertangi muvaffaqiyatingning poydevori.",
  "Bir soat diqqat bilan ishlash uch soat chalg‘ib ishlashdan afzal.",
  "Har bir bajarilgan vazifa — o‘zingga bo‘lgan ishonchning yana bir g‘ishti.",
  "Dam olish ham rejaning bir qismi. Charchagan aql yaxshi ishlamaydi.",
  "Maqsading aniq bo‘lsa, yo‘l albatta topiladi.",
  "Kichik g‘alabalarni nishonla — ular katta g‘alabaga olib boradi.",
  "Bugun qilganing — kecha orzu qilganing edi.",
  "Diqqat qayerda bo‘lsa, natija o‘sha yerda bo‘ladi.",
];

export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "tasks", label: "Mening vazifalarim" },
  { id: "planner", label: "Smart Planner" },
  { id: "calendar", label: "Kalendar" },
  { id: "routine", label: "Kun tartibi" },
  { id: "statistics", label: "Statistika" },
  { id: "settings", label: "Sozlamalar" },
];
