// Boot React — préchauffe l'API avant de rendre la page.
// Chaque page enregistre son composant dans window.PAGES[<routeKey>] puis
// ce bootstrap fait :
//   1. petit splash de loading dans #app
//   2. window.API.preload(page, id) → remplit window.USERS / PROJECTS / ...
//   3. ReactDOM.createRoot(...).render(<App />) (rendu sync, data déjà là)
//
// L'avantage : les composants des pages restent synchrones, ils
// continuent à lire window.X comme avant.

window.PAGES = window.PAGES || {};

function App() {
  const route = {
    page: window.AppRouter.currentPage(),
    id:   window.AppRouter.currentId(),
  };
  const setRoute = window.AppRouter.navigate;

  const PageComponent = window.PAGES[route.page] || window.PAGES.dashboard;

  return (
    <div className="app">
      <Sidebar route={route} setRoute={setRoute} />
      <main className="main" data-screen-label={route.page}>
        <PageComponent setRoute={setRoute} id={route.id} />
      </main>
    </div>
  );
}

function LoadingShell({ label }) {
  return (
    <div style={{
      position: "fixed", inset: 0,
      display: "grid", placeItems: "center",
      background: "var(--bg, #1a1d22)", color: "var(--fg-3, #888)",
      fontFamily: "var(--font-sans, system-ui)", fontSize: 13,
    }}>
      <div style={{ textAlign: "center" }}>
        <div style={{
          width: 36, height: 36, borderRadius: 999,
          border: "2px solid var(--border, #2c313a)",
          borderTopColor: "var(--accent, #7ad9a3)",
          margin: "0 auto 14px",
          animation: "twk-spin 0.7s linear infinite",
        }} />
        <div>{label}</div>
        <style>{`@keyframes twk-spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}

function ErrorShell({ error }) {
  return (
    <div style={{
      position: "fixed", inset: 0,
      display: "grid", placeItems: "center",
      background: "var(--bg, #1a1d22)", color: "var(--fg, #eee)",
      fontFamily: "var(--font-sans, system-ui)", fontSize: 13, padding: 24,
    }}>
      <div style={{ maxWidth: 520, textAlign: "center" }}>
        <div style={{ fontSize: 22, marginBottom: 8 }}>⚠️ Données indisponibles</div>
        <div style={{ color: "var(--fg-3)", marginBottom: 16 }}>
          Le serveur API n'a pas pu être joint, ou la base de données ne répond pas.
        </div>
        <pre style={{
          background: "var(--surface, #22262e)", padding: 12, borderRadius: 6,
          textAlign: "left", overflow: "auto", fontSize: 11.5,
        }}>{String(error?.message || error)}</pre>
        <div style={{ marginTop: 16, fontSize: 11.5, color: "var(--fg-4)" }}>
          Lancer le backend : <code>npm run dev</code>
        </div>
      </div>
    </div>
  );
}

async function start() {
  const root = ReactDOM.createRoot(document.getElementById("app"));

  // 1. Splash pendant le fetch
  root.render(<LoadingShell label="Chargement…" />);

  try {
    const page = window.AppRouter.currentPage();
    const id   = window.AppRouter.currentId();
    await window.API.preload(page, id);
  } catch (e) {
    console.error(e);
    root.render(<ErrorShell error={e} />);
    return;
  }

  // 2. Rendu réel
  root.render(<App />);
}

start();
