// API REST consommée par les pages statiques. Tout est en lecture pour
// l'instant — les POST/PATCH (vote, ajout dépense…) viendront ensuite.
//
// Le format des réponses est conçu pour matcher exactement la forme que
// data.js exposait sur window.USERS, window.PROPOSITIONS, etc. Les pages
// JSX n'ont donc rien à changer : api.js réhydrate window.X avec ces
// réponses.

import { Router, type RequestHandler } from "express";
import { prisma } from "./prisma.js";

export const api = Router();

// Express 4 ne propage pas les promesses rejetées des handlers async.
// Ce wrapper attrape les rejets et les renvoie à la chaîne d'error
// middleware, donc on n'a pas à try/catcher chaque route.
const wrap = (fn: RequestHandler): RequestHandler =>
  (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// L'utilisateur connecté vient maintenant de la session. requireAuth est
// déjà appliqué côté index.ts donc userId est garanti non-null ici.
function me(req: any): string {
  return req.session.userId as string;
}

// ─── USERS ──────────────────────────────────────────────────────────────

api.get("/users", wrap(async (_req, res) => {
  const users = await prisma.user.findMany({ orderBy: { joinedAt: "asc" } });
  res.json(users.map((u) => ({ id: u.id, name: u.name, role: u.role, email: u.email })));
}));

api.get("/me", wrap(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: me(req) } });
  if (!user) return res.status(404).json({ error: "user not found" });
  res.json({ id: user.id, name: user.name, role: user.role, email: user.email });
}));

api.get("/nav", wrap(async (_req, res) => {
  const [propositions, projects, sales] = await Promise.all([
    prisma.proposition.count({ where: { status: "vote" } }),
    prisma.project.count({ where: { state: { not: "sold" } } }),
    prisma.project.count({ where: { state: "listed" } }),
  ]);
  res.json({ propositions, projects, sales });
}));

// ─── PROPOSITIONS ───────────────────────────────────────────────────────

// Reconstruit la forme { votes: { omar: { in, amount }, ... } } attendue
// par le front à partir de la table proposition_votes.
async function shapeProposition(p: any) {
  const votes: Record<string, { in: boolean | null; amount: number }> = {};
  for (const v of p.votes) votes[v.userId] = { in: v.voteIn, amount: v.amount };
  return {
    id:        p.id,
    title:     p.title,
    year:      p.year,
    km:        p.km,
    askPrice:  p.askPrice,
    location:  p.location,
    source:    p.source,
    postedBy:  p.postedBy,
    postedAt:  relativeTime(p.createdAt),
    notes:     p.notes,
    status:    p.status,
    comments:  p._count?.comments ?? 0,
    votes,
  };
}

api.get("/propositions", wrap(async (_req, res) => {
  const list = await prisma.proposition.findMany({
    include: { votes: true, _count: { select: { comments: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(await Promise.all(list.map(shapeProposition)));
}));

api.get("/propositions/:id", wrap(async (req, res) => {
  const p = await prisma.proposition.findUnique({
    where: { id: String(req.params.id) },
    include: { votes: true, _count: { select: { comments: true } } },
  });
  if (!p) return res.status(404).json({ error: "proposition not found" });
  res.json(await shapeProposition(p));
}));

api.get("/propositions/:id/comments", wrap(async (req, res) => {
  const rows = await prisma.propositionComment.findMany({
    where: { propositionId: String(req.params.id) },
    orderBy: { createdAt: "asc" },
  });
  res.json(rows.map((c) => ({
    id:      Number(c.id),
    who:     c.userId,
    body:    c.body,
    time:    relativeTime(c.createdAt),
  })));
}));

// ─── PROJECTS ───────────────────────────────────────────────────────────

// Met les enfants dans le format que data.js exposait. Notamment :
//   investments: { omar: 1200, ilyece: 1400, ... }   (et pas un array)
//   expenses:    [{ id, label, cost, by, date, done }]
function shapeProject(p: any) {
  const investments: Record<string, number> = {};
  for (const i of p.investments) investments[i.userId] = i.amount;

  const expenses = p.expenses
    .sort((a: any, b: any) => a.position - b.position)
    .map((e: any) => ({
      id:    `e${Number(e.id)}`,
      label: e.label,
      cost:  e.cost,
      by:    e.byUserId,
      date:  e.doneAt ? frenchDate(e.doneAt) : "—",
      done:  e.done,
    }));

  return {
    id:              p.id,
    title:           p.title,
    year:            p.year,
    km:              p.km,
    state:           p.state,
    boughtAt:        frenchDate(p.boughtAt),
    askPrice:        p.askPrice,
    boughtPrice:     p.boughtPrice,
    targetSell:      p.targetSell,
    listingDate:     p.listedAt ? frenchDate(p.listedAt) : null,
    listingViews:    p.listingViews,
    listingMessages: p.listingMessages,
    listingFavs:     p.listingFavs,
    investments,
    expenses,
  };
}

api.get("/projects", wrap(async (_req, res) => {
  const list = await prisma.project.findMany({
    where: { state: { not: "sold" } },
    include: { investments: true, expenses: true },
    orderBy: { boughtAt: "desc" },
  });
  res.json(list.map(shapeProject));
}));

api.get("/projects/:id", wrap(async (req, res) => {
  const p = await prisma.project.findUnique({
    where: { id: String(req.params.id) },
    include: { investments: true, expenses: true },
  });
  if (!p) return res.status(404).json({ error: "project not found" });
  res.json(shapeProject(p));
}));

// ─── HISTORY (projects state=sold) ──────────────────────────────────────

api.get("/history", wrap(async (_req, res) => {
  const list = await prisma.project.findMany({
    where: { state: "sold" },
    include: { investments: true, expenses: { where: { done: true } } },
    orderBy: { soldAt: "desc" },
  });

  res.json(list.map((p) => {
    const investments: Record<string, number> = {};
    for (const i of p.investments) investments[i.userId] = i.amount;
    const expensesTotal = p.expenses.reduce((a, e) => a + e.cost, 0);
    const days =
      p.soldAt && p.boughtAt
        ? Math.round((p.soldAt.getTime() - p.boughtAt.getTime()) / 86_400_000)
        : 0;
    return {
      id:          p.id,
      title:       p.title,
      year:        p.year,
      boughtPrice: p.boughtPrice,
      soldPrice:   p.soldPrice ?? 0,
      expenses:    expensesTotal,
      investments,
      boughtAt:    frenchDate(p.boughtAt),
      soldAt:      p.soldAt ? frenchDate(p.soldAt) : "—",
      daysHeld:    days,
    };
  }));
}));

// ─── ACTIVITY ────────────────────────────────────────────────────────────

api.get("/activities", wrap(async (_req, res) => {
  const rows = await prisma.activity.findMany({
    take: 20,
    orderBy: { createdAt: "desc" },
  });
  res.json(rows.map((a) => ({
    who:  a.userId,
    what: activityVerb(a.type),
    item: a.itemLabel,
    when: relativeTime(a.createdAt),
    type: a.type,
  })));
}));

// ─── STATS ───────────────────────────────────────────────────────────────

// Petit type pour la vue v_monthly (Prisma ne la connaît pas).
type MonthlyRow = {
  month_start: Date;
  month_label: string;
  revenue:     number;
  expenses:    number;
  deals:       number;
};

api.get("/stats/monthly", wrap(async (_req, res) => {
  // 6 derniers mois pour matcher window.MONTHLY (data.js)
  const rows = await prisma.$queryRaw<MonthlyRow[]>`
    SELECT * FROM v_monthly ORDER BY month_start DESC LIMIT 6
  `;
  // On renverse pour avoir l'ordre chronologique attendu par le graph.
  res.json(rows.reverse().map((r) => ({
    m:        r.month_label,
    revenue:  Number(r.revenue),
    expenses: Number(r.expenses),
    deals:    Number(r.deals),
  })));
}));

// ─── helpers ─────────────────────────────────────────────────────────────

function activityVerb(type: string): string {
  switch (type) {
    case "proposition": return "a proposé";
    case "vote":        return "a voté sur";
    case "task":        return "a marqué fait";
    case "expense":     return "a ajouté une dépense";
    case "listing":     return "a mis en vente";
    case "sold":        return "a clôturé l'affaire";
    case "comment":     return "a commenté";
    default:            return "";
  }
}

function frenchDate(d: Date): string {
  const months = ["jan", "fév", "mars", "avr", "mai", "juin",
                  "juil", "août", "sept", "oct", "nov", "déc"];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function relativeTime(d: Date): string {
  const diffMs = Date.now() - d.getTime();
  const min  = Math.round(diffMs / 60_000);
  const hour = Math.round(diffMs / 3_600_000);
  const day  = Math.round(diffMs / 86_400_000);
  if (min  < 1)  return "à l'instant";
  if (min  < 60) return `il y a ${min} min`;
  if (hour < 24) return `il y a ${hour}h`;
  if (day  < 2)  return "hier";
  if (day  < 7)  return `il y a ${day} jours`;
  return frenchDate(d);
}
