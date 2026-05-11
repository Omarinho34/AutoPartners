// Sample data — minimal but believable
window.USERS = [
  { id: "omar",    name: "Omar",    role: "Associé" },
  { id: "ilyece",  name: "Ilyece",  role: "Associé" },
  { id: "youssef", name: "Youssef", role: "Associé" },
];
window.ME = "omar";

// Propositions (annonces en cours de vote)
window.PROPOSITIONS = [
  {
    id: "p-001",
    title: "Renault Mégane III 1.5 dCi 110",
    year: 2013, km: 168000,
    askPrice: 3200,
    location: "Lille (59)",
    source: "Leboncoin",
    postedBy: "ilyece",
    postedAt: "il y a 2h",
    notes: "Embrayage récent, contrôle technique OK. Léger choc aile avant droite.",
    votes: { omar: { in: true, amount: 600 }, ilyece: { in: true, amount: 800 }, youssef: { in: null, amount: 0 } },
    status: "vote", // vote | accepted | rejected
    comments: 4,
  },
  {
    id: "p-002",
    title: "Peugeot 308 SW 1.6 HDi 115",
    year: 2014, km: 142000,
    askPrice: 4500,
    location: "Roubaix (59)",
    source: "Leboncoin",
    postedBy: "omar",
    postedAt: "il y a 5h",
    notes: "Distribution à faire selon le vendeur. Annonce sérieuse, plusieurs photos.",
    votes: { omar: { in: true, amount: 1500 }, ilyece: { in: null, amount: 0 }, youssef: { in: true, amount: 1000 } },
    status: "vote",
    comments: 7,
  },
  {
    id: "p-003",
    title: "Citroën C3 1.4 HDi",
    year: 2011, km: 195000,
    askPrice: 1900,
    location: "Tourcoing (59)",
    source: "Leboncoin",
    postedBy: "youssef",
    postedAt: "hier",
    notes: "Petit prix, première main. Probable courroie à refaire.",
    votes: { omar: { in: false, amount: 0 }, ilyece: { in: true, amount: 400 }, youssef: { in: true, amount: 600 } },
    status: "vote",
    comments: 2,
  },
  {
    id: "p-004",
    title: "Ford Fiesta 1.4 TDCi Trend",
    year: 2012, km: 158000,
    askPrice: 2600,
    location: "Lens (62)",
    source: "Leboncoin",
    postedBy: "omar",
    postedAt: "il y a 3 jours",
    notes: "Vendeur particulier, factures à l'appui. Pneus neufs.",
    votes: { omar: { in: true, amount: 800 }, ilyece: { in: true, amount: 700 }, youssef: { in: true, amount: 1100 } },
    status: "accepted",
    comments: 5,
  },
];

// Projets en cours (achetés, à réparer / à vendre)
window.PROJECTS = [
  {
    id: "v-001",
    title: "Renault Clio IV 1.5 dCi 90",
    year: 2014, km: 134500,
    state: "repair", // repair | ready | listed | sold
    boughtAt: "12 avril 2026",
    askPrice: 4200, boughtPrice: 3600,
    investments: { omar: 1200, ilyece: 1400, youssef: 1000 },
    expenses: [
      { id: "e1", label: "Plaquettes + disques AV", cost: 145, by: "ilyece", date: "14 avr", done: true },
      { id: "e2", label: "Vidange + filtres", cost: 78, by: "omar", date: "15 avr", done: true },
      { id: "e3", label: "Distribution complète", cost: 420, by: "youssef", date: "—", done: false },
      { id: "e4", label: "Esthétique (polish + intérieur)", cost: 90, by: "omar", date: "—", done: false },
    ],
    targetSell: 5800,
    listingDate: null,
  },
  {
    id: "v-002",
    title: "Peugeot 208 1.4 HDi Active",
    year: 2013, km: 121000,
    state: "listed",
    boughtAt: "28 mars 2026",
    askPrice: 3900, boughtPrice: 3300,
    investments: { omar: 1100, ilyece: 1100, youssef: 1100 },
    expenses: [
      { id: "e1", label: "Embrayage + butée",    cost: 380, by: "youssef", date: "3 avr", done: true },
      { id: "e2", label: "Vidange + filtres",    cost: 70,  by: "omar",    date: "5 avr", done: true },
      { id: "e3", label: "Pneus AV (x2)",        cost: 160, by: "ilyece",  date: "8 avr", done: true },
      { id: "e4", label: "CT + contre-visite",   cost: 95,  by: "omar",    date: "12 avr", done: true },
    ],
    targetSell: 5200,
    listingDate: "22 avril 2026",
    listingViews: 412,
    listingMessages: 14,
    listingFavs: 23,
  },
  {
    id: "v-003",
    title: "Ford Fiesta 1.4 TDCi",
    year: 2012, km: 158000,
    state: "ready",
    boughtAt: "30 avril 2026",
    askPrice: 2600, boughtPrice: 2200,
    investments: { omar: 800, ilyece: 700, youssef: 1100 },
    expenses: [
      { id: "e1", label: "Vidange + filtres", cost: 75,  by: "omar",   date: "2 mai", done: true },
      { id: "e2", label: "Pneus AR (x2)",     cost: 145, by: "ilyece", date: "4 mai", done: true },
      { id: "e3", label: "Petite carrosserie AVD", cost: 220, by: "youssef", date: "6 mai", done: true },
    ],
    targetSell: 3800,
    listingDate: null,
  },
];

// Historique (affaires vendues)
window.HISTORY = [
  {
    id: "h-001",
    title: "Volkswagen Polo V 1.2 TSI",
    year: 2011,
    boughtPrice: 3100, soldPrice: 5400,
    expenses: 380,
    investments: { omar: 1100, ilyece: 1300, youssef: 1100 },
    boughtAt: "12 jan 2026", soldAt: "5 fév 2026",
    daysHeld: 24,
  },
  {
    id: "h-002",
    title: "Opel Corsa D 1.3 CDTi",
    year: 2010,
    boughtPrice: 1800, soldPrice: 3200,
    expenses: 210,
    investments: { omar: 700, ilyece: 600, youssef: 500 },
    boughtAt: "18 fév 2026", soldAt: "10 mars 2026",
    daysHeld: 20,
  },
  {
    id: "h-003",
    title: "Dacia Sandero 1.5 dCi",
    year: 2013,
    boughtPrice: 2900, soldPrice: 4700,
    expenses: 320,
    investments: { omar: 900, ilyece: 1100, youssef: 900 },
    boughtAt: "2 mars 2026", soldAt: "25 mars 2026",
    daysHeld: 23,
  },
  {
    id: "h-004",
    title: "Citroën C4 1.6 HDi",
    year: 2012,
    boughtPrice: 3600, soldPrice: 5900,
    expenses: 510,
    investments: { omar: 1300, ilyece: 1100, youssef: 1200 },
    boughtAt: "15 mars 2026", soldAt: "12 avr 2026",
    daysHeld: 28,
  },
];

// Monthly turnover (last 6 months)
window.MONTHLY = [
  { m: "Déc",  revenue: 4200, expenses: 2500, deals: 1 },
  { m: "Jan",  revenue: 5400, expenses: 3480, deals: 1 },
  { m: "Fév",  revenue: 3200, expenses: 2010, deals: 1 },
  { m: "Mars", revenue: 9600, expenses: 6820, deals: 2 },
  { m: "Avr",  revenue: 5900, expenses: 4110, deals: 1 },
  { m: "Mai",  revenue: 0,    expenses: 1230, deals: 0 },
];

// Activity feed
window.ACTIVITY = [
  { who: "ilyece", what: "a proposé", item: "Renault Mégane III 1.5 dCi", when: "il y a 2h", type: "proposition" },
  { who: "youssef", what: "a voté sur",  item: "Peugeot 308 SW",         when: "il y a 3h", type: "vote" },
  { who: "omar",    what: "a marqué fait", item: "Vidange + filtres • Clio IV", when: "hier",    type: "task" },
  { who: "youssef", what: "a ajouté une dépense", item: "Distribution Clio IV", when: "hier",    type: "expense" },
  { who: "ilyece",  what: "a mis en vente",   item: "Peugeot 208 — 5200€",   when: "il y a 3j", type: "listing" },
  { who: "omar",    what: "a clôturé l'affaire", item: "Citroën C4 — +1790€", when: "il y a 4j", type: "sold" },
];

// Helpers
window.fmt = {
  eur: (n) => (n < 0 ? "-" : "") + Math.abs(Math.round(n)).toLocaleString("fr-FR") + " €",
  eurShort: (n) => (n >= 1000 ? (n/1000).toFixed(1).replace(/\.0$/,"") + "k" : Math.round(n)) + " €",
  pct: (n) => (n >= 0 ? "+" : "") + n.toFixed(1) + " %",
  km: (n) => n.toLocaleString("fr-FR") + " km",
};

window.STATES = {
  repair: { label: "En réparation", cls: "warn" },
  ready:  { label: "Prête à vendre", cls: "info" },
  listed: { label: "En vente",       cls: "pos"  },
  sold:   { label: "Vendue",         cls: "plain" },
};

window.USER_BY_ID = (id) => window.USERS.find(u => u.id === id);

// Compute totals for a project
window.projectTotals = (p) => {
  const invest = Object.values(p.investments).reduce((a,b) => a+b, 0);
  const spent  = p.expenses.filter(e => e.done).reduce((a,e) => a + e.cost, 0);
  const planned = p.expenses.filter(e => !e.done).reduce((a,e) => a + e.cost, 0);
  const remaining = invest - p.boughtPrice - spent;
  const projMargin = p.targetSell - p.boughtPrice - spent - planned;
  return { invest, spent, planned, remaining, projMargin };
};

window.historyTotals = (h) => {
  const totalInvest = Object.values(h.investments).reduce((a,b) => a+b, 0);
  const margin = h.soldPrice - h.boughtPrice - h.expenses;
  const mPct = (margin / (h.boughtPrice + h.expenses)) * 100;
  return { totalInvest, margin, mPct };
};
