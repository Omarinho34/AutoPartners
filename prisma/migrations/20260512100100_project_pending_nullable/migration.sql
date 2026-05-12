-- Un projet "pending" (en attente d'achat) n'a pas encore de prix d'achat
-- ni de date d'achat — ces deux colonnes deviennent optionnelles.
-- Les CHECK sont ré-écrites pour exiger ces champs UNIQUEMENT pour les
-- autres états (repair / ready / listed / sold).

-- Colonnes nullables
ALTER TABLE "projects" ALTER COLUMN "bought_price" DROP NOT NULL;
ALTER TABLE "projects" ALTER COLUMN "bought_at"    DROP NOT NULL;

-- On reconstruit les CHECK liées à bought_price
ALTER TABLE "projects" DROP CONSTRAINT IF EXISTS projects_bought_price_pos;
ALTER TABLE "projects" DROP CONSTRAINT IF EXISTS projects_sold_consistent;
ALTER TABLE "projects" DROP CONSTRAINT IF EXISTS projects_listed_consistent;

-- bought_price >= 0 quand il est présent
ALTER TABLE "projects"
  ADD CONSTRAINT projects_bought_price_pos
  CHECK (bought_price IS NULL OR bought_price >= 0);

-- Tout état sauf "pending" exige bought_price ET bought_at
ALTER TABLE "projects"
  ADD CONSTRAINT projects_bought_required
  CHECK (
    state = 'pending'
    OR (bought_price IS NOT NULL AND bought_at IS NOT NULL)
  );

-- État "listed" exige listed_at
ALTER TABLE "projects"
  ADD CONSTRAINT projects_listed_consistent
  CHECK (state <> 'listed' OR listed_at IS NOT NULL);

-- État "sold" exige sold_at et sold_price
ALTER TABLE "projects"
  ADD CONSTRAINT projects_sold_consistent
  CHECK (state <> 'sold' OR (sold_at IS NOT NULL AND sold_price IS NOT NULL));
