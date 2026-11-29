ALTER TABLE "plan_occurrence" ADD COLUMN "declined_on" DATE;

ALTER TABLE "plan_occurrence" ADD CONSTRAINT "plan_occurrence_declined_on_with_its_state" CHECK ("declined_on" IS NULL OR "state" = 'declined');
