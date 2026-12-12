ALTER TYPE "plan_category" ADD VALUE 'other';

ALTER TABLE "calendar" DROP COLUMN "includes_plans";

ALTER TABLE "plan" DROP CONSTRAINT "plan_weekdays_with_their_kind";

ALTER TABLE "plan" DROP CONSTRAINT "plan_times_with_weekdays";

ALTER TABLE "plan" DROP CONSTRAINT "plan_interval_with_its_kind";

ALTER TABLE "plan" DROP CONSTRAINT "plan_interval_count_range";

ALTER TABLE "plan" DROP CONSTRAINT "plan_tolerance_with_its_kinds";

ALTER TABLE "plan" DROP CONSTRAINT "plan_tolerance_range";

ALTER TABLE "plan" DROP CONSTRAINT "plan_day_of_month_with_its_kind";

ALTER TABLE "plan" DROP CONSTRAINT "plan_day_of_month_range";

ALTER TABLE "plan" DROP CONSTRAINT "plan_goal_with_its_kind";

ALTER TABLE "plan_occurrence" DROP CONSTRAINT "plan_occurrence_goal_together";

CREATE TYPE "plan_goal_unit_counted" AS ENUM ('times', 'pages', 'episodes', 'books', 'kilometres', 'runs');

ALTER TABLE "plan" ALTER COLUMN "goal_unit" TYPE "plan_goal_unit_counted" USING ("goal_unit"::text::"plan_goal_unit_counted");

ALTER TABLE "plan_occurrence" ALTER COLUMN "goal_unit" TYPE "plan_goal_unit_counted" USING ("goal_unit"::text::"plan_goal_unit_counted");

DROP TYPE "plan_goal_unit";

ALTER TYPE "plan_goal_unit_counted" RENAME TO "plan_goal_unit";

ALTER TABLE "plan" ALTER COLUMN "rhythm_kind" TYPE TEXT USING ("rhythm_kind"::text);

ALTER TABLE "plan" ADD COLUMN "every_weeks" SMALLINT NOT NULL DEFAULT 1;

ALTER TABLE "plan" ADD COLUMN "ends_on" DATE;

DELETE FROM "plan_occurrence" WHERE "state" = 'postponed' AND "plan_id" IN (SELECT "id" FROM "plan" WHERE "rhythm_kind" IN ('interval', 'monthly'));

UPDATE "plan" SET
    "rhythm_kind" = 'frequency',
    "goal_period" = CASE WHEN "counted"."days" >= 28 THEN 'month'::"plan_goal_period" ELSE 'week'::"plan_goal_period" END,
    "every_weeks" = CASE WHEN "counted"."days" < 5 OR "counted"."days" >= 28 THEN 1 ELSE GREATEST(1, round("counted"."days" / 7.0)) END,
    "goal_unit" = 'times',
    "goal_amount" = CASE WHEN "counted"."days" < 5 THEN round(7.0 / "counted"."days") ELSE 1 END,
    "active_from" = GREATEST("plan"."active_from", ((CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Brussels') - INTERVAL '5 hours')::date)
FROM (
    SELECT "id", "interval_count" * CASE WHEN "interval_unit" = 'weeks' THEN 7 ELSE 1 END AS "days"
    FROM "plan"
    WHERE "rhythm_kind" = 'interval'
) AS "counted"
WHERE "plan"."id" = "counted"."id";

UPDATE "plan" SET
    "rhythm_kind" = 'frequency',
    "goal_period" = 'month',
    "goal_unit" = 'times',
    "goal_amount" = 1,
    "active_from" = GREATEST("active_from", ((CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Brussels') - INTERVAL '5 hours')::date)
WHERE "rhythm_kind" = 'monthly';

UPDATE "plan" SET
    "goal_unit" = 'times',
    "goal_amount" = LEAST("goal_amount", CASE WHEN "goal_period" = 'month' THEN 28 ELSE 7 END),
    "active_from" = GREATEST(
        "active_from",
        ((CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Brussels') - INTERVAL '5 hours')::date,
        COALESCE((SELECT max("window_end") + 1 FROM "plan_occurrence" WHERE "plan_occurrence"."plan_id" = "plan"."id"), "active_from")
    )
WHERE "rhythm_kind" = 'goal' AND "goal_unit" = 'runs';

UPDATE "plan" SET "rhythm_kind" = 'frequency' WHERE "rhythm_kind" = 'goal';

ALTER TABLE "plan" DROP COLUMN "interval_count";

ALTER TABLE "plan" DROP COLUMN "interval_unit";

ALTER TABLE "plan" DROP COLUMN "tolerance_days";

ALTER TABLE "plan" DROP COLUMN "day_of_month";

DROP TYPE "plan_interval_unit";

DROP TYPE "plan_rhythm_kind";

CREATE TYPE "plan_rhythm_kind" AS ENUM ('weekdays', 'frequency');

ALTER TABLE "plan" ALTER COLUMN "rhythm_kind" TYPE "plan_rhythm_kind" USING ("rhythm_kind"::"plan_rhythm_kind");

ALTER TABLE "plan" ADD CONSTRAINT "plan_weekdays_with_their_kind" CHECK (("rhythm_kind" = 'weekdays') = (cardinality("weekdays") > 0));

ALTER TABLE "plan" ADD CONSTRAINT "plan_times_with_weekdays" CHECK ("rhythm_kind" = 'weekdays' OR ("start_minute" IS NULL AND "end_minute" IS NULL));

ALTER TABLE "plan" ADD CONSTRAINT "plan_end_date_with_weekdays" CHECK ("rhythm_kind" = 'weekdays' OR "ends_on" IS NULL);

ALTER TABLE "plan" ADD CONSTRAINT "plan_every_weeks_range" CHECK ("every_weeks" BETWEEN 1 AND 12 AND ("rhythm_kind" = 'weekdays' OR "every_weeks" <= 4) AND ("goal_period" IS DISTINCT FROM 'month' OR "every_weeks" = 1));

ALTER TABLE "plan" ADD CONSTRAINT "plan_frequency_with_its_kind" CHECK (("rhythm_kind" = 'frequency') = ("goal_period" IS NOT NULL) AND ("goal_period" IS NULL) = ("goal_unit" IS NULL) AND ("goal_period" IS NULL) = ("goal_amount" IS NULL));

ALTER TABLE "plan" ADD CONSTRAINT "plan_unit_still_counted" CHECK ("goal_unit" IS DISTINCT FROM 'runs');

ALTER TABLE "plan_occurrence" ADD CONSTRAINT "plan_occurrence_goal_together" CHECK (("goal_period" IS NULL) = ("goal_unit" IS NULL) AND ("goal_period" IS NULL) = ("goal_amount" IS NULL));
