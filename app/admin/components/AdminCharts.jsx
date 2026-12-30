"use client";

export function ApplicationsOverTimeChart({ data = [] }) {
  if (!data.length) {
    return <p className="admin-empty">No application history yet.</p>;
  }

  const maxCount = Math.max(1, ...data.map((d) => d.count));
  const width = 560;
  const height = 180;
  const padX = 22;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = data.map((d, i) => {
    const x = padX + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = padY + innerH - (d.count / maxCount) * innerH;
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`;

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto" }}>
        <defs>
          <linearGradient id="admin-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line
          x1={padX}
          y1={padY + innerH}
          x2={width - padX}
          y2={padY + innerH}
          stroke="rgba(255,255,255,0.12)"
        />
        <path d={areaPath} fill="url(#admin-area-grad)" />
        <path d={linePath} fill="none" stroke="#f5f6f8" strokeWidth="1.8" />
        {points.map((p) => (
          <g key={p.date}>
            <circle cx={p.x} cy={p.y} r={p.count > 0 ? 3.5 : 2} fill="#f5f6f8" opacity={p.count > 0 ? 1 : 0.35} />
            <title>{`${p.date}: ${p.count} application(s)`}</title>
          </g>
        ))}
        {points.filter((_, i) => i % 3 === 0 || i === points.length - 1).map((p) => (
          <text
            key={`lbl-${p.date}`}
            x={p.x}
            y={height - 4}
            fill="#8a8f99"
            fontSize="9.5"
            textAnchor="middle"
          >
            {p.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

export function HorizontalDistribution({ items = [], labelKey, emptyText = "No data yet." }) {
  if (!items.length) {
    return <p className="admin-empty">{emptyText}</p>;
  }
  const max = Math.max(1, ...items.map((item) => item.count));

  return (
    <div className="chart-bars">
      {items.map((item) => {
        const pct = Math.round((item.count / max) * 100);
        return (
          <div className="chart-bar-row" key={item[labelKey]}>
            <span style={{ color: "#c9cdd4", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {item[labelKey]}
            </span>
            <div className="chart-bar-track">
              <div className="chart-bar-fill" style={{ width: `${Math.max(item.count > 0 ? 6 : 0, pct)}%` }} />
            </div>
            <strong style={{ textAlign: "right", color: "#f5f6f8" }}>{item.count}</strong>
          </div>
        );
      })}
    </div>
  );
}
