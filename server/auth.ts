// Auth — login / logout / middleware. Session stockée en mémoire via
// express-session (suffisant pour le dev ; en prod, brancher un store
// Redis / connect-pg-simple).
//
// Routes exposées (montées sur /api dans index.ts) :
//   POST /api/login    { email, password }
//   POST /api/logout
//   GET  /api/me                              (déjà dans routes.ts, mais
//                                              requireAuth-gated maintenant)
//
// Middleware exporté :
//   requireAuth — rejette en 401 si pas connecté, sinon expose req.userId

import { Router, type RequestHandler } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma.js";

// On ajoute userId au type de session pour TypeScript. Sans ça,
// req.session.userId est inférée en `any` (ou erreur en strict).
declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

// Wrapper async pour propager les erreurs aux middlewares Express 4.
const wrap = (fn: RequestHandler): RequestHandler =>
  (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const auth = Router();

// ─── POST /api/login ────────────────────────────────────────────────────

auth.post("/login", wrap(async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "email et password requis" });
  }

  // Recherche case-insensitive sur l'email — les associés saisissent
  // souvent "Omar@..." par habitude.
  const user = await prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: "insensitive" } },
  });

  // Toujours le même message pour ne pas leaker l'existence d'un email.
  const fail = () => res.status(401).json({ error: "Identifiants invalides" });
  if (!user) return fail();

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return fail();

  // Régénère la session pour mitiger les attaques de fixation : on
  // efface l'éventuel session id pré-login et on en crée un neuf.
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: "session regenerate failed" });
    req.session.userId = user.id;
    req.session.save((saveErr) => {
      if (saveErr) return res.status(500).json({ error: "session save failed" });
      res.json({
        id:    user.id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      });
    });
  });
}));

// ─── POST /api/logout ───────────────────────────────────────────────────

auth.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ error: "logout failed" });
    res.clearCookie("garage.sid");
    res.status(204).end();
  });
});

// ─── Middleware requireAuth ─────────────────────────────────────────────
// À placer DEVANT toute route qui doit être protégée.

export const requireAuth: RequestHandler = (req, res, next) => {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Authentification requise" });
  }
  next();
};
