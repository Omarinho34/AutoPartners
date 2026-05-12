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
  // "projects" inclut désormais l'état pending (en attente d'achat) en
  // plus de repair/ready/listed.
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
    propositionId:   p.propositionId,
    title:           p.title,
    year:            p.year,
    km:              p.km,
    state:           p.state,
    boughtAt:        p.boughtAt ? frenchDate(p.boughtAt) : null,
    askPrice:        p.askPrice,
    boughtPrice:     p.boughtPrice,                                  // null si pending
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
      boughtPrice: p.boughtPrice ?? 0,
      soldPrice:   p.soldPrice ?? 0,
      expenses:    expensesTotal,
      investments,
      boughtAt:    p.boughtAt ? frenchDate(p.boughtAt) : "—",
      soldAt:      p.soldAt   ? frenchDate(p.soldAt)   : "—",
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

// ═════════════════════════════════════════════════════════════════════════
// ROUTES D'ÉCRITURE
// ═════════════════════════════════════════════════════════════════════════

// Petits helpers de validation — on ne sort pas d'usine, juste les checks
// nécessaires pour ne pas exploser sur des inputs farfelus.
const asInt = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : fallback;
};
const asStr = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

// ─── PROPOSITIONS — écriture ────────────────────────────────────────────

// POST /api/propositions
// Crée une nouvelle annonce, postedBy = utilisateur connecté.
api.post("/propositions", wrap(async (req, res) => {
  const userId = me(req);
  const title    = asStr(req.body?.title);
  const year     = asInt(req.body?.year);
  const km       = asInt(req.body?.km);
  const askPrice = asInt(req.body?.askPrice);
  if (!title || !year || km < 0 || askPrice <= 0) {
    return res.status(400).json({ error: "title, year, km, askPrice requis" });
  }

  // ID lisible : prochain p-XXX en fonction des existants
  const last = await prisma.proposition.findMany({
    where: { id: { startsWith: "p-" } },
    orderBy: { id: "desc" },
    take: 1,
  });
  const nextNum = last[0] ? Number(last[0].id.slice(2)) + 1 : 1;
  const id = `p-${String(nextNum).padStart(3, "0")}`;

  const p = await prisma.proposition.create({
    data: {
      id,
      title,
      year,
      km,
      askPrice,
      location:   asStr(req.body?.location) || null,
      source:     asStr(req.body?.source) || "Leboncoin",
      listingUrl: asStr(req.body?.listingUrl) || null,
      notes:      asStr(req.body?.notes) || null,
      postedBy:   userId,
    },
  });
  await prisma.activity.create({
    data: { userId, type: "proposition", itemLabel: p.title, propositionId: p.id },
  });
  res.status(201).json({ id: p.id });
}));

// PATCH /api/propositions/:id  — accepter ou rejeter une annonce.
// Si status="accepted" : la proposition transitionne en projet "pending"
// (en attente d'achat). Les votes "in" avec montant > 0 sont copiés dans
// project_investments comme budget initial.
api.patch("/propositions/:id", wrap(async (req, res) => {
  const userId = me(req);
  const id     = String(req.params.id);
  const status = asStr(req.body?.status);
  if (!["accepted", "rejected"].includes(status)) {
    return res.status(400).json({ error: "status doit être accepted ou rejected" });
  }

  // Une seule transaction pour éviter une proposition acceptée sans
  // projet associé en cas de crash.
  const result = await prisma.$transaction(async (tx) => {
    const proposition = await tx.proposition.update({
      where: { id },
      data:  { status: status as any, decidedAt: new Date() },
      include: { votes: true },
    });

    let projectId: string | null = null;

    if (status === "accepted") {
      // Génère le prochain v-XXX (en sautant les v-hXXX historiques).
      const last = await tx.project.findMany({
        where: { id: { startsWith: "v-" }, NOT: { id: { startsWith: "v-h" } } },
        orderBy: { id: "desc" },
        take: 1,
      });
      const nextNum = last[0] ? Number(last[0].id.slice(2)) + 1 : 1;
      projectId = `v-${String(nextNum).padStart(3, "0")}`;

      await tx.project.create({
        data: {
          id:            projectId,
          propositionId: proposition.id,
          title:         proposition.title,
          year:          proposition.year,
          km:            proposition.km,
          state:         "pending",
          askPrice:      proposition.askPrice,
          // boughtPrice, boughtAt restent null jusqu'à la confirmation d'achat
        },
      });

      // Copie les votes "in" en investments. On garde uniquement les
      // montants > 0 (un "in" sans montant ne contribue pas au capital).
      const investments = proposition.votes
        .filter((v) => v.voteIn === true && v.amount > 0)
        .map((v) => ({ projectId: projectId!, userId: v.userId, amount: v.amount }));

      if (investments.length > 0) {
        await tx.projectInvestment.createMany({ data: investments });
      }

      await tx.activity.create({
        data: {
          userId,
          type:          "task",
          itemLabel:     `Projet créé : ${proposition.title}`,
          propositionId: id,
          projectId,
        },
      });
    } else {
      await tx.activity.create({
        data: {
          userId,
          type:          "vote",
          itemLabel:     `${proposition.title} — refusée`,
          propositionId: id,
        },
      });
    }

    return { projectId };
  });

  res.json(result);
}));

// POST /api/propositions/:id/vote
// Upsert sur le couple (proposition, user). voteIn null = en attente.
api.post("/propositions/:id/vote", wrap(async (req, res) => {
  const userId = me(req);
  const id     = String(req.params.id);
  const voteInRaw = req.body?.voteIn;
  const voteIn: boolean | null =
    voteInRaw === true || voteInRaw === false ? voteInRaw : null;
  const amount = voteIn === true ? Math.max(0, asInt(req.body?.amount)) : 0;

  await prisma.propositionVote.upsert({
    where:  { propositionId_userId: { propositionId: id, userId } },
    update: { voteIn, amount, votedAt: new Date() },
    create: { propositionId: id, userId, voteIn, amount, votedAt: new Date() },
  });

  // Pas d'entrée activity ici — trop bruyant si chacun ajuste son montant.
  res.status(204).end();
}));

// POST /api/propositions/:id/comments
api.post("/propositions/:id/comments", wrap(async (req, res) => {
  const userId = me(req);
  const id     = String(req.params.id);
  const body   = asStr(req.body?.body);
  if (!body) return res.status(400).json({ error: "body requis" });

  const c = await prisma.propositionComment.create({
    data: { propositionId: id, userId, body },
  });
  res.status(201).json({ id: Number(c.id) });
}));

// ─── PROJECTS — écriture ─────────────────────────────────────────────────

// POST /api/projects
// Création directe (sans proposition liée). Pour créer un projet à partir
// d'une proposition acceptée, on passe propositionId.
api.post("/projects", wrap(async (req, res) => {
  const userId = me(req);
  const title       = asStr(req.body?.title);
  const year        = asInt(req.body?.year);
  const km          = asInt(req.body?.km);
  const boughtPrice = asInt(req.body?.boughtPrice);
  const askPrice    = asInt(req.body?.askPrice, boughtPrice);
  const boughtAtRaw = asStr(req.body?.boughtAt);
  const boughtAt    = boughtAtRaw ? new Date(boughtAtRaw) : new Date();
  const targetSell  = req.body?.targetSell != null ? asInt(req.body.targetSell) : null;
  const propositionId = asStr(req.body?.propositionId) || null;
  if (!title || !year || boughtPrice <= 0) {
    return res.status(400).json({ error: "title, year, boughtPrice requis" });
  }

  // Génère le prochain v-XXX.
  const last = await prisma.project.findMany({
    where: { id: { startsWith: "v-" }, NOT: { id: { startsWith: "v-h" } } },
    orderBy: { id: "desc" },
    take: 1,
  });
  const nextNum = last[0] ? Number(last[0].id.slice(2)) + 1 : 1;
  const id = `v-${String(nextNum).padStart(3, "0")}`;

  const p = await prisma.project.create({
    data: {
      id,
      title,
      year,
      km,
      state: "repair",
      askPrice,
      boughtPrice,
      targetSell,
      boughtAt,
      propositionId,
    },
  });
  await prisma.activity.create({
    data: { userId, type: "task", itemLabel: `Acquisition : ${p.title}`, projectId: p.id },
  });
  res.status(201).json({ id: p.id });
}));

// POST /api/projects/:id/confirm-purchase
// Transition pending → repair : on enregistre le prix d'achat négocié et
// la date d'achat, et le projet entre dans le cycle réparation.
api.post("/projects/:id/confirm-purchase", wrap(async (req, res) => {
  const userId = me(req);
  const id     = String(req.params.id);
  const boughtPrice = asInt(req.body?.boughtPrice);
  if (boughtPrice <= 0) {
    return res.status(400).json({ error: "boughtPrice > 0 requis" });
  }
  const boughtAtRaw = asStr(req.body?.boughtAt);
  const boughtAt    = boughtAtRaw ? new Date(boughtAtRaw) : new Date();

  const before = await prisma.project.findUnique({ where: { id } });
  if (!before) return res.status(404).json({ error: "project not found" });
  if (before.state !== "pending") {
    return res.status(409).json({ error: "achat seulement confirmable en pending" });
  }

  const p = await prisma.project.update({
    where: { id },
    data: { state: "repair", boughtPrice, boughtAt },
  });
  await prisma.activity.create({
    data: {
      userId,
      type:      "task",
      itemLabel: `Achat confirmé : ${p.title} — ${boughtPrice} €`,
      projectId: id,
    },
  });
  res.status(204).end();
}));

// DELETE /api/projects/:id
// Annule un projet — autorisé UNIQUEMENT en pending (filet de sécurité :
// on ne veut pas qu'un clic accidentel efface un projet avec des dépenses
// et une histoire). Les FK cascade font le ménage : investments, photos,
// activities (avec project_id deviennent NULL).
api.delete("/projects/:id", wrap(async (req, res) => {
  const userId = me(req);
  const id     = String(req.params.id);

  const before = await prisma.project.findUnique({ where: { id } });
  if (!before) return res.status(404).json({ error: "project not found" });
  if (before.state !== "pending") {
    return res.status(409).json({ error: "seuls les projets en pending peuvent être annulés" });
  }

  await prisma.$transaction(async (tx) => {
    await tx.project.delete({ where: { id } });
    await tx.activity.create({
      data: { userId, type: "task", itemLabel: `Achat annulé : ${before.title}` },
    });
  });

  res.status(204).end();
}));

// PATCH /api/projects/:id
// Modifications libres : state, targetSell, listedAt, soldAt, soldPrice…
// Les CHECK en DB gardent la cohérence (state=sold ⇒ soldAt+soldPrice).
api.patch("/projects/:id", wrap(async (req, res) => {
  const userId = me(req);
  const id     = String(req.params.id);
  const data: any = {};

  if (req.body?.state !== undefined) {
    const s = asStr(req.body.state);
    if (!["repair", "ready", "listed", "sold"].includes(s)) {
      return res.status(400).json({ error: "state invalide" });
    }
    data.state = s;
    // Auto-renseigne les dates au moment du changement d'état.
    if (s === "listed") data.listedAt = data.listedAt ?? new Date();
    if (s === "sold")   data.soldAt   = data.soldAt   ?? new Date();
  }
  if (req.body?.targetSell !== undefined) data.targetSell = asInt(req.body.targetSell);
  if (req.body?.soldPrice  !== undefined) data.soldPrice  = asInt(req.body.soldPrice);
  if (req.body?.listedAt   !== undefined) data.listedAt   = new Date(asStr(req.body.listedAt));
  if (req.body?.soldAt     !== undefined) data.soldAt     = new Date(asStr(req.body.soldAt));

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ error: "rien à mettre à jour" });
  }

  const before = await prisma.project.findUnique({ where: { id } });
  if (!before) return res.status(404).json({ error: "project not found" });

  const p = await prisma.project.update({ where: { id }, data });

  // Activité spécifique pour les changements d'état importants.
  if (data.state && data.state !== before.state) {
    const kind: any = data.state === "listed" ? "listing"
                    : data.state === "sold"   ? "sold"
                    : "task";
    const label = data.state === "sold"
      ? `${p.title} — ${p.soldPrice ?? 0} €`
      : `${p.title}`;
    await prisma.activity.create({
      data: { userId, type: kind, itemLabel: label, projectId: id },
    });
  }
  res.status(204).end();
}));

// POST /api/projects/:id/expenses
api.post("/projects/:id/expenses", wrap(async (req, res) => {
  const userId    = me(req);
  const projectId = String(req.params.id);
  const label     = asStr(req.body?.label);
  const cost      = asInt(req.body?.cost);
  const done      = req.body?.done === true;
  if (!label || cost < 0) {
    return res.status(400).json({ error: "label et cost requis" });
  }

  // Position = max actuel + 1
  const last = await prisma.projectExpense.findMany({
    where: { projectId }, orderBy: { position: "desc" }, take: 1,
  });
  const position = (last[0]?.position ?? 0) + 1;

  const e = await prisma.projectExpense.create({
    data: {
      projectId,
      label,
      cost,
      done,
      position,
      ...(done ? { doneAt: new Date(), byUserId: userId } : {}),
    },
  });
  await prisma.activity.create({
    data: { userId, type: "expense", itemLabel: label, projectId, expenseId: e.id },
  });
  res.status(201).json({ id: Number(e.id) });
}));

// PATCH /api/projects/:id/expenses/:expenseId
// Toggle done / modifier le libellé ou le coût.
api.patch("/projects/:id/expenses/:expenseId", wrap(async (req, res) => {
  const userId    = me(req);
  const expenseId = BigInt(String(req.params.expenseId));
  const data: any = {};

  if (req.body?.done !== undefined) {
    const done = req.body.done === true;
    data.done = done;
    if (done) {
      data.doneAt   = new Date();
      data.byUserId = userId;
    } else {
      data.doneAt   = null;
      data.byUserId = null;
    }
  }
  if (req.body?.label !== undefined) data.label = asStr(req.body.label);
  if (req.body?.cost  !== undefined) data.cost  = asInt(req.body.cost);

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ error: "rien à mettre à jour" });
  }

  const before = await prisma.projectExpense.findUnique({ where: { id: expenseId } });
  const e = await prisma.projectExpense.update({ where: { id: expenseId }, data });

  // Activité seulement quand on bascule done false → true (pas de bruit
  // sur les éditions de coût).
  if (data.done === true && before?.done === false) {
    await prisma.activity.create({
      data: {
        userId,
        type: "task",
        itemLabel: e.label,
        projectId: e.projectId,
        expenseId: e.id,
      },
    });
  }
  res.status(204).end();
}));

// DELETE /api/projects/:id/expenses/:expenseId
api.delete("/projects/:id/expenses/:expenseId", wrap(async (req, res) => {
  const expenseId = BigInt(String(req.params.expenseId));
  await prisma.projectExpense.delete({ where: { id: expenseId } });
  res.status(204).end();
}));

// ═════════════════════════════════════════════════════════════════════════
// helpers
// ═════════════════════════════════════════════════════════════════════════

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
