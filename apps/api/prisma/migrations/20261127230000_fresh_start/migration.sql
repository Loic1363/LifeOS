ALTER TABLE "day_log" ADD COLUMN "weight_estimated" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "day_log" ADD CONSTRAINT "day_log_estimate_has_weight" CHECK (NOT "weight_estimated" OR "weight_kg" IS NOT NULL);

CREATE TABLE "tracking_start" (
    "id" SMALLINT NOT NULL,
    "start_date" DATE,
    "reset_at" TIMESTAMPTZ(3),

    CONSTRAINT "tracking_start_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "tracking_start" ADD CONSTRAINT "tracking_start_single_row" CHECK ("id" = 1);

ALTER TABLE "tracking_start" ADD CONSTRAINT "tracking_start_date_with_time" CHECK (("start_date" IS NULL) = ("reset_at" IS NULL));

INSERT INTO "tracking_start" ("id") VALUES (1);

CREATE TABLE "fresh_start" (
    "id" SERIAL NOT NULL,
    "performed_at" TIMESTAMPTZ(3) NOT NULL,
    "start_date" DATE NOT NULL,
    "categories" VARCHAR(20)[] NOT NULL,
    "backup_name" VARCHAR(80) NOT NULL,
    "backup_created_at" TIMESTAMPTZ(3) NOT NULL,
    "today_weight_kg" DECIMAL(5,2) NOT NULL,
    "estimated_days" INTEGER NOT NULL,

    CONSTRAINT "fresh_start_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "fresh_start_performed_at_idx" ON "fresh_start"("performed_at");

ALTER TABLE "fresh_start" ADD CONSTRAINT "fresh_start_known_categories" CHECK ("categories" <@ ARRAY['drinks', 'outings', 'gym', 'daily', 'milestones']::VARCHAR(20)[]);

ALTER TABLE "fresh_start" ADD CONSTRAINT "fresh_start_estimated_days_range" CHECK ("estimated_days" >= 0);
