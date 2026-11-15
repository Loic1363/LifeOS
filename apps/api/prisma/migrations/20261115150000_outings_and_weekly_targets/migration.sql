CREATE TABLE "outing" (
    "id" SERIAL NOT NULL,
    "day_date" DATE NOT NULL,
    "position" SMALLINT NOT NULL,
    "description" VARCHAR(120) NOT NULL,
    "start_minute" SMALLINT,
    "end_minute" SMALLINT,

    CONSTRAINT "outing_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "person" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "normalized_name" VARCHAR(40) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "person_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "outing_person" (
    "outing_id" INTEGER NOT NULL,
    "person_id" INTEGER NOT NULL,
    "position" SMALLINT NOT NULL,

    CONSTRAINT "outing_person_pkey" PRIMARY KEY ("outing_id","person_id")
);

CREATE UNIQUE INDEX "outing_day_date_position_key" ON "outing"("day_date", "position");

CREATE UNIQUE INDEX "person_normalized_name_key" ON "person"("normalized_name");

CREATE INDEX "outing_person_person_id_idx" ON "outing_person"("person_id");

ALTER TABLE "outing" ADD CONSTRAINT "outing_day_date_fkey" FOREIGN KEY ("day_date") REFERENCES "day_log"("date") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "outing_person" ADD CONSTRAINT "outing_person_outing_id_fkey" FOREIGN KEY ("outing_id") REFERENCES "outing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "outing_person" ADD CONSTRAINT "outing_person_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "outing" ADD CONSTRAINT "outing_position_range" CHECK ("position" >= 0 AND "position" <= 19);

ALTER TABLE "outing" ADD CONSTRAINT "outing_description_not_blank" CHECK (length(btrim("description")) > 0);

ALTER TABLE "outing" ADD CONSTRAINT "outing_start_range" CHECK ("start_minute" IS NULL OR ("start_minute" >= 0 AND "start_minute" <= 1439));

ALTER TABLE "outing" ADD CONSTRAINT "outing_end_needs_start" CHECK ("end_minute" IS NULL OR "start_minute" IS NOT NULL);

ALTER TABLE "outing" ADD CONSTRAINT "outing_duration" CHECK ("end_minute" IS NULL OR ("end_minute" > "start_minute" AND "end_minute" - "start_minute" <= 1440));

ALTER TABLE "person" ADD CONSTRAINT "person_name_not_blank" CHECK (length(btrim("name")) > 0 AND length("normalized_name") > 0);

ALTER TABLE "outing_person" ADD CONSTRAINT "outing_person_position_range" CHECK ("position" >= 0 AND "position" <= 11);

INSERT INTO "outing" ("day_date", "position", "description", "start_minute", "end_minute")
SELECT "date", 0, "evening_description", "evening_start_minute", "evening_end_minute"
FROM "day_log"
WHERE "evening_out" IS TRUE
ORDER BY "date";

ALTER TABLE "day_log" DROP CONSTRAINT "day_log_evening_description_presence";

ALTER TABLE "day_log" DROP CONSTRAINT "day_log_evening_times_need_evening";

ALTER TABLE "day_log" DROP CONSTRAINT "day_log_evening_start_range";

ALTER TABLE "day_log" DROP CONSTRAINT "day_log_evening_end_needs_start";

ALTER TABLE "day_log" DROP CONSTRAINT "day_log_evening_duration";

ALTER TABLE "day_log"
  DROP COLUMN "evening_out",
  DROP COLUMN "evening_description",
  DROP COLUMN "evening_start_minute",
  DROP COLUMN "evening_end_minute";

DELETE FROM "day_log"
WHERE "weight_kg" IS NULL
  AND "mood" IS NULL
  AND "energy" IS NULL
  AND "memo" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "drink_serving" WHERE "drink_serving"."day_date" = "day_log"."date")
  AND NOT EXISTS (SELECT 1 FROM "outing" WHERE "outing"."day_date" = "day_log"."date");

ALTER TABLE "calendar" RENAME COLUMN "includes_evenings_out" TO "includes_outings";

ALTER TABLE "goals"
  ADD COLUMN "weekly_english_episodes" SMALLINT,
  ADD COLUMN "weekly_pages_read" SMALLINT,
  ADD COLUMN "weekly_new_senses" SMALLINT,
  ADD COLUMN "weekly_outings" SMALLINT;

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_english_episodes_range" CHECK ("weekly_english_episodes" IS NULL OR ("weekly_english_episodes" >= 1 AND "weekly_english_episodes" <= 50));

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_pages_read_range" CHECK ("weekly_pages_read" IS NULL OR ("weekly_pages_read" >= 1 AND "weekly_pages_read" <= 2000));

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_new_senses_range" CHECK ("weekly_new_senses" IS NULL OR ("weekly_new_senses" >= 1 AND "weekly_new_senses" <= 500));

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_outings_range" CHECK ("weekly_outings" IS NULL OR ("weekly_outings" >= 1 AND "weekly_outings" <= 14));
