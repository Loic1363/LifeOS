CREATE TYPE "milestone_tier" AS ENUM ('bronze', 'silver', 'gold', 'platinum', 'diamond');

CREATE TYPE "milestone_trait" AS ENUM ('sleep', 'weight', 'activity', 'social', 'gym', 'learning');

CREATE TYPE "milestone_reading" AS ENUM ('measured', 'no_data', 'no_target');

CREATE TABLE "milestone_daily_xp" (
    "date" DATE NOT NULL,
    "score" SMALLINT NOT NULL,
    "xp" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "milestone_daily_xp_pkey" PRIMARY KEY ("date")
);

CREATE TABLE "milestone_achievement_tier" (
    "achievement_id" VARCHAR(80) NOT NULL,
    "tier" "milestone_tier" NOT NULL,
    "unlocked_on" DATE NOT NULL,
    "xp" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "milestone_achievement_tier_pkey" PRIMARY KEY ("achievement_id","tier")
);

CREATE TABLE "milestone_level_up" (
    "level" SMALLINT NOT NULL,
    "new_stage" SMALLINT,
    "reached_on" DATE NOT NULL,
    "total_xp" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "milestone_level_up_pkey" PRIMARY KEY ("level")
);

CREATE TABLE "milestone_trait_week" (
    "week_start" DATE NOT NULL,
    "trait" "milestone_trait" NOT NULL,
    "state" SMALLINT NOT NULL,
    "reading" "milestone_reading" NOT NULL,
    "value" DOUBLE PRECISION,
    "lower_threshold" DOUBLE PRECISION,
    "upper_threshold" DOUBLE PRECISION,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "milestone_trait_week_pkey" PRIMARY KEY ("week_start","trait")
);

CREATE INDEX "milestone_achievement_tier_unlocked_on_idx" ON "milestone_achievement_tier"("unlocked_on");

ALTER TABLE "milestone_daily_xp" ADD CONSTRAINT "milestone_daily_xp_score_range" CHECK ("score" >= 0 AND "score" <= 1000);

ALTER TABLE "milestone_daily_xp" ADD CONSTRAINT "milestone_daily_xp_xp_range" CHECK ("xp" >= 0 AND "xp" <= 100);

ALTER TABLE "milestone_achievement_tier" ADD CONSTRAINT "milestone_achievement_tier_id_not_blank" CHECK (btrim("achievement_id") <> '');

ALTER TABLE "milestone_achievement_tier" ADD CONSTRAINT "milestone_achievement_tier_xp_range" CHECK ("xp" >= 1);

ALTER TABLE "milestone_level_up" ADD CONSTRAINT "milestone_level_up_level_range" CHECK ("level" >= 2);

ALTER TABLE "milestone_level_up" ADD CONSTRAINT "milestone_level_up_new_stage_range" CHECK ("new_stage" IS NULL OR ("new_stage" >= 2 AND "new_stage" <= 7));

ALTER TABLE "milestone_level_up" ADD CONSTRAINT "milestone_level_up_total_xp_range" CHECK ("total_xp" >= 0);

ALTER TABLE "milestone_trait_week" ADD CONSTRAINT "milestone_trait_week_starts_on_monday" CHECK (EXTRACT(ISODOW FROM "week_start") = 1);

ALTER TABLE "milestone_trait_week" ADD CONSTRAINT "milestone_trait_week_state_range" CHECK ("state" >= 0 AND "state" <= 2);

ALTER TABLE "milestone_trait_week" ADD CONSTRAINT "milestone_trait_week_figures_with_measure" CHECK (("reading" = 'measured') = ("value" IS NOT NULL AND "lower_threshold" IS NOT NULL AND "upper_threshold" IS NOT NULL) AND (("value" IS NULL) = ("lower_threshold" IS NULL)) AND (("value" IS NULL) = ("upper_threshold" IS NULL)));
