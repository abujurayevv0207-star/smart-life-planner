// SMART PLANNER algoritmi.
// Vaqtlar kun boshidan boshlab daqiqalarda (0..1440) hisoblanadi.
//
// Asosiy g‘oya:
// 1) Kunning bo‘sh oynalari olinadi (Sozlamalardagi bo‘sh vaqtlar ∩ kun boshlanishi/tugashi).
// 2) Ulardan doimiy kun tartibi (ovqat, uyqu, dam olish, odatlar), qulflangan va bajarilgan vazifalar ayiriladi.
// 3) Boshlash vaqti belgilangan vazifalar o‘z vaqtiga qo‘yiladi (agar bo‘sh bo‘lsa).
// 4) Qolgan vazifalar ustuvorlik balli bo‘yicha (muhimlik + deadline yaqinligi) saralanadi
//    va eng erta mos keladigan bo‘sh joyga joylashtiriladi. Har vazifadan keyin tanaffus qo‘shiladi.
// 5) Sig‘magan vazifalar uchun keyingi 14 kun ichidan birinchi bo‘sh joy taklif qilinadi.

import { toMin, fromMin, addDays, weekdayOf, todayKey, nowMin, diffDays, formatShort } from "./date";
import { priorityById } from "./constants";

/* ---------------- Interval yordamchilari ---------------- */

function subtract(intervals, [s, e]) {
  const out = [];
  for (const [a, b] of intervals) {
    if (e <= a || s >= b) {
      out.push([a, b]);
      continue;
    }
    if (s > a) out.push([a, s]);
    if (e < b) out.push([e, b]);
  }
  return out;
}

function subtractMany(intervals, blocks) {
  return blocks.reduce((acc, b) => subtract(acc, b), intervals);
}

function overlaps(a1, a2, b1, b2) {
  return a1 < b2 && b1 < a2;
}

const roundUp = (m, step = 5) => Math.ceil(m / step) * step;

/* ---------------- Kun tartibi (routine) ---------------- */

export function routineAppliesOn(item, dateKey) {
  if (item.active === false) return false;
  const wd = weekdayOf(dateKey);
  switch (item.repeat) {
    case "daily":
      return true;
    case "weekdays":
      return wd >= 1 && wd <= 5;
    case "weekends":
      return wd === 0 || wd === 6;
    case "custom":
      return (item.days || []).includes(wd);
    default:
      return true;
  }
}

// Kun tartibi elementlarini bloklarga aylantiradi. Yarim tundan o‘tadigan (masalan uyqu 23:00–07:00)
// element ikki qismga bo‘linadi: [23:00–24:00] va [00:00–07:00].
export function routineBlocksForDay(routine, dateKey) {
  const blocks = [];
  for (const item of routine) {
    if (!routineAppliesOn(item, dateKey)) continue;
    const s = toMin(item.startTime);
    const e = toMin(item.endTime);
    if (s === null || e === null) continue;
    if (e > s) {
      blocks.push({ ...item, start: s, end: e });
    } else if (e < s) {
      blocks.push({ ...item, start: s, end: 1440, part: "evening" });
      if (e > 0) blocks.push({ ...item, start: 0, end: e, part: "morning" });
    }
  }
  return blocks.sort((a, b) => a.start - b.start);
}

/* ---------------- Vazifa joylashuvi ---------------- */

// Vazifaning ma'lum kundagi vaqt oralig‘i (agar bo‘lsa)
export function getTaskSlot(task, dateKey) {
  if (task.schedule && task.schedule.date === dateKey) {
    return { start: task.schedule.start, end: task.schedule.end, locked: !!task.schedule.locked };
  }
  if (!task.schedule && task.date === dateKey && task.startTime) {
    const s = toMin(task.startTime);
    if (s !== null) return { start: s, end: Math.min(1440, s + Number(task.duration || 0)), locked: false, pending: true };
  }
  return null;
}

// Vazifa qaysi kunga tegishli (kalendar va statistika uchun)
export function taskDay(task) {
  return (task.schedule && task.schedule.date) || task.date || task.deadline || null;
}

export function taskScore(task, dateKey) {
  const p = priorityById(task.priority).weight * 100;
  let u = 0;
  if (task.deadline) {
    const d = diffDays(dateKey, task.deadline);
    if (d < 0) u = 350;
    else if (d === 0) u = 300;
    else if (d === 1) u = 200;
    else if (d <= 3) u = 120;
    else if (d <= 7) u = 50;
    else u = Math.max(0, 30 - d);
  }
  // Teng holatda qisqaroq vazifa oldinroq
  return p + u - Math.min(Number(task.duration) || 0, 240) / 24;
}

function baseWindows(settings) {
  const dayStart = toMin(settings.dayStart) ?? 420;
  const dayEnd = toMin(settings.dayEnd) ?? 1380;
  const wins = (settings.freeWindows || [])
    .map((w) => [Math.max(dayStart, toMin(w.start) ?? 0), Math.min(dayEnd, toMin(w.end) ?? 0)])
    .filter(([a, b]) => b > a);
  if (!wins.length) return [[dayStart, dayEnd]];
  // Kesishgan oynalarni birlashtirish
  wins.sort((a, b) => a[0] - b[0]);
  const merged = [wins[0].slice()];
  for (const [a, b] of wins.slice(1)) {
    const last = merged[merged.length - 1];
    if (a <= last[1]) last[1] = Math.max(last[1], b);
    else merged.push([a, b]);
  }
  return merged;
}

function gapAfter(duration, settings) {
  const focus = Number(settings.focusLength) || 90;
  return duration >= focus ? Number(settings.longBreak) || 0 : Number(settings.shortBreak) || 0;
}

// Kun uchun bo‘sh oraliqlar
export function freeIntervals(dateKey, { settings, routine, busy = [] }) {
  let free = baseWindows(settings);
  free = subtractMany(
    free,
    routineBlocksForDay(routine, dateKey).map((b) => [b.start, b.end])
  );
  const sb = Number(settings.shortBreak) || 0;
  free = subtractMany(
    free,
    busy.map(([s, e, dur]) => [s - sb, e + gapAfter(dur ?? e - s, settings)])
  );
  if (dateKey === todayKey()) free = subtract(free, [0, roundUp(nowMin())]);
  if (dateKey < todayKey()) free = [];
  return free.filter(([a, b]) => b - a >= 5);
}

function busyFromTasks(tasks, dateKey, excludeIds = new Set()) {
  const out = [];
  for (const t of tasks) {
    if (excludeIds.has(t.id)) continue;
    if (t.schedule && t.schedule.date === dateKey) out.push([t.schedule.start, t.schedule.end, t.schedule.end - t.schedule.start]);
  }
  return out;
}

function findSlot(free, duration, latestEnd = null) {
  if (latestEnd !== null) {
    for (const [a, b] of free) {
      if (b - a >= duration && a + duration <= latestEnd) return a;
    }
  }
  for (const [a, b] of free) {
    if (b - a >= duration) return a;
  }
  return null;
}

// Vazifa ushbu kunni rejalashtirishda qatnashadimi?
export function isCandidate(task, dateKey) {
  if (task.status === "done") return false;
  if (task.date && task.date > dateKey) return false;
  if (task.schedule && task.schedule.locked) return false;
  // Bugun yoki oldingi (lekin kelajakdagi) kunga allaqachon qo‘yilgan vazifani kechroq kunga tortib olmaymiz
  const s = task.schedule && task.schedule.date;
  if (s && s !== dateKey && s >= todayKey() && s < dateKey) return false;
  return true;
}

/**
 * Asosiy rejalashtirish funksiyasi.
 * @returns {{dateKey, placements, unscheduled, warnings, freeMinutes, plannedMinutes}}
 */
export function planDay({ tasks, routine, settings, dateKey }) {
  const warnings = [];
  const placements = [];
  const unscheduled = [];

  if (dateKey < todayKey()) {
    return {
      dateKey, placements, unscheduled,
      warnings: ["O‘tib ketgan kunni rejalashtirib bo‘lmaydi. Bugungi yoki kelgusi kunni tanlang."],
      freeMinutes: 0, plannedMinutes: 0,
    };
  }

  const candidates = tasks.filter((t) => isCandidate(t, dateKey));
  const candidateIds = new Set(candidates.map((t) => t.id));

  // Shu kunda saqlanib qoladiganlar: qulflangan va bajarilgan vazifalar
  const keptBusy = busyFromTasks(tasks, dateKey, candidateIds);

  let free = freeIntervals(dateKey, { settings, routine, busy: keptBusy });
  const freeMinutes = free.reduce((s, [a, b]) => s + (b - a), 0);
  const sb = Number(settings.shortBreak) || 0;

  const reserve = (start, end, dur) => {
    free = subtract(free, [start - sb, end + gapAfter(dur, settings)]).filter(([a, b]) => b - a >= 5);
  };

  // 1) Aniq boshlash vaqti bor vazifalar
  const fixed = candidates
    .filter((t) => t.startTime && (!t.date || t.date === dateKey))
    .sort((a, b) => toMin(a.startTime) - toMin(b.startTime));
  const flexible = candidates.filter((t) => !fixed.includes(t));

  for (const t of fixed) {
    const dur = Number(t.duration) || 30;
    const s = toMin(t.startTime);
    const e = s + dur;
    const fits = free.some(([a, b]) => s >= a && e <= b);
    if (fits) {
      placements.push({ taskId: t.id, start: s, end: e, fixed: true });
      reserve(s, e, dur);
    } else {
      warnings.push(
        `“${t.title}” uchun belgilangan ${t.startTime} vaqti band yoki bo‘sh vaqtdan tashqarida — boshqa bo‘sh joyga ko‘chirildi.`
      );
      flexible.push(t);
    }
  }

  // 2) Qolganlari — ustuvorlik bo‘yicha
  flexible.sort((a, b) => taskScore(b, dateKey) - taskScore(a, dateKey));

  for (const t of flexible) {
    const dur = Number(t.duration) || 30;
    const latestEnd = t.deadline === dateKey && t.deadlineTime ? toMin(t.deadlineTime) : null;
    const start = findSlot(free, dur, latestEnd);
    if (start === null) {
      const longest = free.reduce((m, [a, b]) => Math.max(m, b - a), 0);
      unscheduled.push({
        taskId: t.id,
        reason:
          longest === 0
            ? "Bu kunda bo‘sh vaqt qolmadi"
            : `Eng uzun bo‘sh oraliq ${longest} daqiqa, vazifaga esa ${dur} daqiqa kerak`,
      });
      continue;
    }
    const end = start + dur;
    placements.push({ taskId: t.id, start, end, fixed: false });
    reserve(start, end, dur);
    if (latestEnd !== null && end > latestEnd) {
      warnings.push(`“${t.title}” deadline vaqtidan (${t.deadlineTime}) keyin tugaydi — muddatni qayta ko‘rib chiqing.`);
    }
    if (t.deadline && t.deadline < dateKey) {
      warnings.push(`“${t.title}” muddati o‘tib ketgan (${formatShort(t.deadline)}). Unga birinchi navbatda e'tibor bering.`);
    }
  }

  // 3) Sig‘maganlar uchun keyingi bo‘sh joy taklifi
  if (unscheduled.length) {
    warnings.unshift(
      `${unscheduled.length} ta vazifa bu kunga sig‘madi. Ular uchun keyingi bo‘sh vaqtlar taklif qilindi.`
    );
    const extraBusy = {}; // kun -> qo‘shimcha band bloklar (takliflar bir-biriga to‘qnashmasligi uchun)
    for (const u of unscheduled) {
      const t = tasks.find((x) => x.id === u.taskId);
      const dur = Number(t.duration) || 30;
      for (let i = 1; i <= 14; i++) {
        const day = addDays(dateKey, i);
        const busy = [
          ...busyFromTasks(tasks, day, new Set([t.id])),
          ...(extraBusy[day] || []),
        ];
        const f = freeIntervals(day, { settings, routine, busy });
        const s = findSlot(f, dur);
        if (s !== null) {
          u.suggestion = { date: day, start: s, end: s + dur };
          extraBusy[day] = [...(extraBusy[day] || []), [s, s + dur, dur]];
          if (t.deadline && day > t.deadline) {
            u.reason += ". Diqqat: taklif qilingan kun deadline’dan keyin";
          }
          break;
        }
      }
      if (!u.suggestion) u.reason += ". Keyingi 14 kunda ham mos bo‘sh joy topilmadi";
    }
  }

  placements.sort((a, b) => a.start - b.start);
  const plannedMinutes = placements.reduce((s, p) => s + (p.end - p.start), 0);
  return { dateKey, placements, unscheduled, warnings, freeMinutes, plannedMinutes };
}

/**
 * Qo‘lda o‘zgartirilgan vaqt uchun to‘qnashuvni tekshiradi.
 * @returns {string|null} xatolik matni yoki null
 */
export function checkConflict({ dateKey, start, end, taskId, tasks, routine, settings }) {
  if (start === null || end === null || Number.isNaN(start) || Number.isNaN(end)) return "Vaqt noto‘g‘ri kiritilgan";
  if (end <= start) return "Tugash vaqti boshlanish vaqtidan keyin bo‘lishi kerak";
  if (end > 1440) return "Vazifa yarim tundan oshib ketmasligi kerak";
  const dayStart = toMin(settings.dayStart) ?? 0;
  const dayEnd = toMin(settings.dayEnd) ?? 1440;
  if (start < dayStart || end > dayEnd) {
    return `Vaqt kun chegarasidan tashqarida (${settings.dayStart}–${settings.dayEnd})`;
  }
  for (const b of routineBlocksForDay(routine, dateKey)) {
    if (overlaps(start, end, b.start, b.end)) {
      return `“${b.title}” (${fromMin(b.start)}–${fromMin(b.end)}) bilan to‘qnashadi`;
    }
  }
  for (const t of tasks) {
    if (t.id === taskId) continue;
    const slot = getTaskSlot(t, dateKey);
    if (slot && overlaps(start, end, slot.start, slot.end)) {
      return `“${t.title}” vazifasi (${fromMin(slot.start)}–${fromMin(slot.end)}) bilan to‘qnashadi`;
    }
  }
  return null;
}

// Kun uchun to‘liq vaqt jadvali: kun tartibi + vazifalar
export function buildTimeline(dateKey, tasks, routine) {
  const items = routineBlocksForDay(routine, dateKey).map((b) => ({
    kind: "routine",
    id: `${b.id}-${b.part || "main"}`,
    routineId: b.id,
    title: b.title,
    type: b.type,
    start: b.start,
    end: b.end,
  }));
  for (const t of tasks) {
    const slot = getTaskSlot(t, dateKey);
    if (slot) items.push({ kind: "task", id: t.id, task: t, title: t.title, start: slot.start, end: slot.end, locked: slot.locked, pending: slot.pending });
  }
  return items.sort((a, b) => a.start - b.start || (a.kind === "routine" ? -1 : 1));
}
