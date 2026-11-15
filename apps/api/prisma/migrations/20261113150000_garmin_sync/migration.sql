-- CreateEnum
CREATE TYPE "garmin_sync_trigger" AS ENUM ('manual', 'scheduled');

-- CreateEnum
CREATE TYPE "garmin_sync_outcome" AS ENUM ('running', 'succeeded', 'failed');

-- CreateTable
CREATE TABLE "garmin_daily_summary" (
    "date" DATE NOT NULL,
    "garmin_uuid" VARCHAR(64),
    "steps" INTEGER,
    "resting_heart_rate" SMALLINT,
    "min_heart_rate" SMALLINT,
    "max_heart_rate" SMALLINT,
    "average_stress" SMALLINT,
    "body_battery_highest" SMALLINT,
    "body_battery_lowest" SMALLINT,
    "active_kcal" INTEGER,
    "moderate_intensity_minutes" INTEGER,
    "vigorous_intensity_minutes" INTEGER,
    "raw_payload" JSONB NOT NULL,
    "fetched_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "garmin_daily_summary_pkey" PRIMARY KEY ("date")
);

-- CreateTable
CREATE TABLE "garmin_sleep" (
    "date" DATE NOT NULL,
    "garmin_sleep_id" BIGINT,
    "score" SMALLINT,
    "total_seconds" INTEGER,
    "deep_seconds" INTEGER,
    "light_seconds" INTEGER,
    "rem_seconds" INTEGER,
    "awake_seconds" INTEGER,
    "start_utc" TIMESTAMPTZ(3),
    "end_utc" TIMESTAMPTZ(3),
    "start_local" TIMESTAMP(0),
    "end_local" TIMESTAMP(0),
    "raw_payload" JSONB NOT NULL,
    "fetched_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "garmin_sleep_pkey" PRIMARY KEY ("date")
);

-- CreateTable
CREATE TABLE "garmin_activity" (
    "activity_id" BIGINT NOT NULL,
    "activity_uuid" VARCHAR(64),
    "type_key" VARCHAR(80) NOT NULL,
    "name" VARCHAR(255),
    "local_date" DATE NOT NULL,
    "start_local" TIMESTAMP(0) NOT NULL,
    "start_utc" TIMESTAMPTZ(3) NOT NULL,
    "distance_m" DOUBLE PRECISION,
    "duration_seconds" DOUBLE PRECISION,
    "moving_duration_seconds" DOUBLE PRECISION,
    "average_speed_mps" DOUBLE PRECISION,
    "average_heart_rate" DOUBLE PRECISION,
    "max_heart_rate" DOUBLE PRECISION,
    "calories" DOUBLE PRECISION,
    "elevation_gain_m" DOUBLE PRECISION,
    "raw_payload" JSONB NOT NULL,
    "fetched_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "garmin_activity_pkey" PRIMARY KEY ("activity_id")
);

-- CreateTable
CREATE TABLE "garmin_sync" (
    "id" SERIAL NOT NULL,
    "trigger" "garmin_sync_trigger" NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "finished_at" TIMESTAMPTZ(3),
    "range_from" DATE NOT NULL,
    "range_to" DATE NOT NULL,
    "outcome" "garmin_sync_outcome" NOT NULL,
    "error_code" VARCHAR(40),
    "requests" INTEGER NOT NULL DEFAULT 0,
    "daily_summaries_created" INTEGER NOT NULL DEFAULT 0,
    "daily_summaries_updated" INTEGER NOT NULL DEFAULT 0,
    "sleep_created" INTEGER NOT NULL DEFAULT 0,
    "sleep_updated" INTEGER NOT NULL DEFAULT 0,
    "activities_created" INTEGER NOT NULL DEFAULT 0,
    "activities_updated" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "garmin_sync_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "garmin_activity_local_date_idx" ON "garmin_activity"("local_date");

-- CreateIndex
CREATE INDEX "garmin_sync_outcome_started_at_idx" ON "garmin_sync"("outcome", "started_at");


ALTER TABLE "garmin_daily_summary" ADD CONSTRAINT "garmin_daily_summary_ranges" CHECK (
  ("steps" IS NULL OR "steps" >= 0)
  AND ("resting_heart_rate" IS NULL OR "resting_heart_rate" BETWEEN 0 AND 300)
  AND ("min_heart_rate" IS NULL OR "min_heart_rate" BETWEEN 0 AND 300)
  AND ("max_heart_rate" IS NULL OR "max_heart_rate" BETWEEN 0 AND 300)
  AND ("average_stress" IS NULL OR "average_stress" BETWEEN 0 AND 100)
  AND ("body_battery_highest" IS NULL OR "body_battery_highest" BETWEEN 0 AND 100)
  AND ("body_battery_lowest" IS NULL OR "body_battery_lowest" BETWEEN 0 AND 100)
  AND ("active_kcal" IS NULL OR "active_kcal" >= 0)
  AND ("moderate_intensity_minutes" IS NULL OR "moderate_intensity_minutes" >= 0)
  AND ("vigorous_intensity_minutes" IS NULL OR "vigorous_intensity_minutes" >= 0)
);

ALTER TABLE "garmin_sleep" ADD CONSTRAINT "garmin_sleep_ranges" CHECK (
  ("score" IS NULL OR "score" BETWEEN 0 AND 100)
  AND ("total_seconds" IS NULL OR "total_seconds" >= 0)
  AND ("deep_seconds" IS NULL OR "deep_seconds" >= 0)
  AND ("light_seconds" IS NULL OR "light_seconds" >= 0)
  AND ("rem_seconds" IS NULL OR "rem_seconds" >= 0)
  AND ("awake_seconds" IS NULL OR "awake_seconds" >= 0)
);

ALTER TABLE "garmin_activity" ADD CONSTRAINT "garmin_activity_ranges" CHECK (
  ("distance_m" IS NULL OR "distance_m" >= 0)
  AND ("duration_seconds" IS NULL OR "duration_seconds" >= 0)
  AND ("moving_duration_seconds" IS NULL OR "moving_duration_seconds" >= 0)
  AND ("average_speed_mps" IS NULL OR "average_speed_mps" >= 0)
  AND ("average_heart_rate" IS NULL OR "average_heart_rate" BETWEEN 0 AND 300)
  AND ("max_heart_rate" IS NULL OR "max_heart_rate" BETWEEN 0 AND 300)
  AND ("calories" IS NULL OR "calories" >= 0)
  AND ("elevation_gain_m" IS NULL OR "elevation_gain_m" >= 0)
);

ALTER TABLE "garmin_sync" ADD CONSTRAINT "garmin_sync_ranges" CHECK (
  "range_to" >= "range_from"
  AND ("finished_at" IS NULL OR "finished_at" >= "started_at")
  AND "requests" >= 0
  AND "daily_summaries_created" >= 0
  AND "daily_summaries_updated" >= 0
  AND "sleep_created" >= 0
  AND "sleep_updated" >= 0
  AND "activities_created" >= 0
  AND "activities_updated" >= 0
);
