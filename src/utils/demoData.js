// Birinchi ochilishda ko‘rinadigan namunaviy ma'lumotlar.
// Sanalar har doim bugungi kunga nisbatan yaratiladi.
import { todayKey, addDays, toMin, nowMin } from "./date";
import { uid } from "./storage";

export const DEFAULT_SETTINGS = {
  name: "Do‘stim",
  dayStart: "06:30",
  dayEnd: "23:00",
  freeWindows: [{ id: "fw1", start: "08:00", end: "22:30" }],
  focusLength: 90,
  shortBreak: 10,
  longBreak: 20,
  theme: "light",
};

export function demoRoutine() {
  const r = (title, startTime, endTime, type, repeat = "daily", days = []) => ({
    id: uid("r"), title, startTime, endTime, type, repeat, days, active: true,
  });
  return [
    r("Uyg‘onish", "06:30", "06:45", "habit"),
    r("Ertalabki mashqlar", "06:45", "07:15", "habit"),
    r("Nonushta", "07:15", "07:45", "meal"),
    r("Tushlik", "13:00", "13:45", "meal"),
    r("Sport zali", "18:00", "19:00", "habit", "custom", [1, 3, 5]),
    r("Kechki ovqat", "19:00", "19:45", "meal"),
    r("Oila bilan dam olish", "21:30", "22:15", "rest"),
    r("Kitob o‘qish", "22:15", "22:45", "habit"),
    r("Uyqu", "23:00", "06:30", "sleep"),
  ];
}

// Oddiy deterministik tasodifiy sonlar generatori
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const HISTORY_POOL = [
  ["Ingliz tili: grammatika mashqlari", "english", 45],
  ["JavaScript: massiv metodlari", "coding", 60],
  ["Ish yig‘ilishiga tayyorgarlik", "work", 30],
  ["Universitet ma'ruzasini takrorlash", "study", 60],
  ["Yugurish 3 km", "sport", 30],
  ["Xonani tartibga keltirish", "personal", 30],
  ["Mijoz bilan qo‘ng‘iroq", "work", 30],
  ["React: hooklarni o‘rganish", "coding", 90],
  ["Ingliz tili: podkast tinglash", "english", 30],
  ["Matematika masalalari", "study", 60],
  ["Elektron pochtalarni ko‘rib chiqish", "work", 20],
  ["Ota-onamga qo‘ng‘iroq qilish", "personal", 20],
];

export function demoTasks() {
  const today = todayKey();
  const now = nowMin();
  const rand = seeded(42);
  const tasks = [];
  const make = (o) => ({
    id: uid("t"),
    title: o.title,
    description: o.description || "",
    category: o.category,
    priority: o.priority || "medium",
    date: o.date || "",
    startTime: o.startTime || "",
    deadline: o.deadline || "",
    deadlineTime: o.deadlineTime || "",
    duration: o.duration,
    status: o.status || "todo",
    schedule: o.schedule || null,
    createdAt: Date.now(),
    completedAt: o.status === "done" ? Date.now() : null,
  });

  // O‘tgan 21 kun — statistika uchun tarix
  for (let i = 21; i >= 1; i--) {
    const day = addDays(today, -i);
    const count = 2 + Math.floor(rand() * 3);
    let cursor = 8 * 60;
    for (let j = 0; j < count; j++) {
      const [title, category, duration] = HISTORY_POOL[Math.floor(rand() * HISTORY_POOL.length)];
      if (cursor >= 13 * 60 && cursor < 13 * 60 + 45) cursor = 14 * 60;
      const start = cursor;
      const end = start + duration;
      cursor = end + 15;
      // Oxirgi 10 kunda ba'zi vazifalar bajarilmay qolgan (statistika real ko‘rinishi uchun),
      // undan oldingilari bajarilgan — demo planner eski vazifalar bilan to‘lib ketmasligi uchun.
      const done = i > 10 ? true : rand() < 0.88;
      tasks.push(
        make({
          title, category, duration,
          priority: ["high", "medium", "low"][Math.floor(rand() * 3)],
          date: day,
          deadline: day,
          status: done ? "done" : "todo",
          schedule: { date: day, start, end, locked: false },
        })
      );
    }
  }

  // Bugungi rejalashtirilgan vazifalar
  const todayPlan = [
    { title: "Ingliz tili: 20 ta yangi so‘z", category: "english", priority: "high", s: "08:00", duration: 45, description: "Anki kartochkalari orqali takrorlash" },
    { title: "React loyihasi: kalendar komponenti", category: "coding", priority: "high", s: "09:00", duration: 120, description: "Oylik ko‘rinish va kun tanlash funksiyasi" },
    { title: "Haftalik hisobotni tayyorlash", category: "work", priority: "medium", s: "11:20", duration: 60 },
    { title: "Algoritmlar bo‘yicha maqola o‘qish", category: "study", priority: "medium", s: "14:00", duration: 60 },
    { title: "Uy uchun xarid qilish", category: "personal", priority: "low", s: "16:30", duration: 45, description: "Non, sut, meva, sabzavot" },
  ];
  for (const p of todayPlan) {
    const start = toMin(p.s);
    const end = start + p.duration;
    tasks.push(
      make({
        ...p,
        date: today,
        deadline: today,
        status: end <= now ? "done" : "todo",
        schedule: { date: today, start, end, locked: false },
      })
    );
  }

  // Hali rejalashtirilmagan vazifalar — "Kunimni rejalashtirish" tugmasi uchun
  tasks.push(
    make({ title: "Kurs topshirig‘i №3", category: "study", priority: "high", deadline: addDays(today, -1), duration: 90, status: "in_progress", description: "Muddati o‘tib ketgan — birinchi navbatda!" }),
    make({ title: "IELTS Listening testi", category: "english", priority: "high", deadline: addDays(today, 1), duration: 60, description: "Cambridge 18, Test 2" }),
    make({ title: "Portfolio saytini yangilash", category: "coding", priority: "medium", deadline: addDays(today, 3), duration: 90 }),
    make({ title: "Hujjatlarni tartiblash", category: "personal", priority: "low", deadline: addDays(today, 6), duration: 30 }),
    make({ title: "Yugurish 5 km", category: "sport", priority: "medium", date: addDays(today, 1), startTime: "20:00", deadline: addDays(today, 1), duration: 40 }),
    make({ title: "Oylik byudjetni ko‘rib chiqish", category: "personal", priority: "medium", deadline: addDays(today, 10), duration: 45 }),
    make({ title: "Jamoa bilan sprint rejasi", category: "work", priority: "high", date: addDays(today, 2), startTime: "10:00", deadline: addDays(today, 2), duration: 60 })
  );

  return tasks;
}

export function demoState() {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    routine: demoRoutine(),
    tasks: demoTasks(),
    routineLog: {},
    lastPlan: null,
  };
}

export function emptyState(settings) {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS, ...(settings || {}) },
    routine: [],
    tasks: [],
    routineLog: {},
    lastPlan: null,
  };
}
