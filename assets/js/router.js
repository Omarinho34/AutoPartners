// Multi-page router — translates the SPA setRoute({ page, id }) calls
// into clean server routes while keeping old .html URLs readable.
//
// Public URLs:
//   /dashboard /propositions /propositions/:id
//   /projects /projects/:id /sales /history /profile

(function () {
  const PAGE_TO_URL = {
    dashboard:    () => "/dashboard",
    propositions: () => "/propositions",
    projects:     () => "/projects",
    sales:        () => "/sales",
    history:      () => "/history",
    profile:      () => "/profile",
    propositionDetail: (id) => id ? `/propositions/${encodeURIComponent(id)}` : "/propositions",
    projectDetail:     (id) => id ? `/projects/${encodeURIComponent(id)}` : "/projects",
  };

  const URL_TO_PAGE = {
    "":                "dashboard",
    "index":           "dashboard",
    "index.html":      "dashboard",
    "dashboard":       "dashboard",
    "dashboard.html":  "dashboard",
    "propositions":    "propositions",
    "propositions.html":"propositions",
    "proposition":     "propositionDetail",
    "proposition.html":"propositionDetail",
    "projects":        "projects",
    "projects.html":   "projects",
    "project":         "projectDetail",
    "project.html":    "projectDetail",
    "sales":           "sales",
    "sales.html":      "sales",
    "history":         "history",
    "history.html":    "history",
    "profile":         "profile",
    "profile.html":    "profile",
  };

  function pathParts() {
    return window.location.pathname
      .replace(/^\/+|\/+$/g, "")
      .split("/")
      .filter(Boolean);
  }

  function currentPage() {
    const parts = pathParts();
    if (parts[0] === "projects" && parts[1]) return "projectDetail";
    if (parts[0] === "propositions" && parts[1]) return "propositionDetail";
    return URL_TO_PAGE[parts[0] || ""] || "dashboard";
  }

  function currentId() {
    const m = window.location.search.match(/[?&]id=([^&]+)/);
    if (m) return decodeURIComponent(m[1]);
    const parts = pathParts();
    if ((parts[0] === "projects" || parts[0] === "propositions") && parts[1]) {
      return decodeURIComponent(parts[1]);
    }
    return null;
  }

  // Mimics the old setRoute({ page, id }) API used by all pages.
  function navigate(route) {
    if (!route || !route.page) return;
    const toUrl = PAGE_TO_URL[route.page] || PAGE_TO_URL.dashboard;
    window.location.href = toUrl(route.id);
  }

  window.AppRouter = {
    navigate,
    currentPage,
    currentId,
  };

  // Drop-in replacement so the existing pages keep working with no edits.
  window.setRoute = navigate;
})();
