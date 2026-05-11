// Page de connexion — pas de Sidebar / Topbar, juste un formulaire centré.
// Cette page se monte directement dans #app via login.html (qui n'utilise
// PAS bootstrap.jsx) — elle est autonome.

function LoginPage() {
  const [email,    setEmail]    = React.useState("");
  const [password, setPassword] = React.useState("");
  const [busy,     setBusy]     = React.useState(false);
  const [error,    setError]    = React.useState(null);

  // Quand on arrive ici redirigé par un 401, l'URL contient ?next=/projects
  // pour qu'on revienne où l'utilisateur allait après login.
  const nextUrl = (() => {
    const m = window.location.search.match(/[?&]next=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : "/dashboard";
  })();

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const r = await fetch("/api/login", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, password }),
      });
      if (!r.ok) {
        const payload = await r.json().catch(() => ({}));
        throw new Error(payload.error || `Erreur ${r.status}`);
      }
      // Login OK → on file là où l'utilisateur voulait aller.
      window.location.href = nextUrl;
    } catch (err) {
      setError(err.message || "Connexion impossible");
      setBusy(false);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "grid", placeItems: "center",
      background: "var(--bg)", color: "var(--fg)",
      fontFamily: "var(--font-sans)",
      padding: 24,
    }}>
      <div style={{
        width: "100%", maxWidth: 380,
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--r-4)",
        padding: 32,
        boxShadow: "0 24px 60px rgba(0,0,0,.4)",
      }}>
        {/* Brand */}
        <div className="hstack" style={{ marginBottom: 24, gap: 10 }}>
          <div className="s-logo">G</div>
          <div>
            <div className="s-brand-name">Garage&nbsp;Co.</div>
            <div className="s-brand-sub">Connexion associés</div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="vstack" style={{ gap: 14 }}>
          <div className="field">
            <label className="field-lbl" htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="username"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="omar@garage.co"
              required
            />
          </div>
          <div className="field">
            <label className="field-lbl" htmlFor="password">Mot de passe</label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <div style={{
              padding: "10px 12px",
              borderRadius: 8,
              background: "color-mix(in oklab, var(--neg) 14%, transparent)",
              border: "1px solid color-mix(in oklab, var(--neg) 30%, transparent)",
              color: "var(--neg)",
              fontSize: 12,
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={busy}
            style={{ justifyContent: "center", marginTop: 4 }}
          >
            {busy ? "Connexion…" : "Se connecter"}
          </button>
        </form>

        <div className="muted mono" style={{
          fontSize: 11, marginTop: 18, textAlign: "center", lineHeight: 1.6,
        }}>
          Comptes de démo : <strong>omar@garage.co</strong> · <strong>ilyece@garage.co</strong> · <strong>youssef@garage.co</strong><br />
          Mot de passe : <strong>password123</strong>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("app")).render(<LoginPage />);
