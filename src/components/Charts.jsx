// Kutubxonasiz, yengil grafiklar: ustunli diagramma, halqa (foiz) va kategoriya chiziqlari.
import { useState } from "react";
import { formatDuration } from "../utils/date";

/**
 * Ustunli diagramma: har bir kun uchun "rejalashtirilgan" (fon ustun) va "bajarilgan" (to‘q ustun).
 * data: [{ label, total, done, percent, date }]
 */
export function BarChart({ data, height = 200 }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map((d) => d.total));
  const ticks = max <= 4 ? max : 4;
  const step = Math.ceil(max / ticks);
  const top = step * ticks;
  const dense = data.length > 14;

  return (
    <div className="chart">
      <div className="chart-legend">
        <span><i className="sw sw-done" /> Bajarilgan</span>
        <span><i className="sw sw-total" /> Rejalashtirilgan</span>
      </div>
      <div className="bar-chart" style={{ height }}>
        <div className="bar-grid">
          {Array.from({ length: ticks + 1 }, (_, i) => (
            <div key={i} className="grid-line" style={{ bottom: `${(i * step / top) * 100}%` }}>
              <span>{i * step}</span>
            </div>
          ))}
        </div>
        <div className="bars">
          {data.map((d, i) => (
            <div
              key={d.date || i}
              className="bar-col"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onClick={() => setHover(hover === i ? null : i)}
            >
              <div className="bar-stack">
                <div className="bar total" style={{ height: `${(d.total / top) * 100}%` }} />
                <div className="bar done" style={{ height: `${(d.done / top) * 100}%` }} />
              </div>
              <div className={`bar-label ${dense && i % 3 !== 0 && i !== data.length - 1 ? "hide" : ""}`}>{d.label}</div>
              {hover === i && (
                <div className="chart-tip">
                  <strong>{d.label}</strong>
                  <div>Bajarilgan: {d.done}</div>
                  <div>Rejalashtirilgan: {d.total}</div>
                  <div>Samaradorlik: {d.percent}%</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Ring({ percent, size = 120, stroke = 10, label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, percent || 0));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${p}%`}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          className="ring-value"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (p / 100) * c}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-center">
        <div className="ring-value-text">{p}%</div>
        {label && <div className="ring-label">{label}</div>}
      </div>
    </div>
  );
}

// Kategoriyalar bo‘yicha vaqt taqsimoti (gorizontal chiziqlar)
export function CategoryBars({ data }) {
  const total = data.reduce((s, d) => s + d.minutes, 0);
  if (!total) return <div className="muted small">Hali ma'lumot yo‘q.</div>;
  const sorted = [...data].sort((a, b) => b.minutes - a.minutes);
  return (
    <div className="cat-bars">
      <div className="stack-bar" role="img" aria-label="Kategoriyalar ulushi">
        {sorted.map((d) => (
          <div key={d.id} style={{ width: `${(d.minutes / total) * 100}%`, background: d.color }} title={`${d.label}: ${formatDuration(d.minutes)}`} />
        ))}
      </div>
      <ul className="cat-list">
        {sorted.map((d) => (
          <li key={d.id}>
            <span className="dot" style={{ background: d.color }} />
            <span className="cat-name">{d.label}</span>
            <span className="cat-val">{formatDuration(d.minutes)}</span>
            <span className="cat-pct">{Math.round((d.minutes / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
