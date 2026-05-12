// Seed de données de démo — rejoue les fixtures issues de assets/js/data.js
// Lancer avec : npx prisma db seed
//
// Idempotent : on `deleteMany` dans l'ordre inverse des FK puis on réinsère,
// donc on peut relancer autant qu'on veut sans dupliquer.

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Petits helpers pour rendre les dates relatives lisibles
const ago = (h: number) => new Date(Date.now() - h * 3600 * 1000);
const daysAgo = (d: number) => ago(d * 24);

// Tous les comptes de démo partagent ce mot de passe. À CHANGER en prod
// via /api/me/password (à implémenter) — pour le dev c'est suffisant.
const DEMO_PASSWORD = "password123";

async function main() {
  // ── 1. Nettoyage (ordre inverse des FK) ───────────────────────────────
  await prisma.activity.deleteMany();
  await prisma.projectExpense.deleteMany();
  await prisma.projectInvestment.deleteMany();
  await prisma.projectPhoto.deleteMany();
  await prisma.project.deleteMany();
  await prisma.propositionComment.deleteMany();
  await prisma.propositionPhoto.deleteMany();
  await prisma.propositionVote.deleteMany();
  await prisma.proposition.deleteMany();
  await prisma.user.deleteMany();

  // ── 2. Users ──────────────────────────────────────────────────────────
  // Mot de passe hashé une fois pour les 3 comptes — bcrypt étant lent,
  // on évite de le rappeler dans la boucle.
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  await prisma.user.createMany({
    data: [
      { id: "omar",    name: "Omar",    email: "omar@garage.co",    password: passwordHash, role: "Associé", joinedAt: new Date("2026-01-15") },
      { id: "ilyece",  name: "Ilyece",  email: "ilyece@garage.co",  password: passwordHash, role: "Associé", joinedAt: new Date("2026-01-15") },
      { id: "youssef", name: "Youssef", email: "youssef@garage.co", password: passwordHash, role: "Associé", joinedAt: new Date("2026-01-15") },
    ],
  });

  // ── 3. Propositions (annonces en cours de vote) ───────────────────────
  await prisma.proposition.createMany({
    data: [
      { id: "p-001", title: "Renault Mégane III 1.5 dCi 110", year: 2013, km: 168000, askPrice: 3200, location: "Lille (59)",     source: "Leboncoin", postedBy: "ilyece",  notes: "Embrayage récent, contrôle technique OK. Léger choc aile avant droite.",         status: "accepted", createdAt: ago(2), decidedAt: ago(1) },
      { id: "p-002", title: "Peugeot 308 SW 1.6 HDi 115",     year: 2014, km: 142000, askPrice: 4500, location: "Roubaix (59)",   source: "Leboncoin", postedBy: "omar",    notes: "Distribution à faire selon le vendeur. Annonce sérieuse, plusieurs photos.",     status: "vote",     createdAt: ago(5) },
      { id: "p-003", title: "Citroën C3 1.4 HDi",             year: 2011, km: 195000, askPrice: 1900, location: "Tourcoing (59)", source: "Leboncoin", postedBy: "youssef", notes: "Petit prix, première main. Probable courroie à refaire.",                         status: "vote",     createdAt: daysAgo(1) },
      { id: "p-004", title: "Ford Fiesta 1.4 TDCi Trend",     year: 2012, km: 158000, askPrice: 2600, location: "Lens (62)",      source: "Leboncoin", postedBy: "omar",    notes: "Vendeur particulier, factures à l'appui. Pneus neufs.",                           status: "accepted", createdAt: daysAgo(3) },
    ],
  });

  // ── 4. Votes ──────────────────────────────────────────────────────────
  await prisma.propositionVote.createMany({
    data: [
      // p-001
      { propositionId: "p-001", userId: "omar",    voteIn: true,  amount: 600,  votedAt: ago(1) },
      { propositionId: "p-001", userId: "ilyece",  voteIn: true,  amount: 800,  votedAt: ago(2) },
      { propositionId: "p-001", userId: "youssef", voteIn: null,  amount: 0,    votedAt: null },
      // p-002
      { propositionId: "p-002", userId: "omar",    voteIn: true,  amount: 1500, votedAt: ago(4) },
      { propositionId: "p-002", userId: "ilyece",  voteIn: null,  amount: 0,    votedAt: null },
      { propositionId: "p-002", userId: "youssef", voteIn: true,  amount: 1000, votedAt: ago(2) },
      // p-003
      { propositionId: "p-003", userId: "omar",    voteIn: false, amount: 0,    votedAt: ago(20) },
      { propositionId: "p-003", userId: "ilyece",  voteIn: true,  amount: 400,  votedAt: ago(18) },
      { propositionId: "p-003", userId: "youssef", voteIn: true,  amount: 600,  votedAt: daysAgo(1) },
      // p-004 (acceptée)
      { propositionId: "p-004", userId: "omar",    voteIn: true,  amount: 800,  votedAt: daysAgo(3) },
      { propositionId: "p-004", userId: "ilyece",  voteIn: true,  amount: 700,  votedAt: daysAgo(3) },
      { propositionId: "p-004", userId: "youssef", voteIn: true,  amount: 1100, votedAt: daysAgo(3) },
    ],
  });

  // ── 5. Discussion sur p-001 ───────────────────────────────────────────
  await prisma.propositionComment.createMany({
    data: [
      { propositionId: "p-001", userId: "ilyece",  body: "Embrayage refait, ça c'est bon. Par contre l'aile droite m'a l'air enfoncée, j'irais voir avant.", createdAt: ago(2) },
      { propositionId: "p-001", userId: "youssef", body: "Tu peux demander si c'est négociable à 2900 ? À ce prix-là je suis chaud.",                          createdAt: ago(1) },
      { propositionId: "p-001", userId: "omar",    body: "Ok je l'appelle ce soir. Si c'est OK pour 2900 on est large.",                                       createdAt: ago(0.6) },
    ],
  });

  // ── 6. Projets en cours ───────────────────────────────────────────────
  await prisma.project.createMany({
    data: [
      { id: "v-001", title: "Renault Clio IV 1.5 dCi 90", year: 2014, km: 134500, state: "repair",  askPrice: 4200, boughtPrice: 3600, targetSell: 5800, boughtAt: new Date("2026-04-12") },
      { id: "v-002", title: "Peugeot 208 1.4 HDi Active",  year: 2013, km: 121000, state: "listed",  askPrice: 3900, boughtPrice: 3300, targetSell: 5200, boughtAt: new Date("2026-03-28"), listedAt: new Date("2026-04-22"), listingViews: 412, listingMessages: 14, listingFavs: 23 },
      { id: "v-003", title: "Ford Fiesta 1.4 TDCi",        year: 2012, km: 158000, state: "ready",   askPrice: 2600, boughtPrice: 2200, targetSell: 3800, boughtAt: new Date("2026-04-30"), propositionId: "p-004" },
      // Projet créé depuis une proposition validée, achat pas encore confirmé.
      // boughtPrice/boughtAt restent null jusqu'à la confirmation.
      { id: "v-004", title: "Renault Mégane III 1.5 dCi",  year: 2013, km: 168000, state: "pending", askPrice: 3200, propositionId: "p-001" },
    ],
  });

  // ── 7. Investissements par projet ─────────────────────────────────────
  await prisma.projectInvestment.createMany({
    data: [
      { projectId: "v-001", userId: "omar",    amount: 1200 },
      { projectId: "v-001", userId: "ilyece",  amount: 1400 },
      { projectId: "v-001", userId: "youssef", amount: 1000 },
      { projectId: "v-002", userId: "omar",    amount: 1100 },
      { projectId: "v-002", userId: "ilyece",  amount: 1100 },
      { projectId: "v-002", userId: "youssef", amount: 1100 },
      { projectId: "v-003", userId: "omar",    amount:  800 },
      { projectId: "v-003", userId: "ilyece",  amount:  700 },
      { projectId: "v-003", userId: "youssef", amount: 1100 },
      // v-004 pending : reprend les budgets des votes "in" de p-001
      { projectId: "v-004", userId: "omar",    amount:  600 },
      { projectId: "v-004", userId: "ilyece",  amount:  800 },
    ],
  });

  // ── 8. Dépenses par projet ────────────────────────────────────────────
  await prisma.projectExpense.createMany({
    data: [
      // v-001 Clio : 2 faites, 2 à faire
      { projectId: "v-001", label: "Plaquettes + disques AV",        cost: 145, done: true,  doneAt: new Date("2026-04-14"), byUserId: "ilyece",  position: 1 },
      { projectId: "v-001", label: "Vidange + filtres",               cost:  78, done: true,  doneAt: new Date("2026-04-15"), byUserId: "omar",    position: 2 },
      { projectId: "v-001", label: "Distribution complète",           cost: 420, done: false, position: 3 },
      { projectId: "v-001", label: "Esthétique (polish + intérieur)", cost:  90, done: false, position: 4 },
      // v-002 Peugeot 208 : tout fait
      { projectId: "v-002", label: "Embrayage + butée",     cost: 380, done: true, doneAt: new Date("2026-04-03"), byUserId: "youssef", position: 1 },
      { projectId: "v-002", label: "Vidange + filtres",     cost:  70, done: true, doneAt: new Date("2026-04-05"), byUserId: "omar",    position: 2 },
      { projectId: "v-002", label: "Pneus AV (x2)",         cost: 160, done: true, doneAt: new Date("2026-04-08"), byUserId: "ilyece",  position: 3 },
      { projectId: "v-002", label: "CT + contre-visite",    cost:  95, done: true, doneAt: new Date("2026-04-12"), byUserId: "omar",    position: 4 },
      // v-003 Fiesta : tout fait
      { projectId: "v-003", label: "Vidange + filtres",     cost:  75, done: true, doneAt: new Date("2026-05-02"), byUserId: "omar",    position: 1 },
      { projectId: "v-003", label: "Pneus AR (x2)",         cost: 145, done: true, doneAt: new Date("2026-05-04"), byUserId: "ilyece",  position: 2 },
      { projectId: "v-003", label: "Petite carrosserie AVD", cost: 220, done: true, doneAt: new Date("2026-05-06"), byUserId: "youssef", position: 3 },
    ],
  });

  // ── 9. Historique : projets vendus (state='sold') ─────────────────────
  await prisma.project.createMany({
    data: [
      { id: "v-h001", title: "Volkswagen Polo V 1.2 TSI", year: 2011, km: 0, state: "sold", askPrice: 0, boughtPrice: 3100, soldPrice: 5400, boughtAt: new Date("2026-01-12"), soldAt: new Date("2026-02-05") },
      { id: "v-h002", title: "Opel Corsa D 1.3 CDTi",     year: 2010, km: 0, state: "sold", askPrice: 0, boughtPrice: 1800, soldPrice: 3200, boughtAt: new Date("2026-02-18"), soldAt: new Date("2026-03-10") },
      { id: "v-h003", title: "Dacia Sandero 1.5 dCi",     year: 2013, km: 0, state: "sold", askPrice: 0, boughtPrice: 2900, soldPrice: 4700, boughtAt: new Date("2026-03-02"), soldAt: new Date("2026-03-25") },
      { id: "v-h004", title: "Citroën C4 1.6 HDi",        year: 2012, km: 0, state: "sold", askPrice: 0, boughtPrice: 3600, soldPrice: 5900, boughtAt: new Date("2026-03-15"), soldAt: new Date("2026-04-12") },
    ],
  });

  await prisma.projectInvestment.createMany({
    data: [
      { projectId: "v-h001", userId: "omar",    amount: 1100 },
      { projectId: "v-h001", userId: "ilyece",  amount: 1300 },
      { projectId: "v-h001", userId: "youssef", amount: 1100 },
      { projectId: "v-h002", userId: "omar",    amount:  700 },
      { projectId: "v-h002", userId: "ilyece",  amount:  600 },
      { projectId: "v-h002", userId: "youssef", amount:  500 },
      { projectId: "v-h003", userId: "omar",    amount:  900 },
      { projectId: "v-h003", userId: "ilyece",  amount: 1100 },
      { projectId: "v-h003", userId: "youssef", amount:  900 },
      { projectId: "v-h004", userId: "omar",    amount: 1300 },
      { projectId: "v-h004", userId: "ilyece",  amount: 1100 },
      { projectId: "v-h004", userId: "youssef", amount: 1200 },
    ],
  });

  // Sur l'historique, data.js n'avait qu'un total de frais : on le saisit
  // en une ligne unique pour que v_history.expenses retourne la bonne somme.
  await prisma.projectExpense.createMany({
    data: [
      { projectId: "v-h001", label: "Frais & réparations", cost: 380, done: true, doneAt: new Date("2026-01-25"), byUserId: "omar",    position: 1 },
      { projectId: "v-h002", label: "Frais & réparations", cost: 210, done: true, doneAt: new Date("2026-02-25"), byUserId: "ilyece",  position: 1 },
      { projectId: "v-h003", label: "Frais & réparations", cost: 320, done: true, doneAt: new Date("2026-03-12"), byUserId: "youssef", position: 1 },
      { projectId: "v-h004", label: "Frais & réparations", cost: 510, done: true, doneAt: new Date("2026-03-25"), byUserId: "omar",    position: 1 },
    ],
  });

  // ── 10. Flux d'activité ───────────────────────────────────────────────
  await prisma.activity.createMany({
    data: [
      { userId: "ilyece",  type: "proposition", itemLabel: "Renault Mégane III 1.5 dCi", propositionId: "p-001",  createdAt: ago(2) },
      { userId: "youssef", type: "vote",        itemLabel: "Peugeot 308 SW",             propositionId: "p-002",  createdAt: ago(3) },
      { userId: "omar",    type: "task",        itemLabel: "Vidange + filtres • Clio IV", projectId: "v-001",     createdAt: daysAgo(1) },
      { userId: "youssef", type: "expense",     itemLabel: "Distribution Clio IV",        projectId: "v-001",     createdAt: daysAgo(1) },
      { userId: "ilyece",  type: "listing",     itemLabel: "Peugeot 208 — 5200€",         projectId: "v-002",     createdAt: daysAgo(3) },
      { userId: "omar",    type: "sold",        itemLabel: "Citroën C4 — +1790€",         projectId: "v-h004",    createdAt: daysAgo(4) },
    ],
  });

  console.log("✅ Seed terminé.");
  console.log(`   - ${await prisma.user.count()} users (mot de passe : ${DEMO_PASSWORD})`);
  console.log(`   - ${await prisma.proposition.count()} propositions`);
  console.log(`   - ${await prisma.project.count()} projects`);
  console.log(`   - ${await prisma.activity.count()} activities`);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
