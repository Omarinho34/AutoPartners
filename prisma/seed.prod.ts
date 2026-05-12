// Seed de PRODUCTION — crée uniquement les 3 comptes associés.
// Aucune donnée de démo (propositions, projets, dépenses, activités).
//
// Lancement :
//   npx tsx prisma/seed.prod.ts
//   # ou : npm run db:seed:prod
//
// Mots de passe :
//   - Lus depuis OMAR_PASSWORD / ILYECE_PASSWORD / YOUSSEF_PASSWORD si fournis
//   - Sinon générés aléatoirement (16 caractères base64url) et affichés UNE
//     SEULE FOIS dans la sortie stdout — à noter immédiatement.
//
// Idempotent : si un user existe déjà, il est laissé tel quel (pas
// d'écrasement du mot de passe).

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const prisma = new PrismaClient();

interface UserSpec {
  id:     string;
  name:   string;
  email:  string;
  envVar: string;
}

const USERS: UserSpec[] = [
  { id: "omar",    name: "Omar",    email: "omar@garage.co",    envVar: "OMAR_PASSWORD"    },
  { id: "ilyece",  name: "Ilyece",  email: "ilyece@garage.co",  envVar: "ILYECE_PASSWORD"  },
  { id: "youssef", name: "Youssef", email: "youssef@garage.co", envVar: "YOUSSEF_PASSWORD" },
];

// Mot de passe aléatoire fort : 16 caractères base64url (alpha + chiffres
// + - _ ; lisible et URL-safe).
function randomPassword(): string {
  return crypto.randomBytes(12).toString("base64url");
}

async function main() {
  console.log("▶ Seed PRODUCTION — 3 utilisateurs (aucune donnée de démo)");
  console.log();

  const created: Array<{ id: string; email: string; password: string; fromEnv: boolean }> = [];
  const skipped: string[] = [];

  for (const u of USERS) {
    const existing = await prisma.user.findUnique({ where: { id: u.id } });
    if (existing) {
      skipped.push(u.id);
      continue;
    }

    const fromEnv = !!process.env[u.envVar];
    const password = fromEnv ? process.env[u.envVar]! : randomPassword();
    const hash = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        id:       u.id,
        name:     u.name,
        email:    u.email,
        password: hash,
        role:     "Associé",
      },
    });

    created.push({ id: u.id, email: u.email, password, fromEnv });
  }

  if (created.length > 0) {
    console.log("✓ Utilisateurs créés :");
    console.log();
    for (const c of created) {
      console.log(`  ${c.id.padEnd(8)}  email: ${c.email}`);
      console.log(`           ${c.fromEnv
        ? "mot de passe : (depuis variable d'environnement)"
        : `mot de passe : ${c.password}    ← À NOTER MAINTENANT`}`);
      console.log();
    }
  }

  if (skipped.length > 0) {
    console.log(`• Utilisateurs déjà présents (non modifiés) : ${skipped.join(", ")}`);
  }

  console.log();
  console.log("Terminé.");
}

main()
  .catch((e) => {
    console.error("✗ Seed échoué :", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
