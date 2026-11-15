CREATE TYPE "calendar_color" AS ENUM ('body', 'sleep', 'activity', 'heart', 'drinks', 'social', 'neutral');

CREATE TYPE "recurrence_frequency" AS ENUM ('daily', 'weekly', 'monthly', 'yearly');

CREATE TYPE "built_in_calendar_key" AS ENUM ('belgian_holidays', 'runs', 'evenings_out');

CREATE TABLE "calendar" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "color" "calendar_color" NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "position" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "calendar_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "calendar_event" (
    "id" SERIAL NOT NULL,
    "calendar_id" INTEGER NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "notes" VARCHAR(2000),
    "all_day" BOOLEAN NOT NULL,
    "start_date" DATE NOT NULL,
    "start_minute" SMALLINT,
    "end_date" DATE NOT NULL,
    "end_minute" SMALLINT,
    "recurrence_frequency" "recurrence_frequency",
    "recurrence_interval" SMALLINT,
    "recurrence_until" DATE,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "calendar_event_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "built_in_calendar_setting" (
    "key" "built_in_calendar_key" NOT NULL,
    "visible" BOOLEAN NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "built_in_calendar_setting_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "calendar_event_calendar_id_idx" ON "calendar_event"("calendar_id");

CREATE INDEX "calendar_event_start_date_idx" ON "calendar_event"("start_date");

ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_calendar_id_fkey" FOREIGN KEY ("calendar_id") REFERENCES "calendar"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "calendar" ADD CONSTRAINT "calendar_name_not_blank" CHECK (char_length(btrim("name")) >= 1);

ALTER TABLE "calendar" ADD CONSTRAINT "calendar_position_range" CHECK ("position" >= 0);

ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_title_not_blank" CHECK (char_length(btrim("title")) >= 1);

ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_minutes_range" CHECK (
  ("start_minute" IS NULL OR "start_minute" BETWEEN 0 AND 1439)
  AND ("end_minute" IS NULL OR "end_minute" BETWEEN 0 AND 1439)
);

ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_minutes_match_all_day" CHECK (
  ("all_day" AND "start_minute" IS NULL AND "end_minute" IS NULL)
  OR (NOT "all_day" AND "start_minute" IS NOT NULL AND "end_minute" IS NOT NULL)
);

ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_end_after_start" CHECK (
  "end_date" >= "start_date"
  AND ("all_day" OR "end_date" > "start_date" OR "end_minute" > "start_minute")
);

ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_span_range" CHECK ("end_date" - "start_date" <= 31);

ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_recurrence_complete" CHECK (
  ("recurrence_frequency" IS NULL AND "recurrence_interval" IS NULL AND "recurrence_until" IS NULL)
  OR ("recurrence_frequency" IS NOT NULL AND "recurrence_interval" IS NOT NULL)
);

ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_recurrence_interval_range" CHECK ("recurrence_interval" IS NULL OR "recurrence_interval" BETWEEN 1 AND 99);

ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_recurrence_until_after_start" CHECK ("recurrence_until" IS NULL OR "recurrence_until" >= "start_date");

INSERT INTO "calendar" ("name", "color", "visible", "position", "updated_at")
VALUES
  ('My calendar', 'sleep', true, 0, CURRENT_TIMESTAMP),
  ('Professional', 'drinks', true, 1, CURRENT_TIMESTAMP);
