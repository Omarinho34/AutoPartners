-- Ajoute la colonne password avec une valeur par défaut temporaire
ALTER TABLE "users" ADD COLUMN "password" TEXT NOT NULL DEFAULT '';

-- Met à jour les utilisateurs existants avec un hash de mot de passe par défaut (password123)
UPDATE "users" SET "password" = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' WHERE "password" = '';

-- Rétablit la valeur par défaut (optionnel mais propre)
ALTER TABLE "users" ALTER COLUMN "password" DROP DEFAULT;

-- Corrige la valeur par défaut de joined_at
ALTER TABLE "users" ALTER COLUMN "joined_at" SET DEFAULT CURRENT_TIMESTAMP;
