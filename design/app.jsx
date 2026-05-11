// Main App — routing state + shell

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "#7ad9a3",
  "density": "regular"
}/*EDITMODE-END*/;

const ACCENT_PRESETS = {
  "#7ad9a3": { accent: "oklch(0.74 0.13 150)", accent2: "oklch(0.62 0.14 150)", soft: "oklch(0.32 0.05 150)", fg: "oklch(0.14 0.02 150)", pos: "oklch(0.78 0.14 150)", posBg: "oklch(0.30 0.06 150)" },
  "#79b4ff": { accent: "oklch(0.75 0.13 240)", accent2: "oklch(0.62 0.14 240)", soft: "oklch(0.32 0.05 240)", fg: "oklch(0.14 0.02 240)", pos: "oklch(0.78 0.14 150)", posBg: "oklch(0.30 0.06 150)" },
  "#f0a875": { accent: "oklch(0.78 0.13 60)",  accent2: "oklch(0.66 0.14 60)",  soft: "oklch(0.34 0.06 60)",  fg: "oklch(0.16 0.03 60)",  pos: "oklch(0.78 0.14 150)", posBg: "oklch(0.30 0.06 150)" },
  "#c4a4ff": { accent: "oklch(0.74 0.13 300)", accent2: "oklch(0.62 0.14 300)", soft: "oklch(0.32 0.05 300)", fg: "oklch(0.14 0.02 300)", pos: "oklch(0.78 0.14 150)", posBg: "oklch(0.30 0.06 150)" },
};
const DENSITIES = { compact: 0.82, regular: 1, comfy: 1.15 };

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [route, setRoute] = React.useState({ page: "dashboard" });

  // Apply tweaks to :root
  React.useEffect(() => {
    const root = document.documentElement;
    const preset = ACCENT_PRESETS[t.accent] || ACCENT_PRESETS["#7ad9a3"];
    root.style.setProperty("--accent", preset.accent);
    root.style.setProperty("--accent-2", preset.accent2);
    root.style.setProperty("--accent-soft", preset.soft);
    root.style.setProperty("--accent-fg", preset.fg);
    root.style.setProperty("--dens", DENSITIES[t.density] || 1);
  }, [t.accent, t.density]);

  let pageEl;
  switch (route.page) {
    case "dashboard":         pageEl = <DashboardPage setRoute={setRoute} />; break;
    case "propositions":      pageEl = <PropositionsPage setRoute={setRoute} />; break;
    case "propositionDetail": pageEl = <PropositionDetailPage id={route.id} setRoute={setRoute} />; break;
    case "projects":          pageEl = <ProjectsPage setRoute={setRoute} />; break;
    case "projectDetail":     pageEl = <ProjectDetailPage id={route.id} setRoute={setRoute} />; break;
    case "sales":             pageEl = <SalesPage setRoute={setRoute} />; break;
    case "history":           pageEl = <HistoryPage setRoute={setRoute} />; break;
    case "profile":           pageEl = <ProfilePage setRoute={setRoute} />; break;
    default:                  pageEl = <DashboardPage setRoute={setRoute} />;
  }

  return (
    <div className="app">
      <Sidebar route={route} setRoute={setRoute} />
      <main className="main" data-screen-label={route.page}>
        {pageEl}
      </main>
      <TweaksPanel>
        <TweakSection label="Apparence" />
        <TweakColor label="Accent"
          value={t.accent}
          options={Object.keys(ACCENT_PRESETS)}
          onChange={(v) => setTweak('accent', v)} />
        <TweakRadio label="Densité"
          value={t.density}
          options={['compact', 'regular', 'comfy']}
          onChange={(v) => setTweak('density', v)} />
        <TweakSection label="Navigation" />
        <TweakSelect label="Aller à"
          value={route.page}
          options={[
            { value: "dashboard",         label: "Dashboard" },
            { value: "propositions",      label: "Propositions" },
            { value: "propositionDetail", label: "→ Détail proposition" },
            { value: "projects",          label: "Projets" },
            { value: "projectDetail",     label: "→ Détail projet" },
            { value: "sales",             label: "Mises en vente" },
            { value: "history",           label: "Historique" },
            { value: "profile",           label: "Mon profil" },
          ]}
          onChange={(v) => setRoute({ page: v })} />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("app")).render(<App />);
