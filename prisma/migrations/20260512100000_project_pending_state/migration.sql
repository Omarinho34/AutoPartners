-- Ajoute la valeur "pending" à l'enum ProjectState.
-- Placée AVANT 'repair' pour respecter l'ordre du cycle de vie :
--   pending → repair → ready → listed → sold
--
-- Cette migration est isolée car PostgreSQL n'autorise pas l'usage d'une
-- nouvelle valeur d'enum (DEFAULT, CHECK, etc.) dans la même transaction
-- que son ajout. La migration suivante (nullable + CHECK) peut alors
-- s'appuyer dessus.

ALTER TYPE "ProjectState" ADD VALUE 'pending' BEFORE 'repair';
