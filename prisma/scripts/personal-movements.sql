-- Turns every existing expense, income and exchange into a personal movement of whoever loaded it.
-- Run AFTER `npm run db:push` (which makes "householdId" nullable and adds shares and settlements).
-- Take a `pg_dump` first. The old values are also copied to "_legacy_movement_household" so
-- the change can be undone without the dump (see the end of this file).

BEGIN;

CREATE TABLE IF NOT EXISTS "_legacy_movement_household" (
  "table"       TEXT NOT NULL,
  "id"          TEXT NOT NULL,
  "householdId" TEXT NOT NULL,
  PRIMARY KEY ("table", "id")
);

INSERT INTO "_legacy_movement_household" ("table", "id", "householdId")
SELECT 'Expense', id, "householdId" FROM "Expense" WHERE "householdId" IS NOT NULL
UNION ALL
SELECT 'Income', id, "householdId" FROM "Income" WHERE "householdId" IS NOT NULL
UNION ALL
SELECT 'CurrencyExchange', id, "householdId" FROM "CurrencyExchange" WHERE "householdId" IS NOT NULL
ON CONFLICT DO NOTHING;

UPDATE "Expense" SET "householdId" = NULL;
UPDATE "Income" SET "householdId" = NULL;
UPDATE "CurrencyExchange" SET "householdId" = NULL;

COMMIT;

-- Check: all three must be 0.
SELECT
  (SELECT count(*) FROM "Expense" WHERE "householdId" IS NOT NULL) AS expenses,
  (SELECT count(*) FROM "Income" WHERE "householdId" IS NOT NULL) AS incomes,
  (SELECT count(*) FROM "CurrencyExchange" WHERE "householdId" IS NOT NULL) AS exchanges;

-- Undo (only if no shared movement was loaded since):
-- UPDATE "Expense" e SET "householdId" = l."householdId"
--   FROM "_legacy_movement_household" l WHERE l."table" = 'Expense' AND l.id = e.id;
-- UPDATE "Income" i SET "householdId" = l."householdId"
--   FROM "_legacy_movement_household" l WHERE l."table" = 'Income' AND l.id = i.id;
-- UPDATE "CurrencyExchange" x SET "householdId" = l."householdId"
--   FROM "_legacy_movement_household" l WHERE l."table" = 'CurrencyExchange' AND l.id = x.id;
