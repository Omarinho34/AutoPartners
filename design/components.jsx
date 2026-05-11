// Reusable UI primitives: Sidebar, Topbar, Charts, etc.

const Avatar = ({ id, size = 22 }) => {
  const u = window.USER_BY_ID(id) || { name: "?" };
  return (
    <span className={`av av-${u.name}`} style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {u.name[0]}
    </span>
  );
};

const AvatarGroup = ({ ids, size = 22 }) => (
  <span className="av-group">{ids.map(id => <Avatar key={id} id={id} size={size} />)}</span>
);

const Badge = ({ children, tone = "" }) => (
  <span className={`badge ${tone}`}>{children}</span>
);

// ============================================================
// SIDEBAR
// ============================================================
const NAV = [
  { id: "dashboard",   label: "Dashboard",     icon: "dashboard" },
  { id: "propositions",label: "Propositions",  icon: "bullhorn",  count: 3 },
  { id: "projects",    label: "Projets",       icon: "car",       count: 3 },
  { id: "sales",       label: "Mises en vente",icon: "tag",       count: 1 },
  { id: "history",     label: "Historique",    icon: "archive" },
];

const NAV_USER = [
  { id: "profile",     label: "Mon profil",    icon: "user" },
];

const Sidebar = ({ route, setRoute }) => {
  return (
    <aside className="sidebar">
      <div className="s-brand">
        <div className="s-logo">G</div>
        <div>
          <div className="s-brand-name">Garage&nbsp;Co.</div>
          <div className="s-brand-sub">3 associés</div>
        </div>
      </div>
      <nav className="s-nav">
        <div className="s-label">Atelier</div>
        {NAV.map(n => (
          <button key={n.id}
            className={`s-item ${route.page === n.id ? "active" : ""}`}
            onClick={() => setRoute({ page: n.id })}>
            <Icon name={n.icon} />
            <span>{n.label}</span>
            {n.count != null && <span className="s-count">{n.count}</span>}
          </button>
        ))}
        <div className="s-label">Personnel</div>
        {NAV_USER.map(n => (
          <button key={n.id}
            className={`s-item ${route.page === n.id ? "active" : ""}`}
            onClick={() => setRoute({ page: n.id })}>
            <Icon name={n.icon} />
            <span>{n.label}</span>
          </button>
        ))}
      </nav>
      <div className="s-foot">
        <Avatar id={window.ME} size={28} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="s-foot-name">Omar</div>
          <div className="s-foot-sub">omar@garage.co</div>
        </div>
        <Icon name="settings" />
      </div>
    </aside>
  );
};

// ============================================================
// TOPBAR
// ============================================================
const Topbar = ({ crumbs, actions }) => (
  <header className="topbar">
    <div className="crumbs">
      {crumbs.map((c, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="sep"><Icon name="chev_r" size={12} stroke={1.6} /></span>}
          <span className={i === crumbs.length - 1 ? "cur" : ""}>{c}</span>
        </React.Fragment>
      ))}
    </div>
    <div className="tb-spacer" />
    <div className="tb-search">
      <Icon name="search" size={14} />
      <span>Rechercher…</span>
      <kbd>⌘ K</kbd>
    </div>
    <button className="tb-btn btn-icon" title="Notifications"><Icon name="bell" size={15} /></button>
    {actions}
  </header>
);

// ============================================================
// CHARTS — hand-drawn SVG
// ============================================================
const LineAreaChart = ({ data, height = 200, valueKey = "revenue", valueKey2 = "expenses" }) => {
  const w = 720;
  const h = height;
  const padL = 36, padR = 12, padT = 12, padB = 24;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const max = Math.max(...data.flatMap(d => [d[valueKey], d[valueKey2]])) * 1.15 || 1;
  const x = (i) => padL + (i / (data.length - 1)) * innerW;
  const y = (v) => padT + innerH - (v / max) * innerH;

  const path1 = data.map((d, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(d[valueKey])}`).join(" ");
  const area1 = `${path1} L ${x(data.length - 1)} ${padT + innerH} L ${x(0)} ${padT + innerH} Z`;
  const path2 = data.map((d, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(d[valueKey2])}`).join(" ");

  // Gridlines
  const ticks = 4;
  const gridY = Array.from({ length: ticks + 1 }, (_, i) => (max / ticks) * i);

  return (
    <svg className="chart-svg" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      {gridY.map((v, i) => (
        <g key={i}>
          <line className="chart-grid" x1={padL} x2={w - padR} y1={y(v)} y2={y(v)} />
          <text className="chart-axis" x={padL - 6} y={y(v) + 3} textAnchor="end">{window.fmt.eurShort(v)}</text>
        </g>
      ))}
      <path d={area1} className="chart-area" />
      <path d={path1} className="chart-line" />
      <path d={path2} className="chart-line" style={{ stroke: "var(--fg-4)", strokeDasharray: "3 3" }} />
      {data.map((d, i) => (
        <g key={i}>
          <circle className="chart-dot" cx={x(i)} cy={y(d[valueKey])} r="3" />
          <text className="chart-axis" x={x(i)} y={h - 6} textAnchor="middle">{d.m}</text>
        </g>
      ))}
    </svg>
  );
};

const BarChart = ({ data, height = 180, valueKey = "value", labelKey = "label" }) => {
  const w = 480;
  const h = height;
  const padL = 36, padR = 8, padT = 8, padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const max = Math.max(...data.map(d => d[valueKey])) * 1.1 || 1;
  const bw = (innerW / data.length) * 0.6;
  const step = innerW / data.length;

  const ticks = 3;
  const gridY = Array.from({ length: ticks + 1 }, (_, i) => (max / ticks) * i);
  return (
    <svg className="chart-svg" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      {gridY.map((v, i) => {
        const y = padT + innerH - (v / max) * innerH;
        return (
          <g key={i}>
            <line className="chart-grid" x1={padL} x2={w - padR} y1={y} y2={y} />
            <text className="chart-axis" x={padL - 6} y={y + 3} textAnchor="end">{window.fmt.eurShort(v)}</text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const x = padL + step * i + (step - bw) / 2;
        const bh = (d[valueKey] / max) * innerH;
        const y = padT + innerH - bh;
        return (
          <g key={i}>
            <rect className={d.muted ? "chart-bar-2" : "chart-bar"} x={x} y={y} width={bw} height={bh} rx="3" />
            <text className="chart-axis" x={x + bw / 2} y={h - 8} textAnchor="middle">{d[labelKey]}</text>
          </g>
        );
      })}
    </svg>
  );
};

const Donut = ({ data, size = 140 }) => {
  // data: [{ label, value, color }]
  const total = data.reduce((a, d) => a + d.value, 0);
  const r = size / 2 - 8;
  const cx = size / 2, cy = size / 2;
  let acc = 0;
  const arcs = data.map((d, i) => {
    const start = (acc / total) * 2 * Math.PI - Math.PI / 2;
    acc += d.value;
    const end = (acc / total) * 2 * Math.PI - Math.PI / 2;
    const large = end - start > Math.PI ? 1 : 0;
    const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end),   y2 = cy + r * Math.sin(end);
    return (
      <path key={i} d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`}
            fill={d.color} stroke="var(--surface)" strokeWidth="2" />
    );
  });
  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {arcs}
        <circle cx={cx} cy={cy} r={r * 0.58} fill="var(--surface)" />
        <text x={cx} y={cy - 4} textAnchor="middle" fill="var(--fg-3)" fontSize="10" fontFamily="var(--font-mono)">TOTAL</text>
        <text x={cx} y={cy + 12} textAnchor="middle" fill="var(--fg)" fontSize="14" fontFamily="var(--font-mono)" fontWeight="500">{window.fmt.eurShort(total)}</text>
      </svg>
      <div className="donut-legend">
        {data.map((d, i) => (
          <div key={i} className="donut-lg-item">
            <span className="donut-sw" style={{ background: d.color }}></span>
            <span style={{ flex: 1 }}>{d.label}</span>
            <span className="mono muted">{window.fmt.eur(d.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Simple sparkline
const Spark = ({ data, w = 100, h = 28, positive = true }) => {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const x = (i) => (i / (data.length - 1)) * w;
  const y = (v) => h - 2 - ((v - min) / range) * (h - 4);
  const path = data.map((v, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(v)}`).join(" ");
  const col = positive ? "var(--pos)" : "var(--neg)";
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <path d={path} stroke={col} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// Vehicle photo placeholder
const VehPlaceholder = ({ label = "photo véhicule" }) => (
  <div className="veh-img">
    <Icon name="image" size={28} />
    <div className="veh-img-tag">{label}</div>
  </div>
);

Object.assign(window, {
  Avatar, AvatarGroup, Badge,
  Sidebar, Topbar,
  LineAreaChart, BarChart, Donut, Spark,
  VehPlaceholder,
});
