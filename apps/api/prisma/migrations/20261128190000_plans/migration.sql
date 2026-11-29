CREATE TYPE "plan_category" AS ENUM ('home', 'gym', 'running', 'reading', 'series');

CREATE TYPE "plan_rhythm_kind" AS ENUM ('weekdays', 'interval', 'monthly', 'goal');

CREATE TYPE "plan_interval_unit" AS ENUM ('days', 'weeks');

CREATE TYPE "plan_goal_period" AS ENUM ('week', 'month');

CREATE TYPE "plan_goal_unit" AS ENUM ('pages', 'episodes', 'books', 'runs', 'kilometres');

CREATE TYPE "plan_occurrence_state" AS ENUM ('done', 'declined', 'postponed', 'missed');

CREATE TYPE "plan_resolver" AS ENUM ('manual', 'automatic');

ALTER TYPE "milestone_coin_source" ADD VALUE 'plan_occurrence';

ALTER TYPE "milestone_coin_source" ADD VALUE 'plan_period';

ALTER TABLE "calendar" ADD COLUMN "includes_plans" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "fresh_start" DROP CONSTRAINT "fresh_start_known_categories";

ALTER TABLE "fresh_start" ADD CONSTRAINT "fresh_start_known_categories" CHECK ("categories" <@ ARRAY['drinks', 'outings', 'gym', 'daily', 'milestones', 'plans']::VARCHAR(20)[]);

CREATE TABLE "plan" (
    "id" SERIAL NOT NULL,
    "category" "plan_category" NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "routine_id" INTEGER,
    "series_id" INTEGER,
    "book_id" INTEGER,
    "rhythm_kind" "plan_rhythm_kind" NOT NULL,
    "weekdays" SMALLINT[],
    "start_minute" SMALLINT,
    "end_minute" SMALLINT,
    "interval_count" SMALLINT,
    "interval_unit" "plan_interval_unit",
    "tolerance_days" SMALLINT,
    "day_of_month" SMALLINT,
    "goal_period" "plan_goal_period",
    "goal_unit" "plan_goal_unit",
    "goal_amount" DECIMAL(7,1),
    "target_km" DECIMAL(5,1),
    "active_from" DATE NOT NULL,
    "paused_on" DATE,
    "archived_on" DATE,

    CONSTRAINT "plan_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "plan_occurrence" (
    "id" SERIAL NOT NULL,
    "plan_id" INTEGER NOT NULL,
    "due_on" DATE NOT NULL,
    "planned_on" DATE NOT NULL,
    "window_start" DATE NOT NULL,
    "window_end" DATE NOT NULL,
    "state" "plan_occurrence_state" NOT NULL,
    "done_on" DATE,
    "resolved_by" "plan_resolver" NOT NULL,
    "title" VARCHAR(60) NOT NULL,
    "start_minute" SMALLINT,
    "end_minute" SMALLINT,
    "target_km" DECIMAL(5,1),
    "goal_period" "plan_goal_period",
    "goal_unit" "plan_goal_unit",
    "goal_amount" DECIMAL(7,1),
    "amount" DECIMAL(8,1),

    CONSTRAINT "plan_occurrence_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "plan_routine_id_idx" ON "plan"("routine_id");

CREATE INDEX "plan_series_id_idx" ON "plan"("series_id");

CREATE INDEX "plan_book_id_idx" ON "plan"("book_id");

CREATE INDEX "plan_occurrence_planned_on_idx" ON "plan_occurrence"("planned_on");

CREATE UNIQUE INDEX "plan_occurrence_plan_id_due_on_key" ON "plan_occurrence"("plan_id", "due_on");

ALTER TABLE "plan" ADD CONSTRAINT "plan_routine_id_fkey" FOREIGN KEY ("routine_id") REFERENCES "gym_routine"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "plan" ADD CONSTRAINT "plan_series_id_fkey" FOREIGN KEY ("series_id") REFERENCES "learning_series"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "plan" ADD CONSTRAINT "plan_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "learning_book"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "plan_occurrence" ADD CONSTRAINT "plan_occurrence_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "plan" ADD CONSTRAINT "plan_name_not_blank" CHECK (btrim("name") <> '');

ALTER TABLE "plan" ADD CONSTRAINT "plan_one_link_at_most" CHECK (num_nonnulls("routine_id", "series_id", "book_id") <= 1);

ALTER TABLE "plan" ADD CONSTRAINT "plan_weekdays_with_their_kind" CHECK (("rhythm_kind" = 'weekdays') = (cardinality("weekdays") > 0));

ALTER TABLE "plan" ADD CONSTRAINT "plan_weekdays_range" CHECK ("weekdays" <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::SMALLINT[]);

ALTER TABLE "plan" ADD CONSTRAINT "plan_times_with_weekdays" CHECK ("rhythm_kind" = 'weekdays' OR ("start_minute" IS NULL AND "end_minute" IS NULL));

ALTER TABLE "plan" ADD CONSTRAINT "plan_start_minute_range" CHECK ("start_minute" BETWEEN 0 AND 1439);

ALTER TABLE "plan" ADD CONSTRAINT "plan_end_after_start" CHECK ("end_minute" IS NULL OR ("start_minute" IS NOT NULL AND "end_minute" > "start_minute" AND "end_minute" <= 1439));

ALTER TABLE "plan" ADD CONSTRAINT "plan_interval_with_its_kind" CHECK (("rhythm_kind" = 'interval') = ("interval_count" IS NOT NULL) AND ("interval_count" IS NULL) = ("interval_unit" IS NULL));

ALTER TABLE "plan" ADD CONSTRAINT "plan_interval_count_range" CHECK ("interval_count" >= 1);

ALTER TABLE "plan" ADD CONSTRAINT "plan_tolerance_with_its_kinds" CHECK (("rhythm_kind" IN ('interval', 'monthly')) = ("tolerance_days" IS NOT NULL));

ALTER TABLE "plan" ADD CONSTRAINT "plan_tolerance_range" CHECK ("tolerance_days" >= 0);

ALTER TABLE "plan" ADD CONSTRAINT "plan_day_of_month_with_its_kind" CHECK (("rhythm_kind" = 'monthly') = ("day_of_month" IS NOT NULL));

ALTER TABLE "plan" ADD CONSTRAINT "plan_day_of_month_range" CHECK ("day_of_month" BETWEEN 1 AND 31);

ALTER TABLE "plan" ADD CONSTRAINT "plan_goal_with_its_kind" CHECK (("rhythm_kind" = 'goal') = ("goal_period" IS NOT NULL) AND ("goal_period" IS NULL) = ("goal_unit" IS NULL) AND ("goal_period" IS NULL) = ("goal_amount" IS NULL));

ALTER TABLE "plan" ADD CONSTRAINT "plan_goal_amount_range" CHECK ("goal_amount" > 0);

ALTER TABLE "plan" ADD CONSTRAINT "plan_target_km_range" CHECK ("target_km" > 0);

ALTER TABLE "plan_occurrence" ADD CONSTRAINT "plan_occurrence_title_not_blank" CHECK (btrim("title") <> '');

ALTER TABLE "plan_occurrence" ADD CONSTRAINT "plan_occurrence_window_order" CHECK ("window_start" <= "window_end");

ALTER TABLE "plan_occurrence" ADD CONSTRAINT "plan_occurrence_done_has_its_day" CHECK (("state" = 'done') = ("done_on" IS NOT NULL));

ALTER TABLE "plan_occurrence" ADD CONSTRAINT "plan_occurrence_goal_together" CHECK (("goal_period" IS NULL) = ("goal_unit" IS NULL) AND ("goal_period" IS NULL) = ("goal_amount" IS NULL));

ALTER TABLE "plan_occurrence" ADD CONSTRAINT "plan_occurrence_amount_range" CHECK ("amount" >= 0);
