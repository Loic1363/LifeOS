ALTER TABLE "goals" ADD COLUMN "nightly_sleep_minutes" SMALLINT;

ALTER TABLE "goals" ADD COLUMN "bedtime_minute" SMALLINT;

ALTER TABLE "goals" ADD CONSTRAINT "goals_nightly_sleep_minutes_range" CHECK ("nightly_sleep_minutes" IS NULL OR ("nightly_sleep_minutes" >= 240 AND "nightly_sleep_minutes" <= 720 AND "nightly_sleep_minutes" % 15 = 0));

ALTER TABLE "goals" ADD CONSTRAINT "goals_bedtime_minute_range" CHECK ("bedtime_minute" IS NULL OR ("bedtime_minute" >= 0 AND "bedtime_minute" <= 1439));
