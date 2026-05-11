// Static multi-page router — translates the SPA setRoute({page, id}) calls
// into real navigations between separate HTML files.
//
// Each page lives in its own HTML file:
//   dashboard.html / propositions.html / proposition.html?id=...
//   projects.html / project.html?id=... / sales.html / history.html / profile.html

(function () {
  const PAGE_TO_URL = {
    dashboard:         "dashboard.html",
    propositions:      "propositions.html",
    propositionDetail: "proposition.html",
    projects:          "projects.html",
    projectDetail:     "project.html",
    sales:             "sales.html",
    history:           "history.html",
    profile:           "profile.html",
  };

  const URL_TO_PAGE = {
    "":                "dashboard",
    "index.html":      "dashboard",
    "dashboard.html":  "dashboard",
    "propositions.html":"propositions",
    "proposition.html":"propositionDetail",
    "projects.html":   "projects",
    "project.html":    "projectDetail",
    "sales.html":      "sales",
    "history.html":    "history",
    "profile.html":    "profile",
  };

  function currentFile() {
    const parts = window.location.pathname.split("/");
    return parts[parts.length - 1] || "index.html";
  }

  function currentPage() {
    return URL_TO_PAGE[currentFile()] || "dashboard";
  }

  function currentId() {
    const m = window.location.search.match(/[?&]id=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }

  // Mimics the old setRoute({ page, id }) API used by all pages.
  function navigate(route) {
    if (!route || !route.page) return;
    const file = PAGE_TO_URL[route.page] || "dashboard.html";
    const qs = route.id ? `?id=${encodeURIComponent(route.id)}` : "";
    window.location.href = `${file}${qs}`;
  }

  window.AppRouter = {
    navigate,
    currentPage,
    currentId,
  };

  // Drop-in replacement so the existing pages keep working with no edits.
  window.setRoute = navigate;
})();
