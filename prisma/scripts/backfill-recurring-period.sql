-- Backfill "recurringPeriod" for recurring instances created before the fix.
-- Run AFTER `npm run db:push` (which adds the column + the unique constraint).
-- Does not delete data: if there are duplicates, only the oldest instance gets the period.

-- 1) Check existing duplicates (same template + same month). If any rows show up,
--    they are incomes/expenses counted twice in the balance: review and delete them manually.
SELECT 'Income' AS tabla, "recurringSourceId", to_char("date", 'YYYY-MM') AS period,
       count(*) AS cantidad, array_agg(id ORDER BY "createdAt") AS ids
FROM "Income"
WHERE "recurringSourceId" IS NOT NULL
GROUP BY "recurringSourceId", to_char("date", 'YYYY-MM')
HAVING count(*) > 1
UNION ALL
SELECT 'Expense', "recurringSourceId", to_char("date", 'YYYY-MM'),
       count(*), array_agg(id ORDER BY "createdAt")
FROM "Expense"
WHERE "recurringSourceId" IS NOT NULL
GROUP BY "recurringSourceId", to_char("date", 'YYYY-MM')
HAVING count(*) > 1;

-- 2) Backfill: assign the period to the oldest instance of each (template, month).
BEGIN;

UPDATE "Income" i
SET "recurringPeriod" = to_char(i."date", 'YYYY-MM')
FROM (
  SELECT DISTINCT ON ("recurringSourceId", to_char("date", 'YYYY-MM')) id
  FROM "Income"
  WHERE "recurringSourceId" IS NOT NULL AND "recurringPeriod" IS NULL
  ORDER BY "recurringSourceId", to_char("date", 'YYYY-MM'), "createdAt"
) first_instance
WHERE i.id = first_instance.id;

UPDATE "Expense" e
SET "recurringPeriod" = to_char(e."date", 'YYYY-MM')
FROM (
  SELECT DISTINCT ON ("recurringSourceId", to_char("date", 'YYYY-MM')) id
  FROM "Expense"
  WHERE "recurringSourceId" IS NOT NULL AND "recurringPeriod" IS NULL
  ORDER BY "recurringSourceId", to_char("date", 'YYYY-MM'), "createdAt"
) first_instance
WHERE e.id = first_instance.id;

COMMIT;
