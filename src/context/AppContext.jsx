// Ilovaning markaziy holati: vazifalar, kun tartibi, sozlamalar, navigatsiya va bildirishnomalar.
// Har bir o‘zgarish avtomatik ravishda LocalStorage'ga saqlanadi.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { loadState, saveState, clearState, uid, validateImport } from "../utils/storage";
import { demoState, emptyState, DEFAULT_SETTINGS } from "../utils/demoData";
import { planDay } from "../utils/scheduler";
import { todayKey, toMin } from "../utils/date";
import { NAV_ITEMS } from "../utils/constants";

const AppContext = createContext(null);

function initialState() {
  const saved = loadState();
  if (saved) {
    return {
      ...saved,
      settings: { ...DEFAULT_SETTINGS, ...saved.settings },
      routineLog: saved.routineLog || {},
      lastPlan: saved.lastPlan || null,
    };
  }
  return demoState();
}

function readHash() {
  const id = window.location.hash.replace(/^#\/?/, "").split("?")[0];
  return NAV_ITEMS.some((n) => n.id === id) ? id : "dashboard";
}

export function AppProvider({ children }) {
  const [state, setState] = useState(initialState);
  const [page, setPage] = useState(readHash);
  const [pageParams, setPageParams] = useState({});
  const [toasts, setToasts] = useState([]);
  const [taskModal, setTaskModal] = useState(null); // { task?: obj, defaults?: obj }
  const [confirmState, setConfirmState] = useState(null);
  const toastTimers = useRef({});
  const stateRef = useRef(state);
  stateRef.current = state;

  /* ---------- Saqlash ---------- */
  useEffect(() => {
    if (!saveState(state)) {
      // LocalStorage to‘lgan yoki bloklangan bo‘lishi mumkin
      console.warn("Ma'lumotlarni saqlab bo‘lmadi");
    }
  }, [state]);

  /* ---------- Mavzu ---------- */
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const t = state.settings.theme;
      const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.dataset.theme = dark ? "dark" : "light";
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [state.settings.theme]);

  /* ---------- Navigatsiya ---------- */
  useEffect(() => {
    const onHash = () => setPage(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const navigate = useCallback((id, params = {}) => {
    setPageParams(params);
    if (readHash() !== id) window.location.hash = `/${id}`;
    setPage(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  /* ---------- Bildirishnomalar ---------- */
  const dismissToast = useCallback((id) => {
    setToasts((ts) => ts.filter((t) => t.id !== id));
    clearTimeout(toastTimers.current[id]);
    delete toastTimers.current[id];
  }, []);

  const toast = useCallback(
    (message, type = "success") => {
      const id = uid("toast");
      setToasts((ts) => [...ts.slice(-3), { id, message, type }]);
      toastTimers.current[id] = setTimeout(() => dismissToast(id), 3500);
    },
    [dismissToast]
  );

  const confirm = useCallback((opts) => {
    return new Promise((resolve) => {
      setConfirmState({
        ...opts,
        onClose: (result) => {
          setConfirmState(null);
          resolve(result);
        },
      });
    });
  }, []);

  /* ---------- Vazifalar ---------- */
  const addTask = useCallback((data) => {
    const task = {
      id: uid("t"),
      title: data.title.trim(),
      description: (data.description || "").trim(),
      category: data.category,
      priority: data.priority,
      date: data.date || "",
      startTime: data.startTime || "",
      deadline: data.deadline || "",
      deadlineTime: data.deadlineTime || "",
      duration: Number(data.duration),
      status: data.status || "todo",
      schedule: null,
      createdAt: Date.now(),
      completedAt: data.status === "done" ? Date.now() : null,
    };
    if (task.date && task.startTime) {
      const s = toMin(task.startTime);
      task.schedule = { date: task.date, start: s, end: Math.min(1440, s + task.duration), locked: true };
    }
    setState((st) => ({ ...st, tasks: [...st.tasks, task] }));
    return task;
  }, []);

  const updateTask = useCallback((id, patch) => {
    setState((st) => ({
      ...st,
      tasks: st.tasks.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...patch };
        if ("title" in patch) next.title = patch.title.trim();
        if ("duration" in patch) next.duration = Number(patch.duration);
        if ("status" in patch && patch.status !== t.status) {
          next.completedAt = patch.status === "done" ? Date.now() : null;
        }
        // Vaqtga oid maydonlar o‘zgarsa, jadvalni moslashtiramiz
        const timeChanged = ["date", "startTime", "duration"].some((k) => k in patch && patch[k] !== t[k]);
        if (timeChanged && !("schedule" in patch)) {
          if (next.date && next.startTime) {
            const s = toMin(next.startTime);
            next.schedule = { date: next.date, start: s, end: Math.min(1440, s + next.duration), locked: true };
          } else if (next.schedule) {
            const s = next.schedule.start;
            const dateOk = !next.date || next.date <= next.schedule.date;
            next.schedule = dateOk ? { ...next.schedule, end: Math.min(1440, s + next.duration) } : null;
          }
        }
        return next;
      }),
    }));
  }, []);

  const deleteTask = useCallback((id) => {
    setState((st) => ({ ...st, tasks: st.tasks.filter((t) => t.id !== id) }));
  }, []);

  const toggleDone = useCallback((id) => {
    setState((st) => ({
      ...st,
      tasks: st.tasks.map((t) =>
        t.id === id
          ? { ...t, status: t.status === "done" ? "todo" : "done", completedAt: t.status === "done" ? null : Date.now() }
          : t
      ),
    }));
  }, []);

  const setSchedule = useCallback((id, schedule) => {
    setState((st) => ({
      ...st,
      tasks: st.tasks.map((t) => (t.id === id ? { ...t, schedule, date: schedule ? schedule.date : t.date } : t)),
    }));
  }, []);

  /* ---------- Smart Planner ---------- */
  const runPlanner = useCallback((dateKey) => {
    const cur = stateRef.current;
    const result = planDay({ tasks: cur.tasks, routine: cur.routine, settings: cur.settings, dateKey });
    setState((st) => {
      const placed = new Map(result.placements.map((p) => [p.taskId, p]));
      const unplacedIds = new Set(result.unscheduled.map((u) => u.taskId));
      const tasks = st.tasks.map((t) => {
        const p = placed.get(t.id);
        if (p) return { ...t, schedule: { date: dateKey, start: p.start, end: p.end, locked: false } };
        // Avval shu kunga qo‘yilgan, endi sig‘magan vazifa jadvaldan olinadi
        if (unplacedIds.has(t.id) && t.schedule && t.schedule.date === dateKey && !t.schedule.locked) {
          return { ...t, schedule: null };
        }
        return t;
      });
      return { ...st, tasks, lastPlan: { ...result, createdAt: Date.now() } };
    });
    return result;
  }, []);

  const acceptSuggestion = useCallback((taskId) => {
    setState((st) => {
      const plan = st.lastPlan;
      const item = plan && plan.unscheduled.find((u) => u.taskId === taskId);
      if (!item || !item.suggestion) return st;
      const { date, start, end } = item.suggestion;
      return {
        ...st,
        tasks: st.tasks.map((t) => (t.id === taskId ? { ...t, date, schedule: { date, start, end, locked: true } } : t)),
        lastPlan: {
          ...plan,
          unscheduled: plan.unscheduled.map((u) => (u.taskId === taskId ? { ...u, accepted: true } : u)),
        },
      };
    });
  }, []);

  const clearPlan = useCallback(() => setState((st) => ({ ...st, lastPlan: null })), []);

  /* ---------- Kun tartibi ---------- */
  const addRoutine = useCallback((data) => {
    setState((st) => ({ ...st, routine: [...st.routine, { ...data, id: uid("r"), active: true }] }));
  }, []);

  const updateRoutine = useCallback((id, patch) => {
    setState((st) => ({ ...st, routine: st.routine.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  }, []);

  const deleteRoutine = useCallback((id) => {
    setState((st) => ({ ...st, routine: st.routine.filter((r) => r.id !== id) }));
  }, []);

  const toggleRoutineDone = useCallback((dateKey, id) => {
    setState((st) => {
      const list = st.routineLog[dateKey] || [];
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      return { ...st, routineLog: { ...st.routineLog, [dateKey]: next } };
    });
  }, []);

  /* ---------- Sozlamalar va ma'lumotlar ---------- */
  const updateSettings = useCallback((patch) => {
    setState((st) => ({ ...st, settings: { ...st.settings, ...patch } }));
  }, []);

  const exportData = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `smart-life-planner-${todayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [state]);

  const importData = useCallback((data) => {
    const err = validateImport(data);
    if (err) return err;
    setState({
      version: 1,
      settings: { ...DEFAULT_SETTINGS, ...data.settings },
      routine: data.routine,
      tasks: data.tasks,
      routineLog: data.routineLog || {},
      lastPlan: null,
    });
    return null;
  }, []);

  const resetDemo = useCallback(() => {
    clearState();
    setState((st) => ({ ...demoState(), settings: { ...demoState().settings, theme: st.settings.theme } }));
  }, []);

  const clearAll = useCallback(() => {
    clearState();
    setState((st) => emptyState({ name: st.settings.name, theme: st.settings.theme }));
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      page, pageParams, navigate,
      toasts, toast, dismissToast,
      confirmState, confirm,
      taskModal,
      openTaskModal: (opts = {}) => setTaskModal(opts),
      closeTaskModal: () => setTaskModal(null),
      addTask, updateTask, deleteTask, toggleDone, setSchedule,
      runPlanner, acceptSuggestion, clearPlan,
      addRoutine, updateRoutine, deleteRoutine, toggleRoutineDone,
      updateSettings, exportData, importData, resetDemo, clearAll,
    }),
    [state, page, pageParams, navigate, toasts, toast, dismissToast, confirmState, confirm, taskModal,
      addTask, updateTask, deleteTask, toggleDone, setSchedule, runPlanner, acceptSuggestion, clearPlan,
      addRoutine, updateRoutine, deleteRoutine, toggleRoutineDone, updateSettings, exportData, importData, resetDemo, clearAll]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp AppProvider ichida ishlatilishi kerak");
  return ctx;
}
