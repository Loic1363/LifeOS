ALTER TABLE "calendar_event" ADD COLUMN "day_off" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_day_off_all_day" CHECK (NOT "day_off" OR "all_day");
