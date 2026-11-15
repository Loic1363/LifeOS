ALTER TABLE "calendar"
  ADD COLUMN "includes_belgian_holidays" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "includes_runs" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "includes_evenings_out" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "is_default" BOOLEAN;

INSERT INTO "calendar" ("name", "color", "visible", "position", "updated_at")
SELECT 'My calendar', 'sleep', true, 0, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "calendar");

UPDATE "calendar"
SET "is_default" = true,
    "name" = 'My calendar',
    "visible" = true,
    "position" = 0,
    "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = (
  SELECT "id" FROM "calendar" ORDER BY "created_at" ASC, "id" ASC LIMIT 1
);

UPDATE "calendar_event"
SET "calendar_id" = (SELECT "id" FROM "calendar" WHERE "is_default")
WHERE "calendar_id" <> (SELECT "id" FROM "calendar" WHERE "is_default");

DELETE FROM "calendar" WHERE "is_default" IS NULL;

CREATE UNIQUE INDEX "calendar_is_default_key" ON "calendar"("is_default");

ALTER TABLE "calendar" ADD CONSTRAINT "calendar_is_default_true" CHECK ("is_default");

DROP TABLE "built_in_calendar_setting";

DROP TYPE "built_in_calendar_key";
