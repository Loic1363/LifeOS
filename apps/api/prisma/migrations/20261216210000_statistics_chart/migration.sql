CREATE TYPE "statistics_chart_type" AS ENUM ('lines', 'area', 'bars', 'stacked_bars');

CREATE TABLE "statistics_chart" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(60) NOT NULL,
    "type" "statistics_chart_type" NOT NULL,
    "series" VARCHAR(40)[] NOT NULL,
    "period_days" SMALLINT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "statistics_chart_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "statistics_chart_title_filled" CHECK (btrim("title") <> ''),
    CONSTRAINT "statistics_chart_series_count" CHECK (cardinality("series") BETWEEN 1 AND 4 AND array_position("series", NULL) IS NULL),
    CONSTRAINT "statistics_chart_known_period" CHECK ("period_days" IN (30, 90, 365)),
    CONSTRAINT "statistics_chart_position" CHECK ("position" >= 0)
);
