import { useMemo, useState } from "react";
import { Plus, Search, ListTodo, Sparkles, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import TaskCard from "../components/TaskCard";
import { PageHeader, EmptyState } from "../components/ui";
import { CATEGORIES, PRIORITIES } from "../utils/constants";
import { todayKey } from "../utils/date";
import { taskDay, taskScore } from "../utils/scheduler";

const FILTERS = [
  { id: "active", label: "Faol" },
  { id: "today", label: "Bugun" },
  { id: "upcoming", label: "Kelgusi" },
  { id: "unscheduled", label: "Rejalashtirilmagan" },
  { id: "overdue", label: "Muddati o‘tgan" },
  { id: "done", label: "Bajarilgan" },
  { id: "all", label: "Barchasi" },
];

const SORTS = [
  { id: "smart", label: "Ustuvorlik bo‘yicha" },
  { id: "deadline", label: "Deadline bo‘yicha" },
  { id: "duration", label: "Davomiylik bo‘yicha" },
  { id: "created", label: "Yangi qo‘shilganlar" },
];

export default function Tasks() {
  const { tasks, pageParams, openTaskModal, navigate, runPlanner, toast } = useApp();
  const [filter, setFilter] = useState(pageParams.filter || "active");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [sort, setSort] = useState("smart");
  const today = todayKey();

  const predicates = useMemo(
    () => ({
      active: (t) => t.status !== "done",
      today: (t) => taskDay(t) === today,
      upcoming: (t) => t.status !== "done" && taskDay(t) && taskDay(t) > today,
      unscheduled: (t) => t.status !== "done" && !t.schedule,
      overdue: (t) => t.status !== "done" && t.deadline && t.deadline < today,
      done: (t) => t.status === "done",
      all: () => true,
    }),
    [today]
  );

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, tasks.filter(predicates[f.id]).length])),
    [tasks, predicates]
  );

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const res = tasks
      .filter(predicates[filter])
      .filter((t) => category === "all" || t.category === category)
      .filter((t) => priority === "all" || t.priority === priority)
      .filter((t) => !q || t.title.toLowerCase().includes(q) || (t.description || "").toLowerCase().includes(q));
    const sorters = {
      smart: (a, b) => (a.status === "done") - (b.status === "done") || taskScore(b, today) - taskScore(a, today),
      deadline: (a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"),
      duration: (a, b) => b.duration - a.duration,
      created: (a, b) => (b.createdAt || 0) - (a.createdAt || 0),
    };
    const sorted = res.sort(sorters[sort]);
    // "Bajarilgan" va "Barchasi" ro‘yxatlarida eng yangi kunlar yuqorida
    if (filter === "done") return sorted.sort((a, b) => (taskDay(b) || "").localeCompare(taskDay(a) || ""));
    return sorted;
  }, [tasks, filter, category, priority, query, sort, predicates, today]);

  const hasFilters = query || category !== "all" || priority !== "all";

  const planNow = () => {
    const res = runPlanner(today);
    toast(`${res.placements.length} ta vazifa bugungi jadvalga joylandi`, res.unscheduled.length ? "warning" : "success");
    navigate("planner", { date: today });
  };

  return (
    <div className="page">
      <PageHeader title="Mening vazifalarim" subtitle={`Jami ${tasks.length} ta vazifa · ${counts.active} ta faol`}>
        <button className="btn ghost" onClick={planNow}><Sparkles size={16} /> Rejalashtirish</button>
        <button className="btn primary" onClick={() => openTaskModal()}><Plus size={16} /> Yangi vazifa</button>
      </PageHeader>

      <div className="tabs-scroll">
        {FILTERS.map((f) => (
          <button key={f.id} className={`tab ${filter === f.id ? "active" : ""}`} onClick={() => setFilter(f.id)}>
            {f.label} <span className="tab-count">{counts[f.id]}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Vazifalarni qidirish..." />
          {query && <button className="icon-btn sm" onClick={() => setQuery("")} aria-label="Tozalash"><X size={14} /></button>}
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Kategoriya">
          <option value="all">Barcha kategoriyalar</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Muhimlik">
          <option value="all">Barcha darajalar</option>
          {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Saralash">
          {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        {hasFilters && (
          <button className="btn ghost sm" onClick={() => { setQuery(""); setCategory("all"); setPriority("all"); }}>
            Filtrlarni tozalash
          </button>
        )}
      </div>

      {list.length ? (
        <div className="task-list">
          {list.map((t) => <TaskCard key={t.id} task={t} />)}
        </div>
      ) : (
        <EmptyState
          icon={ListTodo}
          title={hasFilters ? "Hech narsa topilmadi" : "Bu bo‘limda vazifalar yo‘q"}
          text={hasFilters ? "Qidiruv yoki filtrlarni o‘zgartirib ko‘ring." : "Yangi vazifa qo‘shib, kuningizni rejalashtiring."}
          action={!hasFilters && <button className="btn primary" onClick={() => openTaskModal()}><Plus size={16} /> Vazifa qo‘shish</button>}
        />
      )}
    </div>
  );
}
