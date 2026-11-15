ALTER TABLE "goals" ADD COLUMN     "weekly_drink_limit" SMALLINT,
ADD COLUMN     "weekly_alcohol_free_days" SMALLINT;

UPDATE "goals"
SET "weekly_drink_limit" = LEAST(50, ROUND("weekly_alcohol_units" / 2))::SMALLINT,
    "weekly_alcohol_free_days" = 5
WHERE "weekly_alcohol_units" IS NOT NULL;

ALTER TABLE "goals" DROP CONSTRAINT "goals_weekly_alcohol_units_range";

ALTER TABLE "goals" DROP COLUMN "weekly_alcohol_units";

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_drink_limit_range" CHECK ("weekly_drink_limit" IS NULL OR ("weekly_drink_limit" >= 0 AND "weekly_drink_limit" <= 50));

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_alcohol_free_days_range" CHECK ("weekly_alcohol_free_days" IS NULL OR ("weekly_alcohol_free_days" >= 0 AND "weekly_alcohol_free_days" <= 7));
