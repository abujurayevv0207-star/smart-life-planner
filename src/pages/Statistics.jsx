import { useMemo, useState } from "react";
import { CheckCircle2, Percent, Flame, Trophy, Timer, Table, BarChart3 } from "lucide-react";
import { useApp } from "../context/AppContext";
import { BarChart, Ring, CategoryBars } from "../components/Charts";
import { PageHeader, Segmented } from "../components/ui";
import { rangeStats, summary, computeStreak, bestStreak, categoryMinutes } from "../utils/stats";
import { todayKey, addDays, formatShort, formatDuration, startOfWeek } from "../utils/date";
import { PRIORITIES, STREAK_THRESHOLD } from "../utils/constants";
import { taskDay } from "../utils/scheduler";

const PERIODS = [
  { id: "7", label: "7 kun" },
  { id: "30", label: "30 kun" },
];

export default function Statistics() {
  const { tasks } = useApp();
  const [period, setPeriod] = useState("7");
  const [showTable, setShowTable] = useState(false);
  const today = todayKey();
  const days = Number(period);

  const daily = useMemo(() => rangeStats(tasks, today, days), [tasks, today, days]);
  const sum = summary(daily);
  const streak = useMemo(() => computeStreak(tasks), [tasks]);
  const best = useMemo(() => bestStreak(tasks), [tasks]);
  const fromKey = addDays(today, -days + 1);
  const cats = useMemo(() => categoryMinutes(tasks, fromKey, today), [tasks, fromKey, today]);
  const spent = cats.reduce((s, c) => s + c.minutes, 0);

  // Oxirgi 8 hafta (haftalik statistika)
  const weekly = useMemo(() => {
    const thisWeek = startOfWeek(today);
    return Array.from({ length: 8 }, (_, i) => {
      const start = addDays(thisWeek, (i - 7) * 7);
      const list = rangeStats(tasks, addDays(start, 6), 7);
      const s = summary(list);
      return { date: start, label: formatShort(start), total: s.total, done: s.done, percent: s.percent };
    });
  }, [tasks, today]);

  // Muhimlik bo‘yicha bajarilish
  const byPriority = useMemo(
    () =>
      PRIORITIES.map((p) => {
        const list = tasks.filter((t) => {
          const d = taskDay(t);
          return t.priority === p.id && d && d >= fromKey && d <= today;
        });
        const done = list.filter((t) => t.status === "done").length;
        return { ...p, total: list.length, done, percent: list.length ? Math.round((done / list.length) * 100) : 0 };
      }),
    [tasks, fromKey, today]
  );

  const bestDay = daily.reduce((b, d) => (d.done > (b?.done ?? -1) ? d : b), null);

  return (
    <div className="page">
      <PageHeader title="Statistika" subtitle="Samaradorligingiz va natijalaringiz">
        <Segmented options={PERIODS} value={period} onChange={setPeriod} />
      </PageHeader>

      <section className="stat-grid">
        <div className="stat-card static">
          <div className="stat-icon green"><CheckCircle2 size={20} /></div>
          <div><div className="stat-value">{sum.done}<small>/{sum.total}</small></div><div className="stat-label">Bajarilgan vazifalar</div></div>
        </div>
        <div className="stat-card static">
          <div className="stat-icon blue"><Percent size={20} /></div>
          <div><div className="stat-value">{sum.percent}%</div><div className="stat-label">Bajarilish foizi</div></div>
        </div>
        <div className="stat-card static">
          <div className="stat-icon red"><Flame size={20} /></div>
          <div><div className="stat-value">{streak} kun</div><div className="stat-label">Joriy streak</div></div>
        </div>
        <div className="stat-card static">
          <div className="stat-icon orange"><Trophy size={20} /></div>
          <div><div className="stat-value">{best} kun</div><div className="stat-label">Eng uzun streak</div></div>
        </div>
      </section>

      <div className="grid-2 stats-grid">
        <section className="card">
          <div className="card-head">
            <h3>{days === 7 ? "Kunlik bajarilgan vazifalar" : "Oylik statistika (30 kun)"}</h3>
            <button className="link-btn" onClick={() => setShowTable(!showTable)}>
              {showTable ? <><BarChart3 size={14} /> Grafik</> : <><Table size={14} /> Jadval</>}
            </button>
          </div>
          {showTable ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Kun</th><th>Rejalashtirilgan</th><th>Bajarilgan</th><th>Foiz</th></tr></thead>
                <tbody>
                  {[...daily].reverse().map((d) => (
                    <tr key={d.date}><td>{formatShort(d.date)}</td><td>{d.total}</td><td>{d.done}</td><td>{d.percent}%</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <BarChart data={daily} height={220} />
          )}
          {bestDay && bestDay.done > 0 && (
            <p className="muted small mt">Eng samarali kun: <strong>{formatShort(bestDay.date)}</strong> — {bestDay.done} ta vazifa bajarilgan.</p>
          )}
        </section>

        <section className="card center-card">
          <div className="card-head"><h3>Umumiy natija</h3></div>
          <Ring percent={sum.percent} size={150} stroke={12} label={`${days} kun`} />
          <p className="muted small center">
            Streak: kamida bitta vazifa rejalashtirilgan va {STREAK_THRESHOLD}% dan ko‘pi bajarilgan ketma-ket kunlar.
          </p>
        </section>

        <section className="card">
          <div className="card-head"><h3>Haftalik statistika (8 hafta)</h3></div>
          <BarChart data={weekly} height={180} />
        </section>

        <section className="card">
          <div className="card-head">
            <h3>Vaqt taqsimoti</h3>
            <span className="muted small"><Timer size={13} /> {formatDuration(spent)}</span>
          </div>
          <CategoryBars data={cats} />
        </section>

        <section className="card">
          <div className="card-head"><h3>Muhimlik bo‘yicha</h3></div>
          <ul className="prio-stats">
            {byPriority.map((p) => (
              <li key={p.id}>
                <span className={`badge priority-${p.id}`}>{p.label}</span>
                <div className="linear"><div style={{ width: `${p.percent}%` }} /></div>
                <span className="small">{p.done}/{p.total} · {p.percent}%</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
