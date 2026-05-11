// Remplaçant dynamique de data.js. Au lieu d'avoir les données en dur,
// on les charge depuis /api avant le render React. Les composants des
// pages voient toujours window.USERS / window.PROJECTS / etc. : seule
// la source change, pas la forme.
//
// Usage : bootstrap.jsx appelle window.API.preload(pageName) et n'enregistre
// React qu'une fois la promesse résolue.

(function () {
  const cache = {};

  // Garde un seul redirect en cas de 401 même si plusieurs fetch sont
  // lancés en parallèle et reviennent tous non-autorisés.
  let redirectingToLogin = false;
  function redirectToLogin() {
    if (redirectingToLogin) return;
    redirectingToLogin = true;
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.replace(`/login?next=${next}`);
  }

  async function getJSON(url) {
    const r = await fetch(url, {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    });
    if (r.status === 401) {
      redirectToLogin();
      // On rejette pour stopper la chaîne — la redirect prend le relais.
      throw new Error("Authentification requise");
    }
    if (!r.ok) throw new Error(`API ${url} → ${r.status}`);
    return r.json();
  }

  async function logout() {
    try {
      await fetch("/api/logout", { method: "POST", credentials: "same-origin" });
    } finally {
      // Quel que soit le résultat, on retourne au login.
      window.location.replace("/login");
    }
  }

  // ─── Loaders : chacun remplit le bon window.X comme effet de bord ────

  const loaders = {
    async users() {
      window.USERS = await getJSON("/api/users");
      window.USER_BY_ID = (id) => window.USERS.find((u) => u.id === id);
    },
    async me() {
      const me = await getJSON("/api/me");
      window.ME = me.id;
      window.CURRENT_USER = me;
    },
    async nav() {
      window.NAV_COUNTS = await getJSON("/api/nav");
    },
    async propositions() {
      window.PROPOSITIONS = await getJSON("/api/propositions");
    },
    async proposition(id) {
      if (!id) return;
      // On enrichit / remplace l'élément correspondant dans le tableau,
      // pour que les pages qui font PROPOSITIONS.find(...) trouvent le bon.
      const p = await getJSON(`/api/propositions/${encodeURIComponent(id)}`);
      const arr = window.PROPOSITIONS ?? [];
      const idx = arr.findIndex((x) => x.id === id);
      if (idx >= 0) arr[idx] = p;
      else arr.push(p);
      window.PROPOSITIONS = arr;
    },
    async projects() {
      window.PROJECTS = await getJSON("/api/projects");
    },
    async project(id) {
      if (!id) return;
      const p = await getJSON(`/api/projects/${encodeURIComponent(id)}`);
      const arr = window.PROJECTS ?? [];
      const idx = arr.findIndex((x) => x.id === id);
      if (idx >= 0) arr[idx] = p;
      else arr.push(p);
      window.PROJECTS = arr;
    },
    async history() {
      window.HISTORY = await getJSON("/api/history");
    },
    async activities() {
      window.ACTIVITY = await getJSON("/api/activities");
    },
    async monthly() {
      window.MONTHLY = await getJSON("/api/stats/monthly");
    },
  };

  // ─── Données nécessaires par page ────────────────────────────────────
  // Liste tirée directement de ce que chaque page lit dans window.X.

  const PAGE_DEPS = {
    dashboard:         ["users", "me", "nav", "projects", "history", "monthly", "activities"],
    propositions:      ["users", "me", "nav", "propositions"],
    propositionDetail: ["users", "me", "nav", "propositions", "proposition"],
    projects:          ["users", "me", "nav", "projects"],
    projectDetail:     ["users", "me", "nav", "projects", "project"],
    sales:             ["users", "me", "nav", "projects"],
    history:           ["users", "me", "nav", "history"],
    profile:           ["users", "me", "nav", "history", "projects"],
  };

  // Charge en parallèle tout ce dont la page courante a besoin.
  // id est passé pour les loaders "proposition" / "project" qui ciblent
  // une entité spécifique.
  async function preload(page, id) {
    const deps = PAGE_DEPS[page] || PAGE_DEPS.dashboard;
    await Promise.all(deps.map((d) => {
      const fn = loaders[d];
      if (!fn) return null;
      // Réutilise la promesse si déjà en cours / résolue : seul "proposition"
      // / "project" prend un id donc ils ne sont pas cachés.
      const key = d === "proposition" || d === "project" ? `${d}:${id}` : d;
      if (!cache[key]) cache[key] = fn(id);
      return cache[key];
    }));
  }

  // ─── Helpers de formatage (anciennement dans data.js) ────────────────

  window.fmt = {
    eur:      (n) => (n < 0 ? "-" : "") + Math.abs(Math.round(n)).toLocaleString("fr-FR") + " €",
    eurShort: (n) => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : Math.round(n)) + " €",
    pct:      (n) => (n >= 0 ? "+" : "") + n.toFixed(1) + " %",
    km:       (n) => n.toLocaleString("fr-FR") + " km",
  };

  window.STATES = {
    repair: { label: "En réparation",  cls: "warn"  },
    ready:  { label: "Prête à vendre", cls: "info"  },
    listed: { label: "En vente",       cls: "pos"   },
    sold:   { label: "Vendue",         cls: "plain" },
  };

  // Réutilisés depuis les pages — calculs côté client basés sur les données
  // fetchées, identiques aux helpers de data.js.
  window.projectTotals = (p) => {
    const invest    = Object.values(p.investments).reduce((a, b) => a + b, 0);
    const spent     = p.expenses.filter((e) => e.done).reduce((a, e) => a + e.cost, 0);
    const planned   = p.expenses.filter((e) => !e.done).reduce((a, e) => a + e.cost, 0);
    const remaining = invest - p.boughtPrice - spent;
    const projMargin = (p.targetSell || 0) - p.boughtPrice - spent - planned;
    return { invest, spent, planned, remaining, projMargin };
  };

  window.historyTotals = (h) => {
    const totalInvest = Object.values(h.investments).reduce((a, b) => a + b, 0);
    const margin      = h.soldPrice - h.boughtPrice - h.expenses;
    const mPct        = (margin / (h.boughtPrice + h.expenses)) * 100;
    return { totalInvest, margin, mPct };
  };

  window.API = { preload, loaders, logout };
})();
