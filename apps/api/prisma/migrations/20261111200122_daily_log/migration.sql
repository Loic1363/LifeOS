-- CreateEnum
CREATE TYPE "drink_type" AS ENUM ('water', 'coffee', 'soda', 'beer', 'wine', 'spirits');

-- CreateTable
CREATE TABLE "day_log" (
    "date" DATE NOT NULL,
    "weight_kg" DECIMAL(5,2),
    "mood" SMALLINT,
    "energy" SMALLINT,
    "memo" VARCHAR(2000),
    "evening_out" BOOLEAN,
    "evening_description" VARCHAR(120),
    "evening_start_minute" SMALLINT,
    "evening_end_minute" SMALLINT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "day_log_pkey" PRIMARY KEY ("date")
);

-- CreateTable
CREATE TABLE "drink_serving" (
    "day_date" DATE NOT NULL,
    "position" SMALLINT NOT NULL,
    "type" "drink_type" NOT NULL,
    "size_ml" SMALLINT,
    "quantity" SMALLINT NOT NULL,
    "abv_percent" DECIMAL(3,1),

    CONSTRAINT "drink_serving_pkey" PRIMARY KEY ("day_date","position")
);

-- CreateTable
CREATE TABLE "goals" (
    "id" SMALLINT NOT NULL,
    "weekly_alcohol_units" DECIMAL(4,1),
    "target_weight_kg" DECIMAL(5,2),
    "target_weight_date" DATE,
    "weekly_weight_change_kg" DECIMAL(4,2),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "goals_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "drink_serving" ADD CONSTRAINT "drink_serving_day_date_fkey" FOREIGN KEY ("day_date") REFERENCES "day_log"("date") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "day_log" ADD CONSTRAINT "day_log_weight_kg_range" CHECK ("weight_kg" IS NULL OR ("weight_kg" >= 20 AND "weight_kg" <= 300));

ALTER TABLE "day_log" ADD CONSTRAINT "day_log_mood_range" CHECK ("mood" IS NULL OR ("mood" >= 1 AND "mood" <= 5));

ALTER TABLE "day_log" ADD CONSTRAINT "day_log_energy_range" CHECK ("energy" IS NULL OR ("energy" >= 1 AND "energy" <= 5));

ALTER TABLE "day_log" ADD CONSTRAINT "day_log_memo_not_blank" CHECK ("memo" IS NULL OR length(btrim("memo")) > 0);

ALTER TABLE "day_log" ADD CONSTRAINT "day_log_evening_description_presence" CHECK (("evening_description" IS NOT NULL) = ("evening_out" IS TRUE));

ALTER TABLE "day_log" ADD CONSTRAINT "day_log_evening_times_need_evening" CHECK ("evening_out" IS TRUE OR ("evening_start_minute" IS NULL AND "evening_end_minute" IS NULL));

ALTER TABLE "day_log" ADD CONSTRAINT "day_log_evening_start_range" CHECK ("evening_start_minute" IS NULL OR ("evening_start_minute" >= 0 AND "evening_start_minute" <= 1439));

ALTER TABLE "day_log" ADD CONSTRAINT "day_log_evening_end_needs_start" CHECK ("evening_end_minute" IS NULL OR "evening_start_minute" IS NOT NULL);

ALTER TABLE "day_log" ADD CONSTRAINT "day_log_evening_duration" CHECK ("evening_end_minute" IS NULL OR ("evening_end_minute" > "evening_start_minute" AND "evening_end_minute" - "evening_start_minute" <= 1440));

ALTER TABLE "drink_serving" ADD CONSTRAINT "drink_serving_quantity_range" CHECK ("quantity" >= 1 AND "quantity" <= 50);

ALTER TABLE "drink_serving" ADD CONSTRAINT "drink_serving_position_range" CHECK ("position" >= 0 AND "position" <= 99);

ALTER TABLE "drink_serving" ADD CONSTRAINT "drink_serving_size_allowed" CHECK (("type" = 'coffee' AND "size_ml" IS NULL) OR ("type" = 'water' AND "size_ml" IN (250)) OR ("type" = 'soda' AND "size_ml" IN (330, 250)) OR ("type" = 'beer' AND "size_ml" IN (500, 330, 250)) OR ("type" = 'wine' AND "size_ml" IN (125)) OR ("type" = 'spirits' AND "size_ml" IN (40)));

ALTER TABLE "drink_serving" ADD CONSTRAINT "drink_serving_abv_presence" CHECK (("abv_percent" IS NOT NULL) = ("type" IN ('beer', 'wine', 'spirits')));

ALTER TABLE "drink_serving" ADD CONSTRAINT "drink_serving_abv_range" CHECK ("abv_percent" IS NULL OR ("abv_percent" >= 0.5 AND "abv_percent" <= 70));

ALTER TABLE "goals" ADD CONSTRAINT "goals_single_row" CHECK ("id" = 1);

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_alcohol_units_range" CHECK ("weekly_alcohol_units" IS NULL OR ("weekly_alcohol_units" >= 0 AND "weekly_alcohol_units" <= 200));

ALTER TABLE "goals" ADD CONSTRAINT "goals_target_weight_kg_range" CHECK ("target_weight_kg" IS NULL OR ("target_weight_kg" >= 20 AND "target_weight_kg" <= 300));

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_weight_change_kg_range" CHECK ("weekly_weight_change_kg" IS NULL OR ("weekly_weight_change_kg" >= -5 AND "weekly_weight_change_kg" <= 5));
