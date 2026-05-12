// Boot du serveur. Sert à la fois :
//   - les pages statiques (HTML, CSS, JSX, JS) sur /
//   - l'API JSON sur /api
//
// Donc même origine → pas de CORS à configurer.
// Lancement : `npm run dev` (avec watch via tsx).

import express from "express";
import session from "express-session";
import cookieParser from "cookie-parser";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";
import path    from "node:path";
import { fileURLToPath } from "node:url";
import { api } from "./routes.js";
import { auth, requireAuth } from "./auth.js";

// Sérialisation BigInt → number pour JSON.stringify natif. Sans ça,
// Express plante dès qu'un id (BIGSERIAL → BigInt côté Prisma) est renvoyé.
(BigInt.prototype as any).toJSON = function () { return Number(this); };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.resolve(__dirname, "..");
const PORT      = Number(process.env.PORT ?? 3000);

const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET) {
  console.error("✗ SESSION_SECRET manquant dans .env — copier .env.example");
  process.exit(1);
}

const IS_PROD = process.env.NODE_ENV === "production";

const app = express();

// En prod, on est derrière nginx (HTTPS terminé là). On lui fait
// confiance pour le X-Forwarded-Proto sinon `cookie.secure: true`
// rejette nos cookies en pensant que la requête arrive en HTTP.
if (IS_PROD) app.set("trust proxy", 1);

// Store de session :
//   - dev    → MemoryStore (par défaut, RAM, perdu au restart)
//   - prod   → Postgres (table session auto-créée, survit aux restarts)
let sessionStore: session.Store | undefined;
if (IS_PROD) {
  const PgStore = connectPgSimple(session);
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  sessionStore = new PgStore({
    pool,
    tableName: "user_sessions",
    createTableIfMissing: true,
  });
}

app.use(express.json());
app.use(cookieParser());
app.use(session({
  store:  sessionStore,           // undefined = MemoryStore en dev
  name:   "garage.sid",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,                  // prolonge la session à chaque requête
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure:   IS_PROD,            // HTTPS-only en prod
    maxAge:   7 * 24 * 3600 * 1000, // 7 jours
  },
}));

// Routes d'auth non protégées (login / logout).
app.use("/api", auth);

// Toutes les autres routes /api/* nécessitent une session valide.
app.use("/api", requireAuth, api);

const sendPage = (file: string): express.RequestHandler =>
  (_req, res) => res.sendFile(path.join(ROOT, file));

// La page de login est servie sans auth.
app.get(["/login", "/login.html"], sendPage("login.html"));

// Les autres pages sont publiques côté HTTP — c'est l'API qui gate l'accès
// aux données. Si la session est invalide, api.js redirige vers /login
// quand un fetch /api renvoie 401.
app.get(["/", "/index", "/index.html", "/dashboard", "/dashboard.html"], sendPage("dashboard.html"));
app.get(["/propositions", "/propositions.html"], sendPage("propositions.html"));
app.get(["/propositions/:id", "/proposition", "/proposition.html"], sendPage("proposition.html"));
app.get(["/projects", "/projects.html"], sendPage("projects.html"));
app.get(["/projects/:id", "/project", "/project.html"], sendPage("project.html"));
app.get(["/sales", "/sales.html"], sendPage("sales.html"));
app.get(["/history", "/history.html"], sendPage("history.html"));
app.get(["/profile", "/profile.html"], sendPage("profile.html"));

// Statiques du projet (HTML, CSS, JSX, JS, dossier assets, dossier src).
app.use(express.static(ROOT, { extensions: ["html"] }));

// Filet de sécurité : toute autre route renvoie l'index (404 normalement
// pas atteignable avec le routing par fichier HTML, mais ça aide en dev).
app.use((req, res) => {
  if (req.path.startsWith("/api")) {
    res.status(404).json({ error: "not found" });
  } else {
    res.status(404).sendFile(path.join(ROOT, "index.html"));
  }
});

// Gestion d'erreurs : on log + on renvoie 500.
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error("[api] error:", err);
  res.status(500).json({ error: err.message ?? "internal error" });
});

app.listen(PORT, () => {
  console.log(`▶ Garage Co. serveur prêt — http://localhost:${PORT}`);
});
