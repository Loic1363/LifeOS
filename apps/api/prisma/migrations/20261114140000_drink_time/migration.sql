CREATE TABLE "drink_time" (
    "day_date" DATE NOT NULL,
    "type" "drink_type" NOT NULL,
    "position" SMALLINT NOT NULL,
    "drunk_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "drink_time_pkey" PRIMARY KEY ("day_date","type","position")
);

ALTER TABLE "drink_time" ADD CONSTRAINT "drink_time_day_date_fkey" FOREIGN KEY ("day_date") REFERENCES "day_log"("date") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "drink_time" ADD CONSTRAINT "drink_time_alcoholic_type" CHECK ("type" IN ('beer', 'wine', 'spirits'));

ALTER TABLE "drink_time" ADD CONSTRAINT "drink_time_position_range" CHECK ("position" >= 0);

ALTER TABLE "drink_time" ADD CONSTRAINT "drink_time_within_log_day" CHECK ("drunk_at" >= (("day_date" + TIME '05:00') AT TIME ZONE 'Europe/Brussels') AND "drunk_at" < (("day_date" + 1 + TIME '05:00') AT TIME ZONE 'Europe/Brussels'));
