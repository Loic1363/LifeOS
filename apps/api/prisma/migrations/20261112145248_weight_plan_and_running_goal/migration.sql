-- AlterTable
ALTER TABLE "goals" ADD COLUMN     "plan_start_date" DATE,
ADD COLUMN     "plan_start_weight_kg" DECIMAL(5,2),
ADD COLUMN     "weekly_running_km" DECIMAL(4,1);

ALTER TABLE "goals" ADD CONSTRAINT "goals_plan_start_weight_kg_range" CHECK ("plan_start_weight_kg" IS NULL OR ("plan_start_weight_kg" >= 20 AND "plan_start_weight_kg" <= 300));

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_running_km_range" CHECK ("weekly_running_km" IS NULL OR ("weekly_running_km" >= 0 AND "weekly_running_km" <= 300));

ALTER TABLE "goals" ADD CONSTRAINT "goals_target_date_after_plan_start" CHECK ("plan_start_date" IS NULL OR "target_weight_date" IS NULL OR "target_weight_date" > "plan_start_date");
