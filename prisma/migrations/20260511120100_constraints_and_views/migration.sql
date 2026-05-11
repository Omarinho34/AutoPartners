-- ┌──────────────────────────────────────────────────────────────────────┐
-- │ Tout ce que Prisma ne sait pas exprimer dans schema.prisma :         │
-- │  1. CHECK constraints (cohérence des états)                          │
-- │  2. Trigger générique pour updated_at                                │
-- │  3. Vues d'agrégat (totaux projet, historique, CA mensuel)           │
-- │                                                                      │
-- │ À ne pas régénérer : c'est du SQL "à la main", tenu en sync          │
-- │ manuellement quand le schéma change.                                 │
-- └──────────────────────────────────────────────────────────────────────┘

-- ───────────────────────────────────────────────────────────────────────
-- 1. CHECK constraints
-- ───────────────────────────────────────────────────────────────────────

ALTER TABLE "users"
    ADD CONSTRAINT users_role_not_empty CHECK (length(trim(role)) > 0);

ALTER TABLE "propositions"
    ADD CONSTRAINT propositions_year_range CHECK (year BETWEEN 1950 AND 2100),
    ADD CONSTRAINT propositions_km_pos     CHECK (km >= 0),
    ADD CONSTRAINT propositions_price_pos  CHECK (ask_price >= 0);

ALTER TABLE "proposition_votes"
    ADD CONSTRAINT proposition_votes_amount_pos CHECK (amount >= 0);

ALTER TABLE "projects"
    ADD CONSTRAINT projects_year_range          CHECK (year BETWEEN 1950 AND 2100),
    ADD CONSTRAINT projects_km_pos              CHECK (km >= 0),
    ADD CONSTRAINT projects_ask_price_pos       CHECK (ask_price >= 0),
    ADD CONSTRAINT projects_bought_price_pos    CHECK (bought_price >= 0),
    ADD CONSTRAINT projects_target_sell_pos     CHECK (target_sell IS NULL OR target_sell >= 0),
    ADD CONSTRAINT projects_sold_price_pos      CHECK (sold_price  IS NULL OR sold_price  >= 0),
    -- état "sold" ⇒ on connaît la date et le prix de vente
    ADD CONSTRAINT projects_sold_consistent
        CHECK (state <> 'sold' OR (sold_at IS NOT NULL AND sold_price IS NOT NULL)),
    -- état "listed" ⇒ on connaît la date de mise en ligne
    ADD CONSTRAINT projects_listed_consistent
        CHECK (state <> 'listed' OR listed_at IS NOT NULL);

ALTER TABLE "project_investments"
    ADD CONSTRAINT project_investments_amount_pos CHECK (amount >= 0);

ALTER TABLE "project_expenses"
    ADD CONSTRAINT project_expenses_cost_pos CHECK (cost >= 0),
    -- dépense faite ⇒ on sait quand et par qui
    ADD CONSTRAINT project_expenses_done_consistent
        CHECK (done = false OR (done_at IS NOT NULL AND by_user_id IS NOT NULL));

-- ───────────────────────────────────────────────────────────────────────
-- 2. Trigger updated_at (Prisma met @updatedAt côté client, on double
--    en DB pour couvrir les writes SQL directs)
-- ───────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_set_updated_at
    BEFORE UPDATE ON "users"
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER propositions_set_updated_at
    BEFORE UPDATE ON "propositions"
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER proposition_votes_set_updated_at
    BEFORE UPDATE ON "proposition_votes"
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER projects_set_updated_at
    BEFORE UPDATE ON "projects"
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER project_investments_set_updated_at
    BEFORE UPDATE ON "project_investments"
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER project_expenses_set_updated_at
    BEFORE UPDATE ON "project_expenses"
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ───────────────────────────────────────────────────────────────────────
-- 3. Vues d'agrégat
-- ───────────────────────────────────────────────────────────────────────

-- Totaux par projet (équivalent SQL de window.projectTotals côté front).
CREATE OR REPLACE VIEW v_project_totals AS
SELECT
    p.id AS project_id,
    COALESCE((SELECT SUM(amount)::int FROM project_investments
              WHERE project_id = p.id), 0)                          AS invest,
    COALESCE((SELECT SUM(cost)::int FROM project_expenses
              WHERE project_id = p.id AND done = true), 0)          AS spent,
    COALESCE((SELECT SUM(cost)::int FROM project_expenses
              WHERE project_id = p.id AND done = false), 0)         AS planned,
    -- solde = capital équipe - prix d'achat - dépenses réalisées
    (COALESCE((SELECT SUM(amount) FROM project_investments
               WHERE project_id = p.id), 0)
        - p.bought_price
        - COALESCE((SELECT SUM(cost) FROM project_expenses
                    WHERE project_id = p.id AND done = true), 0))::int AS remaining,
    -- marge projetée = cible revente - achat - réalisé - prévu
    (COALESCE(p.target_sell, 0)
        - p.bought_price
        - COALESCE((SELECT SUM(cost) FROM project_expenses
                    WHERE project_id = p.id AND done = true), 0)
        - COALESCE((SELECT SUM(cost) FROM project_expenses
                    WHERE project_id = p.id AND done = false), 0))::int AS proj_margin
FROM projects p;

-- Historique : un projet vendu = une affaire soldée. Pas de table séparée.
CREATE OR REPLACE VIEW v_history AS
SELECT
    p.id,
    p.title,
    p.year,
    p.km,
    p.bought_price,
    p.sold_price,
    p.bought_at,
    p.sold_at,
    (p.sold_at - p.bought_at)                                       AS days_held,
    COALESCE((SELECT SUM(cost)::int FROM project_expenses
              WHERE project_id = p.id AND done = true), 0)          AS expenses,
    (p.sold_price
        - p.bought_price
        - COALESCE((SELECT SUM(cost) FROM project_expenses
                    WHERE project_id = p.id AND done = true), 0))::int AS margin
FROM projects p
WHERE p.state = 'sold'
  AND p.sold_at IS NOT NULL
  AND p.sold_price IS NOT NULL;

-- CA mensuel sur les 12 derniers mois (graph du dashboard).
CREATE OR REPLACE VIEW v_monthly AS
WITH months AS (
    SELECT date_trunc('month', generate_series(
        date_trunc('month', CURRENT_DATE) - interval '11 months',
        date_trunc('month', CURRENT_DATE),
        interval '1 month'
    ))::date AS month_start
),
revenue AS (
    SELECT date_trunc('month', sold_at)::date AS month_start,
           SUM(sold_price)::int                AS revenue,
           COUNT(*)::int                       AS deals
    FROM projects
    WHERE state = 'sold' AND sold_at IS NOT NULL
    GROUP BY 1
),
expenses AS (
    SELECT date_trunc('month', done_at)::date AS month_start,
           SUM(cost)::int                      AS expenses
    FROM project_expenses
    WHERE done = true AND done_at IS NOT NULL
    GROUP BY 1
)
SELECT
    m.month_start,
    to_char(m.month_start, 'TMMon')           AS month_label,
    COALESCE(r.revenue, 0)                    AS revenue,
    COALESCE(e.expenses, 0)                   AS expenses,
    COALESCE(r.deals, 0)                      AS deals
FROM months m
LEFT JOIN revenue  r ON r.month_start = m.month_start
LEFT JOIN expenses e ON e.month_start = m.month_start
ORDER BY m.month_start;

-- Part de chaque associé sur les affaires soldées.
CREATE OR REPLACE VIEW v_user_history_shares AS
SELECT
    u.id        AS user_id,
    u.name      AS user_name,
    h.id        AS project_id,
    pi.amount   AS invested,
    (pi.amount::numeric
        / NULLIF(SUM(pi.amount) OVER (PARTITION BY h.id), 0)) AS ratio,
    ROUND(h.margin
          * (pi.amount::numeric
             / NULLIF(SUM(pi.amount) OVER (PARTITION BY h.id), 0)))::int AS user_margin
FROM v_history h
JOIN project_investments pi ON pi.project_id = h.id
JOIN users u                ON u.id = pi.user_id;
