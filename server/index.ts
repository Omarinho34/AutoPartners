// Boot du serveur. Sert à la fois :
//   - les pages statiques (HTML, CSS, JSX, JS) sur /
//   - l'API JSON sur /api
//
// Donc même origine → pas de CORS à configurer.
// Lancement : `npm run dev` (avec watch via tsx).

import express from "express";
import path    from "node:path";
import { fileURLToPath } from "node:url";
import { api } from "./routes.js";

// Sérialisation BigInt → number pour JSON.stringify natif. Sans ça,
// Express plante dès qu'un id (BIGSERIAL → BigInt côté Prisma) est renvoyé.
(BigInt.prototype as any).toJSON = function () { return Number(this); };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.resolve(__dirname, "..");
const PORT      = Number(process.env.PORT ?? 3000);

const app = express();

app.use(express.json());

// API d'abord, pour que /api/... ne tombe pas dans le serveur de statiques.
app.use("/api", api);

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
