CREATE TYPE "milestone_coin_source" AS ENUM ('achievement_tier', 'mission', 'mission_bonus');

CREATE TYPE "milestone_mission_period" AS ENUM ('day', 'week');

CREATE TABLE "milestone_coin_entry" (
    "id" SERIAL NOT NULL,
    "earned_on" DATE NOT NULL,
    "amount" INTEGER NOT NULL,
    "source_kind" "milestone_coin_source" NOT NULL,
    "source_id" VARCHAR(200) NOT NULL,
    "label" VARCHAR(200) NOT NULL,
    "from_history" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "milestone_coin_entry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "milestone_coin_shown" (
    "entry_id" INTEGER NOT NULL,
    "shown_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "milestone_coin_shown_pkey" PRIMARY KEY ("entry_id")
);

CREATE TABLE "milestone_mission" (
    "period" "milestone_mission_period" NOT NULL,
    "period_start" DATE NOT NULL,
    "mission_id" VARCHAR(80) NOT NULL,
    "position" SMALLINT NOT NULL,
    "category" VARCHAR(20) NOT NULL,
    "family" VARCHAR(40) NOT NULL,
    "parameters" JSONB NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "coins" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "milestone_mission_pkey" PRIMARY KEY ("period","period_start","mission_id")
);

CREATE TABLE "milestone_reward_state" (
    "id" SMALLINT NOT NULL,
    "missions_start" DATE NOT NULL,
    "history_granted_at" TIMESTAMPTZ(3),

    CONSTRAINT "milestone_reward_state_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "milestone_coin_entry_earned_on_idx" ON "milestone_coin_entry"("earned_on");

CREATE UNIQUE INDEX "milestone_coin_entry_source_kind_source_id_key" ON "milestone_coin_entry"("source_kind", "source_id");

ALTER TABLE "milestone_coin_shown" ADD CONSTRAINT "milestone_coin_shown_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "milestone_coin_entry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "milestone_coin_entry" ADD CONSTRAINT "milestone_coin_entry_amount_not_zero" CHECK ("amount" <> 0);

ALTER TABLE "milestone_coin_entry" ADD CONSTRAINT "milestone_coin_entry_source_id_not_blank" CHECK (btrim("source_id") <> '');

ALTER TABLE "milestone_coin_entry" ADD CONSTRAINT "milestone_coin_entry_label_not_blank" CHECK (btrim("label") <> '');

ALTER TABLE "milestone_mission" ADD CONSTRAINT "milestone_mission_week_starts_on_monday" CHECK ("period" = 'day' OR EXTRACT(ISODOW FROM "period_start") = 1);

ALTER TABLE "milestone_mission" ADD CONSTRAINT "milestone_mission_position_range" CHECK ("position" >= 1 AND "position" <= 3);

ALTER TABLE "milestone_mission" ADD CONSTRAINT "milestone_mission_id_not_blank" CHECK (btrim("mission_id") <> '');

ALTER TABLE "milestone_mission" ADD CONSTRAINT "milestone_mission_name_not_blank" CHECK (btrim("name") <> '');

ALTER TABLE "milestone_mission" ADD CONSTRAINT "milestone_mission_amount_range" CHECK ("amount" > 0);

ALTER TABLE "milestone_mission" ADD CONSTRAINT "milestone_mission_coins_range" CHECK ("coins" >= 1);

ALTER TABLE "milestone_reward_state" ADD CONSTRAINT "milestone_reward_state_single_row" CHECK ("id" = 1);

INSERT INTO "milestone_reward_state" ("id", "missions_start") VALUES (1, ((CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Brussels') - INTERVAL '5 hours')::date);
