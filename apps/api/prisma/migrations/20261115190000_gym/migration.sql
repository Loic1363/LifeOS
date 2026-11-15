CREATE TYPE "gym_measure" AS ENUM ('reps', 'reps_per_side', 'seconds');

CREATE TYPE "gym_load" AS ENUM ('bodyweight', 'weighted');

ALTER TABLE "calendar" ADD COLUMN "includes_workouts" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "goals" ADD COLUMN "weekly_gym_sessions" SMALLINT;

CREATE TABLE "gym_exercise" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "normalized_name" VARCHAR(60) NOT NULL,
    "measure" "gym_measure" NOT NULL,
    "load" "gym_load" NOT NULL,
    "built_in_key" VARCHAR(40),
    "figure" VARCHAR(40),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "gym_exercise_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gym_routine" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "position" SMALLINT NOT NULL,
    "rest_seconds" SMALLINT NOT NULL DEFAULT 60,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "gym_routine_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gym_routine_exercise" (
    "routine_id" INTEGER NOT NULL,
    "position" SMALLINT NOT NULL,
    "exercise_id" INTEGER NOT NULL,
    "sets" SMALLINT NOT NULL,
    "reps" SMALLINT,
    "seconds" SMALLINT,
    "weight_kg" DECIMAL(5,2),

    CONSTRAINT "gym_routine_exercise_pkey" PRIMARY KEY ("routine_id","position")
);

CREATE TABLE "gym_workout" (
    "id" SERIAL NOT NULL,
    "log_day" DATE NOT NULL,
    "routine_id" INTEGER,
    "start_minute" SMALLINT,
    "duration_seconds" INTEGER,
    "notes" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "gym_workout_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gym_set" (
    "workout_id" INTEGER NOT NULL,
    "position" SMALLINT NOT NULL,
    "exercise_id" INTEGER NOT NULL,
    "reps" SMALLINT,
    "seconds" SMALLINT,
    "weight_kg" DECIMAL(5,2),

    CONSTRAINT "gym_set_pkey" PRIMARY KEY ("workout_id","position")
);

CREATE UNIQUE INDEX "gym_exercise_normalized_name_key" ON "gym_exercise"("normalized_name");

CREATE UNIQUE INDEX "gym_exercise_built_in_key_key" ON "gym_exercise"("built_in_key");

CREATE INDEX "gym_routine_exercise_exercise_id_idx" ON "gym_routine_exercise"("exercise_id");

CREATE UNIQUE INDEX "gym_routine_exercise_routine_id_exercise_id_key" ON "gym_routine_exercise"("routine_id", "exercise_id");

CREATE INDEX "gym_workout_log_day_idx" ON "gym_workout"("log_day");

CREATE INDEX "gym_workout_routine_id_idx" ON "gym_workout"("routine_id");

CREATE INDEX "gym_set_exercise_id_idx" ON "gym_set"("exercise_id");

ALTER TABLE "gym_routine_exercise" ADD CONSTRAINT "gym_routine_exercise_routine_id_fkey" FOREIGN KEY ("routine_id") REFERENCES "gym_routine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "gym_routine_exercise" ADD CONSTRAINT "gym_routine_exercise_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "gym_exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "gym_workout" ADD CONSTRAINT "gym_workout_routine_id_fkey" FOREIGN KEY ("routine_id") REFERENCES "gym_routine"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "gym_set" ADD CONSTRAINT "gym_set_workout_id_fkey" FOREIGN KEY ("workout_id") REFERENCES "gym_workout"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "gym_set" ADD CONSTRAINT "gym_set_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "gym_exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_gym_sessions_range" CHECK ("weekly_gym_sessions" IS NULL OR ("weekly_gym_sessions" >= 1 AND "weekly_gym_sessions" <= 7));

ALTER TABLE "gym_exercise" ADD CONSTRAINT "gym_exercise_name_not_blank" CHECK (length(btrim("name")) > 0 AND length("normalized_name") > 0);

ALTER TABLE "gym_exercise" ADD CONSTRAINT "gym_exercise_built_in_has_figure" CHECK (("built_in_key" IS NULL) = ("figure" IS NULL));

ALTER TABLE "gym_routine" ADD CONSTRAINT "gym_routine_name_not_blank" CHECK (length(btrim("name")) > 0);

ALTER TABLE "gym_routine" ADD CONSTRAINT "gym_routine_position_range" CHECK ("position" >= 0);

ALTER TABLE "gym_routine" ADD CONSTRAINT "gym_routine_rest_range" CHECK ("rest_seconds" >= 5 AND "rest_seconds" <= 600);

ALTER TABLE "gym_routine_exercise" ADD CONSTRAINT "gym_routine_exercise_position_range" CHECK ("position" >= 0 AND "position" <= 19);

ALTER TABLE "gym_routine_exercise" ADD CONSTRAINT "gym_routine_exercise_sets_range" CHECK ("sets" >= 1 AND "sets" <= 20);

ALTER TABLE "gym_routine_exercise" ADD CONSTRAINT "gym_routine_exercise_one_measure" CHECK (("reps" IS NULL) <> ("seconds" IS NULL));

ALTER TABLE "gym_routine_exercise" ADD CONSTRAINT "gym_routine_exercise_reps_range" CHECK ("reps" IS NULL OR ("reps" >= 1 AND "reps" <= 999));

ALTER TABLE "gym_routine_exercise" ADD CONSTRAINT "gym_routine_exercise_seconds_range" CHECK ("seconds" IS NULL OR ("seconds" >= 1 AND "seconds" <= 3600));

ALTER TABLE "gym_routine_exercise" ADD CONSTRAINT "gym_routine_exercise_weight_range" CHECK ("weight_kg" IS NULL OR ("weight_kg" >= 0.25 AND "weight_kg" <= 500));

ALTER TABLE "gym_workout" ADD CONSTRAINT "gym_workout_start_range" CHECK ("start_minute" IS NULL OR ("start_minute" >= 0 AND "start_minute" <= 1439));

ALTER TABLE "gym_workout" ADD CONSTRAINT "gym_workout_duration_range" CHECK ("duration_seconds" IS NULL OR ("duration_seconds" >= 1 AND "duration_seconds" <= 86400));

ALTER TABLE "gym_workout" ADD CONSTRAINT "gym_workout_notes_not_blank" CHECK ("notes" IS NULL OR length(btrim("notes")) > 0);

ALTER TABLE "gym_set" ADD CONSTRAINT "gym_set_position_range" CHECK ("position" >= 0 AND "position" <= 199);

ALTER TABLE "gym_set" ADD CONSTRAINT "gym_set_one_measure" CHECK (("reps" IS NULL) <> ("seconds" IS NULL));

ALTER TABLE "gym_set" ADD CONSTRAINT "gym_set_reps_range" CHECK ("reps" IS NULL OR ("reps" >= 1 AND "reps" <= 999));

ALTER TABLE "gym_set" ADD CONSTRAINT "gym_set_seconds_range" CHECK ("seconds" IS NULL OR ("seconds" >= 1 AND "seconds" <= 3600));

ALTER TABLE "gym_set" ADD CONSTRAINT "gym_set_weight_range" CHECK ("weight_kg" IS NULL OR ("weight_kg" >= 0.25 AND "weight_kg" <= 500));

INSERT INTO "gym_exercise" ("name", "normalized_name", "measure", "load", "built_in_key", "figure", "updated_at") VALUES
  ('Push-up', 'push-up', 'reps', 'bodyweight', 'pushUp', 'pushUp', CURRENT_TIMESTAMP),
  ('Elevated push-up', 'elevated push-up', 'reps', 'bodyweight', 'elevatedPushUp', 'elevatedPushUp', CURRENT_TIMESTAMP),
  ('Bodyweight squat', 'bodyweight squat', 'reps', 'bodyweight', 'bodyweightSquat', 'squat', CURRENT_TIMESTAMP),
  ('Dumbbell biceps curl', 'dumbbell biceps curl', 'reps_per_side', 'weighted', 'dumbbellBicepsCurl', 'curl', CURRENT_TIMESTAMP),
  ('Plank', 'plank', 'seconds', 'bodyweight', 'plank', 'plank', CURRENT_TIMESTAMP),
  ('Crunch', 'crunch', 'reps', 'bodyweight', 'crunch', 'crunch', CURRENT_TIMESTAMP);
