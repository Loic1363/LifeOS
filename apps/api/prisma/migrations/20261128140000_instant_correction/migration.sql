CREATE TABLE "instant_correction" (
    "id" SMALLINT NOT NULL,
    "decided_at" TIMESTAMPTZ(3) NOT NULL,
    "outcome" VARCHAR(20) NOT NULL,
    "session_time_zone" VARCHAR(64) NOT NULL,
    "database_time_zone" VARCHAR(64),
    "sessions_ended" INTEGER,
    "values_changed" JSONB NOT NULL,

    CONSTRAINT "instant_correction_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "instant_correction" ADD CONSTRAINT "instant_correction_single_row" CHECK ("id" = 1);

ALTER TABLE "instant_correction" ADD CONSTRAINT "instant_correction_known_outcome" CHECK ("outcome" IN ('corrected', 'not_needed'));

ALTER TABLE "instant_correction" ADD CONSTRAINT "instant_correction_sessions_ended_range" CHECK ("sessions_ended" >= 0);
