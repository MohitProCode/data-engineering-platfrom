/* Big Data Learning Portal — React 18 + Redux + Tailwind (no build step).
 * Views: Home (roadmaps + ecosystem diagram), Roadmap detail, Sample labs,
 * Lab detail, Archive (assignment labs). Data: JSON files only, no API. */
const { useEffect, useMemo, useState } = React;
const { Provider, useSelector, useDispatch } = ReactRedux;

const DATA_URL = '/data/bigdata_lab_content.json';
const LS_PROGRESS = 'bdlab-progress-v2';
const LS_DARK = 'bdlab-dark-v1';

/* ---------------- Redux ---------------- */
const SET_STATUS = 'data/setStatus';
const SET_DATA = 'data/setData';
const UI_PATCH = 'ui/patch';
const UI_RESET_FILTERS = 'ui/resetFilters';
const TOGGLE_STEP = 'progress/toggleStep';
const TOGGLE_ITEM = 'progress/toggleItem';

const loadJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
};

const initialUi = {
  search: '', topic: '', language: '', sort: 'assignment',
  codeOnly: false, activeId: null, tab: 'tutorial',
  view: 'home', roadmapTopic: '', labId: '', skillTopic: '', lessonTopic: 'sql', lessonSlug: '', dark: loadJSON(LS_DARK, true),
};

function dataReducer(state = { status: 'idle', payload: null, error: '' }, action) {
  switch (action.type) {
    case SET_STATUS: return { ...state, status: action.status };
    case SET_DATA: return { status: 'ok', payload: action.payload, error: '' };
    default: return state;
  }
}

function uiReducer(state = initialUi, action) {
  switch (action.type) {
    case UI_PATCH: return { ...state, ...action.patch };
    case UI_RESET_FILTERS:
      return { ...state, search: '', topic: '', language: '', sort: 'assignment', codeOnly: false };
    default: return state;
  }
}

const toggleInList = (state, key, id) => {
  const done = new Set(state[key] || []);
  if (done.has(id)) done.delete(id); else done.add(id);
  return { ...state, [key]: [...done] };
};

function progressReducer(state = loadJSON(LS_PROGRESS, {}), action) {
  switch (action.type) {
    case TOGGLE_STEP: return toggleInList(state, action.expId, action.step);
    case TOGGLE_ITEM: return toggleInList(state, action.key, action.id);
    default: return state;
  }
}

const rootReducer = Redux.combineReducers({ data: dataReducer, ui: uiReducer, progress: progressReducer });
const store = Redux.createStore(rootReducer);
store.subscribe(() => {
  try {
    localStorage.setItem(LS_PROGRESS, JSON.stringify(store.getState().progress));
    localStorage.setItem(LS_DARK, JSON.stringify(store.getState().ui.dark));
  } catch { /* private mode: skip persistence */ }
});

/* ---------------- helpers ---------------- */
const shortAim = (text) => {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  if (!t) return 'No objective text in sample data.';
  return t.length > 200 ? t.slice(0, 200) + '…' : t;
};

const roadmapNodes = (roadmap) => (roadmap?.levels || []).flatMap((lv) => lv.nodes || []);
const pct = (done, total) => (total ? Math.round((done / total) * 100) : 0);

/* Inline SVG icons (no emoji as icons). */
const Icon = ({ d, className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className || 'h-4 w-4'}>
    <path d={d} />
  </svg>
);
const ICONS = {
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.35-4.35',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13ZM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
  flask: 'M9 3h6M10 3v5.5L4.8 17a2 2 0 0 0 1.8 3h10.8a2 2 0 0 0 1.8-3L14 8.5V3M7.5 13h9',
  check: 'M20 6 9 17l-5-5',
  copy: 'M9 9h11v11H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-15v2m0 16v2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M2 12h2m16 0h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  x: 'M18 6 6 18M6 6l12 12',
  home: 'M3 10.5 12 3l9 7.5M5 9.5V21h5v-6h4v6h5V9.5',
  db: 'M12 3c4.4 0 8 1.1 8 2.5S16.4 8 12 8 4 6.9 4 5.5 7.6 3 12 3Zm8 2.5V18c0 1.4-3.6 2.5-8 2.5S4 19.4 4 18V5.5m16 6c0 1.4-3.6 2.5-8 2.5S4 12.9 4 11.5',
  table: 'M3 5h18v14H3zM3 10h18M9 10v9',
  chart: 'M4 20h16M7 16v-5m5 5V8m5 8v-3',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
  flag: 'M5 21V4m0 1h12l-2.5 3.5L17 12H5',
  play: 'M7 4.5v15l13-7.5-13-7.5Z',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  clock: 'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  sql: 'M4 4h16v16H4zM4 9h16M9 9v11',
  code: 'm8 8-5 4 5 4m8-8 5 4-5 4M14 4l-4 16',
  bolt: 'M13 2 4 14h6l-1 8 9-12h-6l1-8Z',
  stream: 'M3 8c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2M3 15c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2',
  flow: 'M6 5h4v4H6zM14 15h4v4h-4zM10 7h5a2 2 0 0 1 2 2v4M14 15H9a2 2 0 0 1-2-2V9',
  branch: 'M12 3v5m0 0-4 4 4 4 4-4-4-4Zm-4 4H4m12 0h4M12 16v5',
  cubes: 'M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Zm0 0v9m-8-4.5L12 12l8-4.5M12 12v9',
  cloud: 'M7 18a4 4 0 1 1 .6-7.96A5.5 5.5 0 0 1 18.3 12H18a3 3 0 0 1 0 6H7Z',
};
const TOPIC_ICON = {
  'MongoDB': ICONS.db, 'Apache Hive': ICONS.table, 'Tableau': ICONS.chart, 'HDFS': ICONS.folder,
  'SQL for Data Engineering': ICONS.sql, 'Python for Data Pipelines': ICONS.code,
  'Apache Spark and PySpark': ICONS.bolt, 'Kafka and Streaming': ICONS.stream,
  'Orchestration with Apache Airflow': ICONS.flow, 'dbt and Analytics Engineering': ICONS.branch,
  'Data Modeling and Warehousing': ICONS.cubes, 'Lakehouse and Cloud Storage': ICONS.cloud,
};

function ProgressBar({ value, label }) {
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar"
        aria-valuenow={value} aria-valuemin="0" aria-valuemax="100" aria-label={label || 'Progress'}>
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${value}%`, background: 'var(--color-accent)' }} />
      </div>
    </div>
  );
}

/* ---------------- Header ---------------- */
const NAV = [
  { id: 'home', label: 'Roadmaps', icon: ICONS.home },
  { id: 'lessons', label: 'Lessons', icon: ICONS.book },
  { id: 'labs', label: 'Sample labs', icon: ICONS.flask },
  { id: 'archive', label: 'Lab archive', icon: ICONS.db },
];

function Header() {
  const dispatch = useDispatch();
  const { view, dark } = useSelector((s) => s.ui);
  const active = (view === 'roadmap' || view === 'skill') ? 'home' : view === 'lesson' ? 'lessons' : view === 'lab' ? 'labs' : view;
  return (
    <header className="text-white" style={{ background: 'var(--header-bg)', borderBottom: '3px solid var(--header-accent)' }}>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
        <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'home' } })}
          className="flex min-w-0 cursor-pointer items-center gap-3 rounded-md text-left" aria-label="Go home">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md font-display text-sm font-bold"
            style={{ background: 'var(--color-accent)', color: 'var(--color-on-accent)' }} aria-hidden="true">BD</div>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold leading-tight">Big Data Learning Portal</h1>
            <p className="truncate text-xs opacity-80">Roadmaps · Hands-on labs · Archive</p>
          </div>
        </button>
        <nav className="order-3 flex w-full gap-2 sm:order-2 sm:w-auto" aria-label="Views">
          {NAV.map((v) => (
            <button key={v.id} type="button" aria-pressed={active === v.id}
              onClick={() => dispatch({ type: UI_PATCH, patch: { view: v.id } })}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${active === v.id ? 'bg-white text-[var(--header-bg)]' : 'text-white/85 hover:bg-white/10'}`}>
              <Icon d={v.icon} />{v.label}
            </button>
          ))}
        </nav>
        <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { dark: !dark } })}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} aria-pressed={dark}
          className="order-2 ml-auto cursor-pointer rounded-md p-2 text-white/85 transition-colors duration-150 hover:bg-white/10 sm:order-3 sm:ml-auto">
          <Icon d={dark ? ICONS.sun : ICONS.moon} className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}

/* ---------------- SVG diagrams ---------------- */
function DiagramBox({ x, y, w, h, title, sub, accent }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="6"
        fill={accent ? 'var(--color-primary)' : 'var(--color-card)'}
        stroke="var(--color-border)" strokeWidth="1.5" />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 3 : h / 2 + 5)} textAnchor="middle"
        fontSize="13" fontWeight="700" fill={accent ? 'var(--color-on-primary)' : 'var(--color-card-foreground)'}>{title}</text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle"
          fontSize="10.5" fill={accent ? 'var(--color-on-primary)' : 'var(--color-muted-foreground)'} opacity={accent ? 0.85 : 1}>{sub}</text>
      )}
    </g>
  );
}

const DiagramArrow = ({ x1, y1, x2, y2, label }) => (
  <g>
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--color-accent)" strokeWidth="2" markerEnd="url(#arr)" />
    {label && (
      <text x={(x1 + x2) / 2} y={y1 - 6} textAnchor="middle" fontSize="10" fill="var(--color-muted-foreground)">{label}</text>
    )}
  </g>
);

function SvgDefs() {
  return (
    <defs>
      <marker id="arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,0 L8,4 L0,8 Z" fill="var(--color-accent)" />
      </marker>
    </defs>
  );
}

/* How the four technologies fit together. */
function EcosystemDiagram() {
  return (
    <svg viewBox="0 0 660 232" className="h-auto w-full" role="img"
      aria-label="Flowchart: local files and apps feed HDFS and MongoDB; Hive queries HDFS; Tableau visualises Hive and other sources.">
      <SvgDefs />
      <text x="80" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-muted-foreground)">SOURCES</text>
      <text x="330" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-muted-foreground)">STORE + PROCESS</text>
      <text x="570" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-muted-foreground)">SERVE</text>
      <DiagramBox x={10} y={30} w={140} h={52} title="Local files" sub="CSV / logs" />
      <DiagramBox x={10} y={150} w={140} h={52} title="Apps" sub="orders, events" />
      <DiagramBox x={230} y={30} w={140} h={52} title="HDFS" sub="blocks x3" accent />
      <DiagramBox x={230} y={150} w={140} h={52} title="MongoDB" sub="documents" />
      <DiagramBox x={230} y={90} w={140} h={52} title="Hive" sub="SQL on HDFS" accent />
      <DiagramBox x={450} y={90} w={200} h={52} title="Tableau" sub="maps · reports · dashboards" />
      <DiagramArrow x1={150} y1={56} x2={226} y2={56} label="put" />
      <DiagramArrow x1={150} y1={176} x2={226} y2={176} label="insert" />
      <DiagramArrow x1={300} y1={83} x2={300} y2={88} />
      <DiagramArrow x1={370} y1={116} x2={446} y2={116} label="query" />
    </svg>
  );
}

/* Generic left-to-right step flow for a roadmap header. */
function FlowDiagram({ steps }) {
  const n = steps.length;
  const W = 150;
  const gap = 28;
  const width = n * W + (n - 1) * gap;
  return (
    <div className="overflow-x-auto pb-1">
      <svg viewBox={`0 0 ${width} 52`} width={width} height="52" className="max-w-none" role="img"
        aria-label={'Workflow: ' + steps.join(', then ')}>
        <SvgDefs />
        {steps.map((s, i) => (
          <g key={s}>
            <rect x={i * (W + gap)} y={2} width={W} height={48} rx="6"
              fill={i === n - 1 ? 'var(--color-primary)' : 'var(--color-card)'}
              stroke="var(--color-border)" strokeWidth="1.5" />
            <text x={i * (W + gap) + W / 2} y={30} textAnchor="middle" fontSize="12.5" fontWeight="600"
              fill={i === n - 1 ? 'var(--color-on-primary)' : 'var(--color-card-foreground)'}>{s}</text>
            {i < n - 1 && (
              <line x1={i * (W + gap) + W + 3} y1={26} x2={(i + 1) * (W + gap) - 3} y2={26}
                stroke="var(--color-accent)" strokeWidth="2" markerEnd="url(#arr)" />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

const TOPIC_FLOWS = {
  'MongoDB': ['Connect', 'Insert', 'Query', 'Update', 'Index', 'Explain'],
  'Apache Hive': ['Files', 'CREATE', 'LOAD', 'SELECT', 'PARTITION', 'Aggregate'],
  'Tableau': ['Connect', 'Roles', 'Sheets', 'Calculate', 'Map / Report', 'Dashboard'],
  'HDFS': ['mkdir', 'touchz', 'put', 'cat / get', 'cp / mv / rm', 'du / stat'],
  'SQL for Data Engineering': ['SELECT', 'JOIN', 'CTEs', 'Window fn', 'Aggregate', 'EXPLAIN'],
  'Python for Data Pipelines': ['Script', 'Files + JSON', 'APIs', 'pandas', 'Test', 'Package'],
  'Apache Spark and PySpark': ['DataFrame', 'Transform', 'Actions', 'Partition', 'Cache', 'Tune'],
  'Kafka and Streaming': ['Topics', 'Produce', 'Consume', 'Groups', 'Semantics', 'Stream'],
  'Orchestration with Apache Airflow': ['DAG', 'Operators', 'Schedule', 'Retries', 'Sensors', 'Backfill'],
  'dbt and Analytics Engineering': ['Sources', 'Models', 'ref()', 'Tests', 'Docs', 'Marts'],
  'Data Modeling and Warehousing': ['Facts', 'Dimensions', 'Star schema', 'SCD', 'Keys', 'DDL'],
  'Lakehouse and Cloud Storage': ['Object store', 'Parquet', 'Partition', 'Delta / Iceberg', 'Query', 'Maintain'],
};

/* ---------------- shared bits ---------------- */
function CodeBlock({ code, light, label }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); }
    catch { setCopied(false); }
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs text-mutedink">{label || 'Run this'}</span>
        <button type="button" onClick={copy}
          className="flex cursor-pointer items-center gap-1 rounded-md border border-line bg-card px-2 py-1 text-xs text-cardink transition-colors duration-150 hover:border-primary">
          <Icon d={copied ? ICONS.check : ICONS.copy} />{copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className={`codeblock dense-scroll max-h-72 overflow-auto p-3 ${light ? 'codeblock-light' : ''}`}>{code}</pre>
    </div>
  );
}

function DifficultyBadge({ level }) {
  const color = level === 'Beginner' ? 'var(--color-primary)'
    : level === 'Intermediate' ? 'var(--color-accent)' : 'var(--color-destructive)';
  return (
    <span className="rounded-full border border-line bg-muted px-2 py-0.5 text-[11px] font-bold" style={{ color }}>{level}</span>
  );
}

/* ---------------- Home ---------------- */
function Home() {
  const dispatch = useDispatch();
  const roadmaps = useSelector((s) => s.data.payload?.roadmaps || []);
  const labs = useSelector((s) => s.data.payload?.sample_labs || []);
  const guides = useSelector((s) => s.data.payload?.skill_guides || []);
  const experiments = useSelector((s) => s.data.payload?.experiments || []);
  const progress = useSelector((s) => s.progress);
  const demandNum = (share) => {
    const m = String(share || '').match(/(\d+)/);
    return m ? Math.min(parseInt(m[1], 10), 100) : 0;
  };
  const totalNodes = roadmaps.reduce((a, r) => a + roadmapNodes(r).length, 0);
  const doneNodes = roadmaps.reduce((a, r) => a + (progress['rm:' + r.topic] || []).length, 0);

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-line bg-card p-4 sm:p-5" aria-label="How the stack fits together">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-cardink">Master big data, step by step</h2>
            <p className="mt-0.5 max-w-2xl text-sm text-mutedink">
              Four leveled roadmaps, {totalNodes} checkable skills, and from-scratch labs with solutions.
              Your progress saves in this browser. Suggested order: HDFS → Hive → MongoDB → Tableau.
            </p>
          </div>
          <p className="font-display text-sm font-semibold text-cardink" aria-live="polite">
            {doneNodes} of {totalNodes} skills done ({pct(doneNodes, totalNodes)}%)
          </p>
        </div>
        <div className="mt-3 max-w-3xl"><EcosystemDiagram /></div>
      </section>

      <section aria-label="Top industry skills">
        <h2 className="mb-1 font-display text-base font-bold text-cardink">Top skills companies ask for</h2>
        <p className="mb-2 text-[13px] text-mutedink">Share of 2026 data-engineer postings per skill, from multi-source job-posting analyses. Open a track to study it.</p>
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {[...guides].sort((a, b) => demandNum(b.demand?.share) - demandNum(a.demand?.share)).map((g) => (
            <button key={g.topic} type="button"
              onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'skill', skillTopic: g.topic } })}
              className="cursor-pointer rounded-lg border border-line bg-card p-3 text-left transition-colors duration-150 hover:border-primary">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-cardink">
                  <Icon d={TOPIC_ICON[g.topic] || ICONS.book} />
                </span>
                <h3 className="min-w-0 flex-1 truncate font-display text-[13px] font-bold text-cardink">{g.topic}</h3>
                <strong className="font-display text-sm" style={{ color: 'var(--color-accent-text)' }}>{g.demand?.share}</strong>
              </div>
              <div className="mt-2"><ProgressBar value={demandNum(g.demand?.share)} label={`${g.topic} demand`} /></div>
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Learning roadmaps">
        <h2 className="mb-2 font-display text-base font-bold text-cardink">Learning roadmaps</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {roadmaps.map((r) => {
            const nodes = roadmapNodes(r);
            const done = (progress['rm:' + r.topic] || []).length;
            const v = pct(done, nodes.length);
            return (
              <article key={r.topic} className="flex flex-col rounded-lg border border-line bg-card p-4 transition-colors duration-150 hover:border-primary">
                <div className="mb-1 flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-md bg-muted text-cardink">
                    <Icon d={TOPIC_ICON[r.topic] || ICONS.book} className="h-5 w-5" />
                  </span>
                  <h3 className="font-display text-base font-bold text-cardink">{r.topic}</h3>
                  <span className="ml-auto text-xs text-mutedink">{done}/{nodes.length}</span>
                </div>
                <p className="text-[13px] text-mutedink">{r.tagline}</p>
                <p className="mt-1 text-xs text-mutedink">{r.levels.length} levels · {nodes.length} skills</p>
                <div className="mt-2"><ProgressBar value={v} label={`${r.topic} progress`} /></div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button"
                    onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'roadmap', roadmapTopic: r.topic } })}
                    className="flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold text-white transition-colors duration-150 hover:opacity-90"
                    style={{ background: 'var(--color-primary)', color: 'var(--color-on-primary)' }}>
                    {done ? 'Continue' : 'Start'} <Icon d={ICONS.arrow} />
                  </button>
                  {guides.some((g) => g.topic === r.topic) && (
                    <button type="button"
                      onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'skill', skillTopic: r.topic } })}
                      className="cursor-pointer rounded-md border border-line bg-muted px-3 py-1.5 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
                      Study guide
                    </button>
                  )}
                  {TOPIC_SLUG[r.topic] && (
                    <button type="button"
                      onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'lessons', lessonTopic: TOPIC_SLUG[r.topic] } })}
                      className="cursor-pointer rounded-md border border-line bg-muted px-3 py-1.5 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
                      Lessons
                    </button>
                  )}
                  <span className="self-center text-xs text-mutedink">{v}% complete</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-label="From-scratch labs">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-bold text-cardink">From-scratch labs</h2>
          <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'labs' } })}
            className="cursor-pointer text-sm font-medium text-primary hover:underline">All labs</button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {labs.map((lab) => {
            const total = (lab.tasks || []).length;
            const done = (progress['lab:' + lab.id] || []).length;
            return (
              <button key={lab.id} type="button"
                onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'lab', labId: lab.id } })}
                className="cursor-pointer rounded-lg border border-line bg-card p-4 text-left transition-colors duration-150 hover:border-primary">
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  <DifficultyBadge level={lab.difficulty} />
                  <span className="inline-flex items-center gap-1 text-xs text-mutedink"><Icon d={ICONS.clock} />{lab.estimate}</span>
                </div>
                <h3 className="font-display text-sm font-bold leading-snug text-cardink">{lab.title}</h3>
                <p className="mt-0.5 text-xs text-mutedink">{lab.topic} · {total} tasks</p>
                <div className="mt-2"><ProgressBar value={pct(done, total)} label={`${lab.title} progress`} /></div>
                <p className="mt-1 text-xs font-medium" style={{ color: 'var(--color-accent-text)' }}>{done}/{total} tasks done</p>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="Assignment archive" className="rounded-lg border border-line bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-cardink">College lab archive</h2>
            <p className="text-[13px] text-mutedink">{experiments.length} original practicals with guided steps, extracted code and sources.</p>
          </div>
          <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'archive' } })}
            className="flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-muted px-3 py-1.5 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
            Browse archive <Icon d={ICONS.arrow} />
          </button>
        </div>
      </section>
    </div>
  );
}

/* ---------------- Roadmap detail ---------------- */
function RoadmapNode({ roadmap, node, open, onToggleOpen }) {
  const dispatch = useDispatch();
  const key = 'rm:' + roadmap.topic;
  const doneList = useSelector((s) => s.progress[key] || []);
  const isDone = doneList.includes(node.id);
  const lab = useSelector((s) => (s.data.payload?.sample_labs || []).find((l) => l.id === node.lab));
  const kindLabel = node.kind === 'concept' ? 'Concept' : node.kind === 'tool' ? 'Tool' : 'Hands-on';
  return (
    <li className="relative pl-10">
      <span className="absolute bottom-0 left-[13px] top-8 w-0.5" style={{ background: 'var(--color-track)' }} aria-hidden="true" />
      <button type="button" aria-pressed={isDone} aria-label={`Mark ${node.title} ${isDone ? 'not done' : 'done'}`}
        onClick={() => dispatch({ type: TOGGLE_ITEM, key, id: node.id })}
        className="absolute left-0 top-1.5 grid h-7 w-7 cursor-pointer place-items-center rounded-full border-2 text-xs font-bold transition-colors duration-150"
        style={isDone
          ? { background: 'var(--color-primary)', borderColor: 'var(--color-primary)', color: 'var(--color-on-primary)' }
          : { background: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
        {isDone ? <Icon d={ICONS.check} /> : <Icon d={ICONS.flag} />}
      </button>
      <div className={`rounded-lg border p-3 ${open ? 'border-primary bg-card' : 'border-line bg-card'}`}>
        <button type="button" onClick={onToggleOpen} aria-expanded={open}
          className="flex w-full cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 text-left">
          <span className={`font-display text-sm font-bold ${isDone ? 'text-mutedink line-through' : 'text-cardink'}`}>{node.title}</span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-mutedink">{kindLabel}</span>
          <DifficultyBadge level={node.difficulty} />
          <span className="inline-flex items-center gap-1 text-xs text-mutedink"><Icon d={ICONS.clock} />{node.estimate}</span>
          <span className={`ml-auto text-xs font-semibold ${open ? 'text-primary' : 'text-mutedink'}`}>{open ? 'Hide' : 'Study'}</span>
        </button>
        {open && (
          <div className="mt-2 space-y-2 border-t border-line pt-2">
            <p className="text-[13px] leading-relaxed text-mutedink">{node.summary}</p>
            <ul className="list-disc space-y-0.5 pl-5 text-[13px] text-cardink">
              {node.key_points.map((k, i) => <li key={i}>{k}</li>)}
            </ul>
            <CodeBlock code={node.example.code} label={'Example: ' + node.example.title} />
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button"
                onClick={() => dispatch({ type: TOGGLE_ITEM, key, id: node.id })}
                className="cursor-pointer rounded-md px-3 py-1.5 text-sm font-semibold text-white transition-colors duration-150 hover:opacity-90"
                style={{ background: isDone ? 'var(--color-muted)' : 'var(--color-primary)', color: isDone ? 'var(--color-muted-foreground)' : 'var(--color-on-primary)' }}>
                {isDone ? 'Mark not done' : 'Mark done'}
              </button>
              {lab && (
                <button type="button"
                  onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'lab', labId: lab.id } })}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-muted px-3 py-1.5 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
                  <Icon d={ICONS.play} /> Practice: {lab.title}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

function RoadmapDetail() {
  const dispatch = useDispatch();
  const topic = useSelector((s) => s.ui.roadmapTopic);
  const roadmaps = useSelector((s) => s.data.payload?.roadmaps || []);
  const guides = useSelector((s) => s.data.payload?.topics_overview || []);
  const skillGuides = useSelector((s) => s.data.payload?.skill_guides || []);
  const labs = useSelector((s) => s.data.payload?.sample_labs || []);
  const progress = useSelector((s) => s.progress);
  const [openId, setOpenId] = useState('');
  const roadmap = roadmaps.find((r) => r.topic === topic) || roadmaps[0];
  const guide = guides.find((g) => g.topic === roadmap?.topic);
  const skill = skillGuides.find((g) => g.topic === roadmap?.topic);
  const lab = labs.find((l) => l.topic === roadmap?.topic);
  if (!roadmap) return <p className="text-sm text-mutedink">No roadmaps in this dataset.</p>;
  const nodes = roadmapNodes(roadmap);
  const done = (progress['rm:' + roadmap.topic] || []).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="roadmap-pick" className="text-sm text-mutedink">Roadmap:</label>
        <select id="roadmap-pick" value={roadmap.topic}
          onChange={(e) => { dispatch({ type: UI_PATCH, patch: { roadmapTopic: e.target.value } }); setOpenId(''); }}
          className="cursor-pointer rounded-md border border-line bg-card px-2 py-1.5 text-sm font-semibold text-cardink">
          {roadmaps.map((r) => <option key={r.topic} value={r.topic}>{r.topic}</option>)}
        </select>
        <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'home' } })}
          className="cursor-pointer text-sm font-medium text-primary hover:underline">All roadmaps</button>
        <span className="ml-auto font-display text-sm font-semibold text-cardink">{done}/{nodes.length} · {pct(done, nodes.length)}%</span>
      </div>

      <section className="rounded-lg border border-line bg-card p-4 sm:p-5" aria-label={`${roadmap.topic} overview`}>
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-muted text-cardink">
            <Icon d={TOPIC_ICON[roadmap.topic] || ICONS.book} className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-cardink">{roadmap.topic} roadmap</h2>
            <p className="text-[13px] text-mutedink">{roadmap.tagline}</p>
          </div>
        </div>
        <div className="mt-3"><ProgressBar value={pct(done, nodes.length)} label={`${roadmap.topic} progress`} /></div>
        {(skill || lab || TOPIC_SLUG[roadmap.topic]) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {TOPIC_SLUG[roadmap.topic] && (
              <button type="button"
                onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'lessons', lessonTopic: TOPIC_SLUG[roadmap.topic] } })}
                className="flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold text-white transition-colors duration-150 hover:opacity-90"
                style={{ background: 'var(--color-primary)', color: 'var(--color-on-primary)' }}>
                <Icon d={ICONS.book} /> In-depth lessons
              </button>
            )}
            {skill && (
              <button type="button"
                onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'skill', skillTopic: roadmap.topic } })}
                className="flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-muted px-3 py-1.5 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
                <Icon d={ICONS.book} /> Study guide + interview prep
              </button>
            )}
            {lab && (
              <button type="button"
                onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'lab', labId: lab.id } })}
                className="flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-muted px-3 py-1.5 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
                <Icon d={ICONS.play} /> Hands-on lab
              </button>
            )}
          </div>
        )}
        <h3 className="mb-1.5 mt-4 font-display text-sm font-semibold text-cardink">The workflow you are learning</h3>
        <FlowDiagram steps={TOPIC_FLOWS[roadmap.topic] || []} />
        {guide && (
          <details className="mt-3 rounded-md border border-line bg-muted p-2.5">
            <summary className="cursor-pointer text-sm font-semibold text-cardink">Setup checklist + sources</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-mutedink">
              {(guide.setup || []).map((s, i) => <li key={i} className="font-display text-[12.5px]">{s}</li>)}
            </ul>
            <ul className="mt-2 space-y-1 text-sm">
              {(guide.references || []).map((r) => (
                <li key={r.url}>
                  <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">
                    <Icon d={ICONS.link} />{r.title}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {roadmap.levels.map((lv) => {
        const lvDone = lv.nodes.filter((n) => (progress['rm:' + roadmap.topic] || []).includes(n.id)).length;
        return (
          <section key={lv.level} aria-label={`Level ${lv.level}: ${lv.title}`}>
            <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h3 className="font-display text-base font-bold text-cardink">
                <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full align-middle text-xs text-white"
                  style={{ background: 'var(--color-accent)', color: 'var(--color-on-accent)' }}>{lv.level}</span>
                {lv.title}
              </h3>
              <p className="text-[13px] text-mutedink">{lv.goal}</p>
              <span className="ml-auto text-xs font-semibold text-mutedink">{lvDone}/{lv.nodes.length}</span>
            </div>
            <ol className="space-y-2.5">
              {lv.nodes.map((n) => (
                <RoadmapNode key={n.id} roadmap={roadmap} node={n}
                  open={openId === n.id} onToggleOpen={() => setOpenId(openId === n.id ? '' : n.id)} />
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/* ---------------- Lessons infra (sharded per-topic files) ---------------- */
const TOPIC_SLUG = {
  'SQL for Data Engineering': 'sql', 'Python for Data Pipelines': 'python',
  'Apache Spark and PySpark': 'spark', 'Kafka and Streaming': 'kafka',
  'Orchestration with Apache Airflow': 'airflow', 'dbt and Analytics Engineering': 'dbt',
  'Data Modeling and Warehousing': 'modeling', 'Lakehouse and Cloud Storage': 'lakehouse',
  'MongoDB': 'mongo', 'Apache Hive': 'hive', 'Tableau': 'tableau', 'HDFS': 'hdfs',
};

const lessonCache = {};
function useLessonTrack(slug) {
  const [state, setState] = useState(() =>
    lessonCache[slug] ? { status: 'ok', track: lessonCache[slug] } : { status: 'loading', track: null });
  useEffect(() => {
    if (!slug) return;
    if (lessonCache[slug]) { setState({ status: 'ok', track: lessonCache[slug] }); return; }
    let cancelled = false;
    setState({ status: 'loading', track: null });
    fetch('/data/lessons/' + slug + '.json')
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((j) => { lessonCache[slug] = j; if (!cancelled) setState({ status: 'ok', track: j }); })
      .catch(() => { if (!cancelled) setState({ status: 'error', track: null }); });
    return () => { cancelled = true; };
  }, [slug]);
  return state;
}

function Markdown({ text }) {
  const html = useMemo(() => {
    try {
      if (window.marked) return window.marked.parse(text || '', { breaks: true });
    } catch (e) { /* fall through to plain text */ }
    return null;
  }, [text]);
  if (html) return <div className="markdown" dangerouslySetInnerHTML={{ __html: html }} />;
  return <pre className="codeblock codeblock-light dense-scroll max-h-96 overflow-auto p-3">{text}</pre>;
}

let sqlJsPromise = null;
function loadSqlJs() {
  if (!sqlJsPromise) {
    sqlJsPromise = window.initSqlJs({
      locateFile: (f) => 'https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/' + f,
    });
  }
  return sqlJsPromise;
}

/* ---------------- Skill study guide ---------------- */
function SkillView() {
  const dispatch = useDispatch();
  const topic = useSelector((s) => s.ui.skillTopic);
  const skillGuides = useSelector((s) => s.data.payload?.skill_guides || []);
  const labs = useSelector((s) => s.data.payload?.sample_labs || []);
  const progress = useSelector((s) => s.progress);
  const [openAnswer, setOpenAnswer] = useState(-1);
  const guide = skillGuides.find((g) => g.topic === topic) || skillGuides[0];
  if (!guide) return <p className="text-sm text-mutedink">No skill guides in this dataset.</p>;
  const sections = guide.sections || [];
  const interview = guide.interview || [];
  const readSecs = (progress['sg:' + guide.topic] || []).length;
  const confident = (progress['int:' + guide.topic] || []).length;
  const lab = labs.find((l) => l.topic === guide.topic);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="skill-pick" className="text-sm text-mutedink">Skill:</label>
        <select id="skill-pick" value={guide.topic}
          onChange={(e) => dispatch({ type: UI_PATCH, patch: { skillTopic: e.target.value } })}
          className="cursor-pointer rounded-md border border-line bg-card px-2 py-1.5 text-sm font-semibold text-cardink">
          {skillGuides.map((g) => <option key={g.topic} value={g.topic}>{g.topic}</option>)}
        </select>
        <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'home' } })}
          className="cursor-pointer text-sm font-medium text-primary hover:underline">Home</button>
      </div>

      <section className="rounded-lg border border-line bg-card p-4 sm:p-5" aria-label={`${guide.topic} study guide`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-muted text-cardink">
            <Icon d={TOPIC_ICON[guide.topic] || ICONS.book} className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold text-cardink">{guide.topic}</h2>
            <p className="text-[13px] text-mutedink">{guide.tagline}</p>
          </div>
          <div className="rounded-md border border-line bg-muted px-3 py-1.5 text-right">
            <strong className="block font-display text-lg leading-none" style={{ color: 'var(--color-accent-text)' }}>{guide.demand?.share}</strong>
            <span className="text-[11px] text-mutedink">of postings ask for this</span>
          </div>
        </div>
        {guide.demand?.note && <p className="mt-2 text-[13px] text-mutedink">{guide.demand.note}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button"
            onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'roadmap', roadmapTopic: guide.topic } })}
            className="flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold text-white transition-colors duration-150 hover:opacity-90"
            style={{ background: 'var(--color-primary)', color: 'var(--color-on-primary)' }}>
            <Icon d={ICONS.flag} /> Open roadmap
          </button>
          {TOPIC_SLUG[guide.topic] && (
            <button type="button"
              onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'lessons', lessonTopic: TOPIC_SLUG[guide.topic] } })}
              className="flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-muted px-3 py-1.5 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
              <Icon d={ICONS.book} /> In-depth lessons
            </button>
          )}
          {lab && (
            <button type="button"
              onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'lab', labId: lab.id } })}
              className="flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-muted px-3 py-1.5 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
              <Icon d={ICONS.play} /> Hands-on lab
            </button>
          )}
          <span className="self-center text-xs text-mutedink">{readSecs}/{sections.length} sections read · {confident}/{interview.length} interview-ready</span>
        </div>
      </section>

      <section aria-label="Study material">
        <h3 className="mb-2 font-display text-base font-bold text-cardink">Study material</h3>
        <ol className="space-y-2.5">
          {sections.map((s, i) => {
            const isRead = (progress['sg:' + guide.topic] || []).includes(i);
            return (
              <li key={i} className={`rounded-lg border p-3 sm:p-4 ${isRead ? 'border-primary' : 'border-line bg-card'}`}>
                <div className="flex items-start gap-2.5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-sm font-bold text-white"
                    style={{ background: 'var(--color-accent)', color: 'var(--color-on-accent)' }}>{i + 1}</span>
                  <div className="min-w-0 flex-1 space-y-2">
                    <h4 className="font-display text-sm font-bold text-cardink">{s.heading}</h4>
                    <p className="text-[13px] leading-relaxed text-mutedink">{s.body}</p>
                    <ul className="list-disc space-y-0.5 pl-5 text-[13px] text-cardink">
                      {(s.key_points || []).map((k, j) => <li key={j}>{k}</li>)}
                    </ul>
                    {s.example?.code && <CodeBlock code={s.example.code} label={'Example: ' + (s.example.title || '')} />}
                    <button type="button"
                      onClick={() => dispatch({ type: TOGGLE_ITEM, key: 'sg:' + guide.topic, id: i })}
                      aria-pressed={isRead}
                      className="cursor-pointer rounded-md px-3 py-1 text-[13px] font-semibold text-white transition-colors duration-150 hover:opacity-90"
                      style={{ background: isRead ? 'var(--color-muted)' : 'var(--color-primary)', color: isRead ? 'var(--color-muted-foreground)' : 'var(--color-on-primary)' }}>
                      {isRead ? 'Mark unread' : 'Mark read'}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-label="Interview prep">
        <h3 className="mb-2 font-display text-base font-bold text-cardink">Interview prep</h3>
        <ol className="space-y-2">
          {interview.map((qa, i) => {
            const knows = (progress['int:' + guide.topic] || []).includes(i);
            return (
              <li key={i} className={`rounded-lg border p-3 ${knows ? 'border-primary' : 'border-line bg-card'}`}>
                <button type="button" onClick={() => setOpenAnswer(openAnswer === i ? -1 : i)} aria-expanded={openAnswer === i}
                  className="w-full cursor-pointer text-left font-display text-sm font-semibold text-cardink">
                  Q{i + 1}: {qa.q}
                </button>
                {openAnswer === i && <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-mutedink">{qa.a}</p>}
                <button type="button" onClick={() => dispatch({ type: TOGGLE_ITEM, key: 'int:' + guide.topic, id: i })}
                  aria-pressed={knows}
                  className="mt-2 cursor-pointer rounded-md border border-line bg-muted px-2.5 py-1 text-xs font-semibold text-cardink transition-colors duration-150 hover:border-primary">
                  {knows ? 'Confident — unmark' : 'I can answer this'}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="rounded-lg border border-line bg-card p-4" aria-label="Sources">
        <h3 className="mb-1.5 font-display text-sm font-semibold text-cardink">Sources</h3>
        <ul className="space-y-1 text-sm">
          {(guide.resources || []).map((r) => (
            <li key={r.url}>
              <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">
                <Icon d={ICONS.link} />{r.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ---------------- Lessons: try-it, playground, checkpoint ---------------- */
function SqlPlayground({ playground, solution }) {
  const [query, setQuery] = useState(playground.starter || '');
  const [db, setDb] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setDb(null); setLoadError(''); setResult(null);
    setQuery(playground.starter || '');
    if (!window.initSqlJs) { setLoadError('SQL engine failed to load (needs internet for the CDN).'); return; }
    loadSqlJs().then((SQL) => {
      if (cancelled) return;
      try {
        const d = new SQL.Database();
        d.exec(playground.setup);
        setDb(d);
      } catch (e) {
        setLoadError('Dataset failed to load: ' + e.message);
      }
    }).catch(() => { if (!cancelled) setLoadError('SQL engine failed to load (needs internet for the CDN).'); });
    return () => { cancelled = true; try { db && db.close(); } catch (e) { /* noop */ } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playground.setup]);

  const run = () => {
    if (!db) return;
    try {
      const out = db.exec(query);
      setResult({ ok: true, sets: out });
    } catch (e) {
      setResult({ ok: false, error: e.message });
    }
  };

  const first = result && result.ok && result.sets[0];
  const rowCount = first ? first.values.length : 0;
  const matches = first && playground.expected_rows != null && rowCount === playground.expected_rows;

  return (
    <div className="rounded-md border border-line bg-muted p-2.5">
      <p className="mb-1.5 text-xs font-semibold text-cardink">Try it live — edit and run (SQLite in your browser)</p>
      {loadError && <p className="mb-2 text-[13px]" style={{ color: 'var(--color-destructive)' }}>{loadError}</p>}
      <label htmlFor="sql-q" className="sr-only">SQL query</label>
      <textarea id="sql-q" rows="4" value={query} onChange={(e) => setQuery(e.target.value)} disabled={!db}
        spellCheck="false"
        className="codeblock dense-scroll max-h-48 w-full overflow-auto p-2.5 font-display" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={run} disabled={!db}
          className="cursor-pointer rounded-md px-3 py-1.5 text-sm font-semibold text-white transition-colors duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ background: 'var(--color-primary)', color: 'var(--color-on-primary)' }}>
          {db ? 'Run query' : 'Loading engine…'}
        </button>
        <button type="button" onClick={() => { setQuery(playground.starter || ''); setResult(null); }}
          className="cursor-pointer rounded-md border border-line bg-card px-2.5 py-1.5 text-[13px] font-semibold text-cardink transition-colors duration-150 hover:border-primary">
          Reset
        </button>
        <button type="button" onClick={() => setQuery(solution)}
          className="cursor-pointer rounded-md border border-line bg-card px-2.5 py-1.5 text-[13px] font-semibold text-cardink transition-colors duration-150 hover:border-primary">
          Fill solution
        </button>
        {playground.expected_rows != null && (
          <span className="text-xs text-mutedink">Expected: {playground.expected_rows} rows</span>
        )}
      </div>
      {result && !result.ok && (
        <p className="mt-2 rounded-md border border-line bg-card p-2 font-display text-xs" style={{ color: 'var(--color-destructive)' }}>{result.error}</p>
      )}
      {result && result.ok && (
        <div className="mt-2">
          {first ? (
            <div className="overflow-x-auto rounded-md border border-line">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-muted">
                    {first.columns.map((c) => <th key={c} className="border-b border-line px-2 py-1 text-left font-display text-cardink">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {first.values.slice(0, 50).map((row, i) => (
                    <tr key={i} className="bg-card">
                      {row.map((v, j) => <td key={j} className="border-b border-line px-2 py-1 font-display text-cardink">{v === null ? 'NULL' : String(v)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-[13px] text-mutedink">Query ran, no rows returned.</p>}
          <p className={`mt-1 text-xs font-semibold ${matches ? '' : 'text-mutedink'}`}
            style={matches ? { color: 'var(--color-primary)' } : undefined}>
            {rowCount} row{rowCount === 1 ? '' : 's'}{matches ? ' — matches the expected output. Well done.' : ''}
          </p>
        </div>
      )}
    </div>
  );
}

function TryIt({ lesson }) {
  const [hintsShown, setHintsShown] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const ti = lesson.try_it || {};
  const hints = ti.hints || [];
  return (
    <div className="rounded-lg border border-line bg-card p-3 sm:p-4">
      <h4 className="font-display text-sm font-bold text-cardink">Try it yourself</h4>
      <p className="mt-1 text-[13px] leading-relaxed text-mutedink">{ti.prompt}</p>
      {hintsShown > 0 && (
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] text-cardink">
          {hints.slice(0, hintsShown).map((h, i) => <li key={i}><strong>Hint {i + 1}:</strong> {h}</li>)}
        </ol>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {hintsShown < hints.length && (
          <button type="button" onClick={() => setHintsShown(hintsShown + 1)}
            className="cursor-pointer rounded-md border border-line bg-muted px-3 py-1.5 text-[13px] font-semibold text-cardink transition-colors duration-150 hover:border-primary">
            Show hint {hintsShown + 1} of {hints.length}
          </button>
        )}
        <button type="button" onClick={() => setShowSolution(!showSolution)} aria-expanded={showSolution}
          className="cursor-pointer rounded-md border border-line bg-muted px-3 py-1.5 text-[13px] font-semibold text-cardink transition-colors duration-150 hover:border-primary">
          {showSolution ? 'Hide solution' : 'Show solution'}
        </button>
      </div>
      {showSolution && (
        <div className="mt-2">
          <CodeBlock code={ti.solution || ''} label="Solution — compare after attempting" />
        </div>
      )}
      {ti.playground && (
        <div className="mt-3"><SqlPlayground playground={ti.playground} solution={ti.solution || ''} /></div>
      )}
    </div>
  );
}

function Checkpoint({ lesson }) {
  const [picked, setPicked] = useState(-1);
  const cp = lesson.checkpoint || {};
  const options = cp.options || [];
  return (
    <div className="rounded-lg border border-line bg-card p-3 sm:p-4">
      <h4 className="font-display text-sm font-bold text-cardink">Checkpoint</h4>
      <p className="mt-1 text-[13px] font-medium text-cardink">{cp.q}</p>
      <div className="mt-2 grid gap-1.5">
        {options.map((o, i) => {
          const isAnswer = picked >= 0 && i === cp.answer;
          const isWrong = picked === i && i !== cp.answer;
          return (
            <button key={i} type="button" disabled={picked >= 0}
              onClick={() => setPicked(i)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-left text-[13px] transition-colors duration-150 ${picked >= 0 ? 'cursor-default' : 'hover:border-primary'} ${isAnswer ? 'border-primary font-semibold' : isWrong ? '' : 'border-line bg-card text-cardink'}`}
              style={isAnswer ? { background: 'var(--color-muted)' } : isWrong ? { color: 'var(--color-destructive)' } : undefined}>
              {o}
            </button>
          );
        })}
      </div>
      {picked >= 0 && (
        <p className="mt-2 text-[13px] text-mutedink">
          <strong className="text-cardink">{picked === cp.answer ? 'Correct. ' : 'Not quite. '}</strong>{cp.why}
          {picked !== cp.answer && (
            <button type="button" onClick={() => setPicked(-1)}
              className="ml-2 cursor-pointer font-semibold text-primary hover:underline">Try again</button>
          )}
        </p>
      )}
    </div>
  );
}

/* ---------------- Lessons list + detail ---------------- */
function LessonsList() {
  const dispatch = useDispatch();
  const slug = useSelector((s) => s.ui.lessonTopic);
  const roadmaps = useSelector((s) => s.data.payload?.roadmaps || []);
  const progress = useSelector((s) => s.progress);
  const { status, track } = useLessonTrack(slug);
  const roadmap = roadmaps.find((r) => TOPIC_SLUG[r.topic] === slug);
  const done = progress['lesson:' + slug] || [];
  const lessons = track?.lessons || [];

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="lesson-track-pick" className="text-sm text-mutedink">Track:</label>
        <select id="lesson-track-pick" value={slug}
          onChange={(e) => dispatch({ type: UI_PATCH, patch: { lessonTopic: e.target.value } })}
          className="cursor-pointer rounded-md border border-line bg-card px-2 py-1.5 text-sm font-semibold text-cardink">
          {Object.entries(TOPIC_SLUG).map(([topic, s]) => <option key={s} value={s}>{topic}</option>)}
        </select>
        {roadmap && (
          <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'roadmap', roadmapTopic: roadmap.topic } })}
            className="cursor-pointer text-sm font-medium text-primary hover:underline">Open roadmap</button>
        )}
        <span className="ml-auto font-display text-sm font-semibold text-cardink">{done.length}/{lessons.length || '…'}</span>
      </div>
      {status === 'loading' && <p className="rounded-lg border border-line bg-card p-4 text-sm text-mutedink">Loading lessons…</p>}
      {status === 'error' && <p className="rounded-lg border border-line bg-card p-4 text-sm text-mutedink">Could not load lessons for this track.</p>}
      {status === 'ok' && (
        (track.chapters && track.chapters.length ? track.chapters.map((ch, ci) => {
          const chLessons = lessons.filter((l) => l.chapter === ci);
          const chDone = chLessons.filter((l) => done.includes(l.slug)).length;
          return (
            <section key={ci} className="mb-4" aria-label={`Chapter ${ci + 1}: ${ch.title}`}>
              <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <h3 className="font-display text-base font-bold text-cardink">
                  <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full align-middle text-xs"
                    style={{ background: 'var(--color-accent)', color: 'var(--color-on-accent)' }}>{ci + 1}</span>
                  {ch.title}
                </h3>
                <p className="text-[13px] text-mutedink">{ch.goal}</p>
                <span className="ml-auto text-xs font-semibold text-mutedink">{chDone}/{chLessons.length}</span>
              </div>
              <ol className="space-y-2.5">
                {chLessons.map((l) => {
                  const i = lessons.findIndex((x) => x.slug === l.slug);
                  const isDone = done.includes(l.slug);
                  return (
                    <li key={l.slug}>
                      <button type="button"
                        onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'lesson', lessonTopic: slug, lessonSlug: l.slug } })}
                        className={`w-full cursor-pointer rounded-lg border p-3 text-left transition-colors duration-150 hover:border-primary sm:p-4 ${isDone ? 'border-primary' : 'border-line bg-card'}`}>
                        <div className="flex items-start gap-2.5">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-sm font-bold"
                            style={{ background: isDone ? 'var(--color-primary)' : 'var(--color-accent)', color: isDone ? 'var(--color-on-primary)' : 'var(--color-on-accent)' }}>
                            {isDone ? <Icon d={ICONS.check} /> : i + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <strong className="font-display text-sm text-cardink">Lesson {i + 1}: {l.title}</strong>
                              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-mutedink">Level {l.level}</span>
                              <span className="inline-flex items-center gap-1 text-xs text-mutedink"><Icon d={ICONS.clock} />{l.estimate}</span>
                            </span>
                            <span className="mt-0.5 block text-[13px] text-mutedink">{(l.key_points || []).slice(0, 3).join(' · ')}</span>
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        }) : (
          <p className="rounded-lg border border-line bg-card p-4 text-sm text-mutedink">No lessons in this track yet.</p>
        ))
      )}
    </div>
  );
}

function LessonDetail() {
  const dispatch = useDispatch();
  const slug = useSelector((s) => s.ui.lessonTopic);
  const lessonSlug = useSelector((s) => s.ui.lessonSlug);
  const progress = useSelector((s) => s.progress);
  const { status, track } = useLessonTrack(slug);
  const lessons = track?.lessons || [];
  const idx = Math.max(0, lessons.findIndex((l) => l.slug === lessonSlug));
  const lesson = lessons[idx];
  const key = 'lesson:' + slug;
  const isDone = lesson && (progress[key] || []).includes(lesson.slug);
  const prev = idx > 0 ? lessons[idx - 1] : null;
  const next = idx < lessons.length - 1 ? lessons[idx + 1] : null;
  const chapter = lesson && track && track.chapters && typeof lesson.chapter === 'number'
    ? track.chapters[lesson.chapter] : null;

  useEffect(() => { window.scrollTo(0, 0); }, [lessonSlug]);

  if (status === 'loading') return <p className="mx-auto max-w-4xl rounded-lg border border-line bg-card p-4 text-sm text-mutedink">Loading lesson…</p>;
  if (status === 'error' || !lesson) return <p className="mx-auto max-w-4xl rounded-lg border border-line bg-card p-4 text-sm text-mutedink">Lesson not found.</p>;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'lessons' } })}
          className="cursor-pointer text-sm font-medium text-primary hover:underline">All lessons</button>
        <span className="ml-auto font-display text-sm font-semibold text-cardink">Lesson {idx + 1} of {lessons.length}</span>
      </div>
      <article className="rounded-lg border border-line bg-card p-4 sm:p-5" aria-label={lesson.title}>
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-cardink">{track.topic}</span>
          {chapter && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-mutedink">
              Ch {(lesson.chapter ?? 0) + 1} · {chapter.title}
            </span>
          )}
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-mutedink">Level {lesson.level}</span>
          <span className="inline-flex items-center gap-1 text-xs text-mutedink"><Icon d={ICONS.clock} />{lesson.estimate}</span>
        </div>
        <h2 className="font-display text-xl font-bold text-cardink">{lesson.title}</h2>
        <div className="mt-3"><Markdown text={lesson.body} /></div>
        <div className="mt-3 rounded-md border border-line bg-muted p-2.5">
          <h3 className="mb-1 font-display text-[13px] font-semibold text-cardink">Key takeaways</h3>
          <ul className="list-disc space-y-0.5 pl-5 text-[13px] text-cardink">
            {(lesson.key_points || []).map((k, i) => <li key={i}>{k}</li>)}
          </ul>
        </div>
      </article>
      <TryIt key={'try-' + lesson.slug} lesson={lesson} />
      <Checkpoint key={'quiz-' + lesson.slug} lesson={lesson} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button"
          onClick={() => dispatch({ type: TOGGLE_ITEM, key, id: lesson.slug })}
          className="cursor-pointer rounded-md px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:opacity-90"
          style={{ background: isDone ? 'var(--color-muted)' : 'var(--color-primary)', color: isDone ? 'var(--color-muted-foreground)' : 'var(--color-on-primary)' }}>
          {isDone ? 'Mark not done' : 'Mark lesson complete'}
        </button>
        <span className="ml-auto flex gap-2">
          {prev && (
            <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { lessonSlug: prev.slug } })}
              className="cursor-pointer rounded-md border border-line bg-card px-3 py-2 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
              ← {prev.title.slice(0, 22)}{prev.title.length > 22 ? '…' : ''}
            </button>
          )}
          {next && (
            <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { lessonSlug: next.slug } })}
              className="cursor-pointer rounded-md border border-line bg-card px-3 py-2 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
              Next: {next.title.slice(0, 22)}{next.title.length > 22 ? '…' : ''} →
            </button>
          )}
        </span>
      </div>
    </div>
  );
}

/* ---------------- Sample labs ---------------- */
function LabsList() {
  const dispatch = useDispatch();
  const labs = useSelector((s) => s.data.payload?.sample_labs || []);
  const progress = useSelector((s) => s.progress);
  return (
    <div className="space-y-3">
      <div>
        <h2 className="font-display text-xl font-bold text-cardink">From-scratch labs</h2>
        <p className="text-sm text-mutedink">Real scenarios with datasets, starter code, hidden solutions and expected outputs. Try each task before revealing the solution.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {labs.map((lab) => {
          const total = (lab.tasks || []).length;
          const done = (progress['lab:' + lab.id] || []).length;
          return (
            <article key={lab.id} className="flex flex-col rounded-lg border border-line bg-card p-4">
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <DifficultyBadge level={lab.difficulty} />
                <span className="inline-flex items-center gap-1 text-xs text-mutedink"><Icon d={ICONS.clock} />{lab.estimate}</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-cardink">{lab.topic}</span>
                <span className="ml-auto text-xs text-mutedink">{done}/{total}</span>
              </div>
              <h3 className="font-display text-base font-bold text-cardink">{lab.title}</h3>
              <p className="mt-1 line-clamp-2 text-[13px] text-mutedink">{lab.scenario}</p>
              <div className="mt-2"><ProgressBar value={pct(done, total)} label={`${lab.title} progress`} /></div>
              <button type="button"
                onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'lab', labId: lab.id } })}
                className="mt-3 flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold text-white transition-colors duration-150 hover:opacity-90"
                style={{ background: 'var(--color-primary)', color: 'var(--color-on-primary)' }}>
                <Icon d={ICONS.play} /> {done ? `Continue (${done}/${total})` : `Start lab (${total} tasks)`}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function LabTask({ lab, task }) {
  const dispatch = useDispatch();
  const key = 'lab:' + lab.id;
  const doneList = useSelector((s) => s.progress[key] || []);
  const isDone = doneList.includes(task.n);
  const [showSolution, setShowSolution] = useState(false);
  return (
    <li className={`rounded-lg border p-3 sm:p-4 ${isDone ? 'border-primary' : 'border-line bg-card'}`}>
      <div className="flex items-start gap-2.5">
        <button type="button" aria-pressed={isDone} aria-label={`Mark task ${task.n} ${isDone ? 'not done' : 'done'}`}
          onClick={() => dispatch({ type: TOGGLE_ITEM, key, id: task.n })}
          className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-md border text-sm font-bold transition-colors duration-150"
          style={isDone
            ? { background: 'var(--color-primary)', borderColor: 'var(--color-primary)', color: 'var(--color-on-primary)' }
            : { borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
          {isDone ? <Icon d={ICONS.check} /> : task.n}
        </button>
        <div className="min-w-0 flex-1 space-y-2">
          <h4 className={`font-display text-sm font-bold ${isDone ? 'text-mutedink line-through' : 'text-cardink'}`}>
            Task {task.n}: {task.title}
          </h4>
          <p className="text-[13px] leading-relaxed text-mutedink">{task.instructions}</p>
          {task.starter && <CodeBlock code={task.starter} light label="Starter — fill in the blanks" />}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setShowSolution(!showSolution)} aria-expanded={showSolution}
              className="flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-muted px-3 py-1.5 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
              <Icon d={ICONS.eye} /> {showSolution ? 'Hide solution' : 'Show solution'}
            </button>
            <button type="button" onClick={() => dispatch({ type: TOGGLE_ITEM, key, id: task.n })}
              className="cursor-pointer rounded-md px-3 py-1.5 text-sm font-semibold text-white transition-colors duration-150 hover:opacity-90"
              style={{ background: isDone ? 'var(--color-muted)' : 'var(--color-primary)', color: isDone ? 'var(--color-muted-foreground)' : 'var(--color-on-primary)' }}>
              {isDone ? 'Reopen' : 'Mark done'}
            </button>
          </div>
          {showSolution && (
            <div className="space-y-2">
              <CodeBlock code={task.solution} label="Solution" />
              <p className="rounded-md border border-line bg-muted p-2 text-[13px] text-cardink">
                <strong>Expected:</strong> <span className="font-display text-[12.5px]">{task.expected_output}</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

function LabDetail() {
  const dispatch = useDispatch();
  const labId = useSelector((s) => s.ui.labId);
  const labs = useSelector((s) => s.data.payload?.sample_labs || []);
  const progress = useSelector((s) => s.progress);
  const lab = labs.find((l) => l.id === labId) || labs[0];
  if (!lab) return <p className="text-sm text-mutedink">No sample labs in this dataset.</p>;
  const total = (lab.tasks || []).length;
  const done = (progress['lab:' + lab.id] || []).length;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'labs' } })}
          className="cursor-pointer text-sm font-medium text-primary hover:underline">All labs</button>
        <span className="ml-auto font-display text-sm font-semibold text-cardink">Task {Math.min(done + 1, total)} of {total}</span>
      </div>
      <section className="rounded-lg border border-line bg-card p-4 sm:p-5" aria-label={lab.title}>
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          <DifficultyBadge level={lab.difficulty} />
          <span className="inline-flex items-center gap-1 text-xs text-mutedink"><Icon d={ICONS.clock} />{lab.estimate}</span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-cardink">{lab.topic}</span>
        </div>
        <h2 className="font-display text-xl font-bold text-cardink">{lab.title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-mutedink">{lab.scenario}</p>
        <div className="mt-2"><ProgressBar value={pct(done, total)} label={`${lab.title} progress`} /></div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <h3 className="mb-1 font-display text-sm font-semibold text-cardink">You will be able to</h3>
            <ul className="list-disc space-y-0.5 pl-5 text-[13px] text-mutedink">
              {(lab.objectives || []).map((o, i) => <li key={i}>{o}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="mb-1 font-display text-sm font-semibold text-cardink">Setup</h3>
            <ul className="list-disc space-y-0.5 pl-5 text-[13px] text-mutedink">
              {(lab.setup || []).map((s, i) => <li key={i} className="font-display text-[12.5px]">{s}</li>)}
            </ul>
          </div>
        </div>
        {lab.dataset && (
          <details className="mt-3 rounded-md border border-line bg-muted p-2.5">
            <summary className="cursor-pointer text-sm font-semibold text-cardink">Lab dataset (copy this first)</summary>
            <div className="mt-2"><CodeBlock code={lab.dataset} label="Dataset" /></div>
          </details>
        )}
      </section>
      <ol className="space-y-2.5">
        {(lab.tasks || []).map((t) => <LabTask key={t.n} lab={lab} task={t} />)}
      </ol>
      {done === total && total > 0 && (
        <div className="rounded-lg border border-line bg-card p-4 text-center">
          <p className="text-sm font-semibold text-cardink">Lab complete — {done}/{total}.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <button type="button"
              onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'roadmap', roadmapTopic: lab.topic } })}
              className="cursor-pointer rounded-md px-3 py-1.5 text-sm font-semibold text-white transition-colors duration-150 hover:opacity-90"
              style={{ background: 'var(--color-primary)', color: 'var(--color-on-primary)' }}>
              Continue the {lab.topic} roadmap
            </button>
            <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { view: 'labs' } })}
              className="cursor-pointer rounded-md border border-line bg-muted px-3 py-1.5 text-sm font-semibold text-cardink transition-colors duration-150 hover:border-primary">
              Try the next lab
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Archive (original college labs) ---------------- */
function ArchiveSidebar({ topics, languages, shown, total, withSteps }) {
  const dispatch = useDispatch();
  const ui = useSelector((s) => s.ui);
  const notes = useSelector((s) => s.data.payload?.notes || []);
  const patch = (p) => dispatch({ type: UI_PATCH, patch: p });
  return (
    <aside className="space-y-3">
      <section className="rounded-lg border border-line bg-card p-3.5" aria-label="Library stats">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-mutedink">Library</h2>
        <div className="grid grid-cols-3 gap-2">
          {[[shown, 'shown'], [total, 'total'], [withSteps, 'guided']].map(([n, label]) => (
            <div key={label} className="rounded-md border border-line bg-muted px-2 py-1.5">
              <strong className="block font-display text-xl leading-none text-cardink">{n}</strong>
              <span className="text-xs text-mutedink">{label}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-lg border border-line bg-card p-3.5" aria-label="Filter by topic">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-mutedink">Topic</h2>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" aria-pressed={ui.topic === ''}
            onClick={() => patch({ topic: '' })}
            className={`cursor-pointer rounded-full border px-2.5 py-1 text-[13px] transition-colors duration-150 ${ui.topic === '' ? 'border-[var(--pill-active-bg)] text-white' : 'border-line bg-muted text-cardink hover:border-primary'}`}
            style={ui.topic === '' ? { background: 'var(--pill-active-bg)', color: 'var(--pill-active-fg)' } : undefined}>
            All ({total})
          </button>
          {topics.map(([t, n]) => (
            <button key={t} type="button" aria-pressed={ui.topic === t}
              onClick={() => patch({ topic: ui.topic === t ? '' : t })}
              className={`cursor-pointer rounded-full border px-2.5 py-1 text-[13px] transition-colors duration-150 ${ui.topic === t ? 'border-[var(--pill-active-bg)] text-white' : 'border-line bg-muted text-cardink hover:border-primary'}`}
              style={ui.topic === t ? { background: 'var(--pill-active-bg)', color: 'var(--pill-active-fg)' } : undefined}>
              {t} ({n})
            </button>
          ))}
        </div>
      </section>
      <section className="rounded-lg border border-line bg-card p-3.5" aria-label="Refine">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-mutedink">Refine</h2>
        <label className="mb-2.5 grid gap-1 text-[13px] text-mutedink">Language
          <select value={ui.language} onChange={(e) => patch({ language: e.target.value })}
            className="cursor-pointer rounded-md border border-line bg-card px-2 py-1.5 text-sm text-cardink">
            <option value="">All languages</option>
            {languages.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </label>
        <label className="mb-2.5 grid gap-1 text-[13px] text-mutedink">Sort
          <select value={ui.sort} onChange={(e) => patch({ sort: e.target.value })}
            className="cursor-pointer rounded-md border border-line bg-card px-2 py-1.5 text-sm text-cardink">
            <option value="assignment">Assignment no.</option>
            <option value="title">Title A–Z</option>
            <option value="topic">Topic A–Z</option>
          </select>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-cardink">
          <input type="checkbox" checked={ui.codeOnly} onChange={(e) => patch({ codeOnly: e.target.checked })} className="h-4 w-4 accent-[var(--color-primary)]" />
          Only with extracted code
        </label>
      </section>
      <section className="rounded-lg border border-line bg-card p-3.5" aria-label="About this data">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-mutedink">About this data</h2>
        <ul className="list-disc space-y-1 pl-4 text-[13px] text-mutedink">
          {notes.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
      </section>
    </aside>
  );
}

function ArchiveCard({ exp, active, doneCount }) {
  const dispatch = useDispatch();
  const totalSteps = (exp.tutorial_steps || []).length;
  return (
    <button type="button" onClick={() => dispatch({ type: UI_PATCH, patch: { activeId: exp.id, tab: 'tutorial' } })}
      aria-pressed={active}
      className={`w-full cursor-pointer rounded-lg border bg-card p-3 text-left transition-colors duration-150 hover:border-primary ${active ? 'border-primary' : 'border-line'}`}
      style={active ? { boxShadow: '0 0 0 2px var(--color-border)' } : undefined}>
      <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-mutedink">
        <span>Assignment {exp.assignment_number ?? '—'}</span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-cardink">{exp.topic}</span>
        <span className="rounded-full border border-line px-2 py-0.5 font-display text-[11px]">{exp.language}</span>
        {totalSteps > 0 && (
          <span className="ml-auto font-medium" style={{ color: 'var(--color-accent-text)' }}>
            {doneCount}/{totalSteps} steps
          </span>
        )}
      </div>
      <h3 className="font-display text-[15px] font-semibold leading-snug text-cardink">{exp.title}</h3>
      <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-mutedink">{shortAim(exp.aim_objectives)}</p>
    </button>
  );
}

function ArchiveSteps({ exp }) {
  const dispatch = useDispatch();
  const done = useSelector((s) => s.progress[exp.id] || []);
  const steps = exp.tutorial_steps || [];
  if (!steps.length) return <p className="text-sm text-mutedink">No guided steps for this lab yet.</p>;
  return (
    <ol className="space-y-2.5">
      {steps.map((st) => {
        const isDone = done.includes(st.step);
        return (
          <li key={st.step} className={`rounded-lg border p-3 ${isDone ? 'border-primary bg-muted' : 'border-line bg-card'}`}>
            <div className="flex items-start gap-2.5">
              <button type="button" aria-pressed={isDone} aria-label={`Mark step ${st.step} ${isDone ? 'not done' : 'done'}`}
                onClick={() => dispatch({ type: TOGGLE_STEP, expId: exp.id, step: st.step })}
                className="mt-0.5 grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full border text-xs font-bold transition-colors duration-150"
                style={isDone ? { background: 'var(--step-done-bg)', borderColor: 'var(--step-done-bg)', color: 'var(--step-done-fg)' } : { borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
                {isDone ? <Icon d={ICONS.check} /> : st.step}
              </button>
              <div className="min-w-0 flex-1">
                <h5 className={`font-display text-sm font-semibold ${isDone ? 'text-mutedink line-through' : 'text-cardink'}`}>
                  Step {st.step}: {st.title}
                </h5>
                <p className="mt-0.5 text-[13px] leading-relaxed text-mutedink">{st.details}</p>
                {st.command && <div className="mt-2"><CodeBlock code={st.command} label="Command / formula" /></div>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const ARCHIVE_TABS = [['tutorial', 'Tutorial'], ['code', 'Code'], ['source', 'Source'], ['about', 'About']];

function ArchiveDetail({ exp }) {
  const dispatch = useDispatch();
  const tab = useSelector((s) => s.ui.tab);
  if (!exp) {
    return (
      <div className="grid min-h-[300px] place-items-center rounded-lg border border-line bg-card p-6 text-center">
        <p className="max-w-xs text-sm text-mutedink">Select a lab to walk through its step-by-step tutorial, code and source text.</p>
      </div>
    );
  }
  const code = (exp.code || '').trim();
  return (
    <article className="rounded-lg border border-line bg-card p-4 sm:p-5" aria-live="polite">
      <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-mutedink">
        <span>Assignment {exp.assignment_number ?? '—'} · ID {exp.id}</span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-cardink">{exp.topic}</span>
        <span className="rounded-full border border-line px-2 py-0.5 font-display text-[11px]">{exp.language}</span>
      </div>
      <h2 className="font-display text-xl font-bold leading-snug text-cardink">{exp.title}</h2>
      <p className="mb-1 mt-0.5 text-xs text-mutedink">{exp.source_file} · {exp.source_format}</p>
      <p className="whitespace-pre-line text-sm leading-relaxed text-mutedink">{exp.aim_objectives || 'Not present in sample data.'}</p>
      <div className="mb-3 mt-3 flex gap-1 border-b border-line" role="tablist" aria-label="Lab detail tabs">
        {ARCHIVE_TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id}
            onClick={() => dispatch({ type: UI_PATCH, patch: { tab: id } })}
            className={`cursor-pointer border-b-2 px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${tab === id ? 'border-[var(--color-accent)] text-cardink' : 'border-transparent text-mutedink hover:text-cardink'}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'tutorial' && <ArchiveSteps exp={exp} />}
      {tab === 'code' && (
        code
          ? <div className="space-y-2"><CodeBlock code={code} label="Extracted from lab PDF/DOCX" /><p className="text-xs text-mutedink">{exp.code_extraction_note}</p></div>
          : <p className="text-sm text-mutedink">No selectable code was recovered for this practical (screenshot-only PDF). See Source.</p>
      )}
      {tab === 'source' && (
        <div className="space-y-3">
          <pre className="codeblock codeblock-light dense-scroll max-h-72 overflow-auto p-3">{exp.source_text || '—'}</pre>
          {exp.ocr_text && (
            <details className="rounded-md border border-line bg-muted p-2.5">
              <summary className="cursor-pointer text-sm font-semibold text-cardink">OCR text ({exp.ocr_text.length.toLocaleString()} chars)</summary>
              <pre className="codeblock codeblock-light dense-scroll mt-2 max-h-72 overflow-auto p-3">{exp.ocr_text}</pre>
            </details>
          )}
        </div>
      )}
      {tab === 'about' && (
        <div className="space-y-3 text-sm">
          <div>
            <h4 className="mb-1 font-semibold text-cardink">Concepts</h4>
            <div className="flex flex-wrap gap-1.5">
              {(exp.concepts || []).map((c) => <span key={c} className="rounded-full border border-line bg-muted px-2 py-0.5 text-xs text-mutedink">{c}</span>)}
            </div>
          </div>
          <div>
            <h4 className="mb-1 font-semibold text-cardink">Subtopics</h4>
            <div className="flex flex-wrap gap-1.5">
              {(exp.subtopics || []).map((t) => <span key={t} className="rounded-full border border-line px-2 py-0.5 text-xs text-mutedink">{t}</span>)}
            </div>
          </div>
          <div>
            <h4 className="mb-1 font-semibold text-cardink">Web references</h4>
            <ul className="space-y-1">
              {(exp.references || []).map((r) => (
                <li key={r.url}>
                  <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">
                    <Icon d={ICONS.link} />{r.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </article>
  );
}

function ArchiveView() {
  const dispatch = useDispatch();
  const ui = useSelector((s) => s.ui);
  const progress = useSelector((s) => s.progress);
  const experiments = useSelector((s) => s.data.payload?.experiments || []);

  const topics = useMemo(() => {
    const map = new Map();
    experiments.forEach((e) => map.set(e.topic, (map.get(e.topic) || 0) + 1));
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [experiments]);
  const languages = useMemo(() => [...new Set(experiments.map((e) => e.language))].sort(), [experiments]);

  const rows = useMemo(() => {
    const q = ui.search.trim().toLowerCase();
    const out = experiments.filter((e) => {
      if (ui.topic && e.topic !== ui.topic) return false;
      if (ui.language && e.language !== ui.language) return false;
      if (ui.codeOnly && !(e.code || '').trim()) return false;
      if (!q) return true;
      return [e.title, e.topic, e.aim_objectives, e.code, e.source_file,
        (e.subtopics || []).join(' '), (e.tags || []).join(' '),
        (e.concepts || []).join(' '), (e.tutorial_steps || []).map((s) => s.title + ' ' + s.details).join(' ')]
        .join(' ').toLowerCase().includes(q);
    });
    out.sort((a, b) => {
      if (ui.sort === 'title') return String(a.title).localeCompare(String(b.title));
      if (ui.sort === 'topic') return String(a.topic).localeCompare(String(b.topic)) || (a.assignment_number ?? 999) - (b.assignment_number ?? 999);
      return (a.assignment_number ?? 999) - (b.assignment_number ?? 999) || a.id - b.id;
    });
    return out;
  }, [experiments, ui.search, ui.topic, ui.language, ui.sort, ui.codeOnly]);

  const active = experiments.find((e) => e.id === ui.activeId) || null;
  const withCode = rows.filter((e) => (e.code || '').trim()).length;
  const withSteps = experiments.filter((e) => (e.tutorial_steps || []).length).length;

  return (
    <div className="space-y-3">
      <div>
        <h2 className="font-display text-xl font-bold text-cardink">College lab archive</h2>
        <p className="text-sm text-mutedink">The original 13 practicals. Finish a roadmap first, then use these as revision.</p>
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[270px_minmax(0,1fr)_minmax(0,1.15fr)] lg:grid-cols-[250px_minmax(0,1fr)]">
        <ArchiveSidebar topics={topics} languages={languages} shown={rows.length} total={experiments.length} withSteps={withSteps} />
        <section aria-label="Labs" id="labs-list">
          <div className="relative mb-2">
            <span className="pointer-events-none absolute left-2.5 top-2.5 text-mutedink"><Icon d={ICONS.search} /></span>
            <label htmlFor="search" className="sr-only">Search labs</label>
            <input id="search" type="search" autoComplete="off" value={ui.search}
              onChange={(e) => dispatch({ type: UI_PATCH, patch: { search: e.target.value } })}
              placeholder="Search title, topic, code, tag…"
              className="w-full rounded-md border border-line bg-card py-2 pl-9 pr-8 text-sm text-cardink placeholder:text-mutedink" />
            {ui.search && (
              <button type="button" aria-label="Clear search" onClick={() => dispatch({ type: UI_PATCH, patch: { search: '' } })}
                className="absolute right-2 top-2 cursor-pointer rounded p-0.5 text-mutedink hover:text-cardink"><Icon d={ICONS.x} /></button>
            )}
          </div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[13px] text-mutedink">{rows.length} lab{rows.length === 1 ? '' : 's'} · {withCode} with code</p>
            <button type="button" onClick={() => dispatch({ type: UI_RESET_FILTERS })}
              className="cursor-pointer rounded-md border border-line bg-card px-2.5 py-1 text-[13px] text-cardink transition-colors duration-150 hover:border-primary">
              Clear filters
            </button>
          </div>
          <div className="space-y-2.5">
            {rows.length === 0 && <p className="rounded-lg border border-line bg-card p-4 text-sm text-mutedink">No labs match these filters.</p>}
            {rows.map((e) => (
              <ArchiveCard key={e.id} exp={e} active={e.id === ui.activeId} doneCount={(progress[e.id] || []).length} />
            ))}
          </div>
        </section>
        <div className="lg:col-span-2 xl:col-span-1">
          <div className="xl:sticky xl:top-4"><ArchiveDetail exp={active} /></div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- App ---------------- */
function App() {
  const dispatch = useDispatch();
  const { status, error } = useSelector((s) => s.data);
  const view = useSelector((s) => s.ui.view);
  const dark = useSelector((s) => s.ui.dark);

  useEffect(() => {
    document.documentElement.classList.toggle('light', !dark);
  }, [dark]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      dispatch({ type: SET_STATUS, status: 'loading' });
      try {
        const res = await fetch(DATA_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) dispatch({ type: SET_DATA, payload: json });
      } catch (err) {
        if (!cancelled) dispatch({ type: SET_STATUS, status: 'error' });
        console.error('Data load failed:', err);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="min-h-screen bg-base text-ink">
      <Header />
      <main className="mx-auto max-w-[1440px] px-4 py-4 sm:px-5">
        {status === 'loading' && <p className="rounded-lg border border-line bg-card p-4 text-sm text-mutedink">Loading learning data…</p>}
        {status === 'error' && (
          <p className="rounded-lg border border-line bg-card p-4 text-sm text-mutedink">
            Could not load {DATA_URL}. Run the portal with <code className="font-display">npm start</code> so the JSON file is served. {error}
          </p>
        )}
        {status === 'ok' && view === 'home' && <Home />}
        {status === 'ok' && view === 'roadmap' && <RoadmapDetail />}
        {status === 'ok' && view === 'skill' && <SkillView />}
        {status === 'ok' && view === 'lessons' && <LessonsList />}
        {status === 'ok' && view === 'lesson' && <LessonDetail />}
        {status === 'ok' && view === 'labs' && <LabsList />}
        {status === 'ok' && view === 'lab' && <LabDetail />}
        {status === 'ok' && view === 'archive' && <ArchiveView />}
      </main>
      <footer className="mx-auto max-w-[1440px] px-4 pb-6 sm:px-5">
        <p className="text-xs text-mutedink">React 18 + Redux + Tailwind · JSON-file data only, no API · Roadmaps, labs and diagrams authored from official docs and community guides.</p>
      </footer>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <Provider store={store}><App /></Provider>
);
