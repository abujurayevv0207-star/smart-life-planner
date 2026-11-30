// Statistika va samaradorlik hisob-kitoblari
import { addDays, todayKey, weekdayOf, WEEKDAYS_SHORT, formatShort } from "./date";
import { taskDay } from "./scheduler";
import { CATEGORIES, STREAK_THRESHOLD } from "./constants";

export function tasksOnDay(tasks, dateKey) {
  return tasks.filter((t) => taskDay(t) === dateKey);
}

export function dayStats(tasks, dateKey) {
  const list = tasksOnDay(tasks, dateKey);
  const done = list.filter((t) => t.status === "done").length;
  const total = list.length;
  return {
    date: dateKey,
    total,
    done,
    pending: total - done,
    percent: total ? Math.round((done / total) * 100) : 0,
  };
}

export function rangeStats(tasks, endKey, days) {
  return Array.from({ length: days }, (_, i) => {
    const key = addDays(endKey, i - days + 1);
    const s = dayStats(tasks, key);
    return { ...s, label: days <= 7 ? WEEKDAYS_SHORT[weekdayOf(key)] : formatShort(key) };
  });
}

export function summary(list) {
  const total = list.reduce((s, d) => s + d.total, 0);
  const done = list.reduce((s, d) => s + d.done, 0);
  return { total, done, percent: total ? Math.round((done / total) * 100) : 0 };
}

// Ketma-ket muvaffaqiyatli kunlar: kamida 1 vazifa rejalashtirilgan va >= STREAK_THRESHOLD% bajarilgan.
// Bugun hali tugamagan bo‘lsa, kechadan boshlab sanaladi (bugun muvaffaqiyatli bo‘lsa, u ham qo‘shiladi).
export function computeStreak(tasks) {
  const ok = (k) => {
    const s = dayStats(tasks, k);
    return s.total > 0 && s.percent >= STREAK_THRESHOLD;
  };
  const today = todayKey();
  let streak = ok(today) ? 1 : 0;
  let cursor = addDays(today, -1);
  for (let i = 0; i < 365; i++) {
    if (!ok(cursor)) break;
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function bestStreak(tasks) {
  const days = [...new Set(tasks.map(taskDay).filter(Boolean))].sort();
  if (!days.length) return 0;
  let best = 0;
  let cur = 0;
  let key = days[0];
  const last = days[days.length - 1] > todayKey() ? todayKey() : days[days.length - 1];
  while (key <= last) {
    const s = dayStats(tasks, key);
    if (s.total > 0 && s.percent >= STREAK_THRESHOLD) {
      cur++;
      best = Math.max(best, cur);
    } else cur = 0;
    key = addDays(key, 1);
  }
  return best;
}

// Kategoriya bo‘yicha sarflangan vaqt (bajarilgan vazifalar, daqiqa)
export function categoryMinutes(tasks, fromKey, toKey, onlyDone = true) {
  const map = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  for (const t of tasks) {
    const d = taskDay(t);
    if (!d || d < fromKey || d > toKey) continue;
    if (onlyDone && t.status !== "done") continue;
    map[t.category in map ? t.category : "other"] += Number(t.duration) || 0;
  }
  return CATEGORIES.map((c) => ({ ...c, minutes: map[c.id] })).filter((c) => c.minutes > 0);
}
