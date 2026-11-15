CREATE TYPE "learning_status" AS ENUM ('want', 'in_progress', 'finished', 'dropped');

CREATE TYPE "learning_language" AS ENUM ('english', 'french');

CREATE TYPE "learning_subtitles" AS ENUM ('english', 'french', 'none');

CREATE TABLE "learning_cover" (
    "id" SERIAL NOT NULL,
    "media_type" VARCHAR(40) NOT NULL,
    "content" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "learning_cover_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "learning_series" (
    "id" SERIAL NOT NULL,
    "tvmaze_id" INTEGER NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "premiered" DATE,
    "ended" DATE,
    "network" VARCHAR(120),
    "tvmaze_url" VARCHAR(300),
    "status" "learning_status" NOT NULL DEFAULT 'want',
    "cover_id" INTEGER,
    "refreshed_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "learning_series_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "learning_episode" (
    "id" SERIAL NOT NULL,
    "series_id" INTEGER NOT NULL,
    "tvmaze_id" INTEGER NOT NULL,
    "season" SMALLINT NOT NULL,
    "number" SMALLINT NOT NULL,
    "title" VARCHAR(300) NOT NULL,
    "air_date" DATE,

    CONSTRAINT "learning_episode_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "learning_viewing" (
    "id" SERIAL NOT NULL,
    "episode_id" INTEGER NOT NULL,
    "log_day" DATE NOT NULL,
    "audio_language" "learning_language" NOT NULL,
    "subtitles" "learning_subtitles" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "learning_viewing_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "learning_book" (
    "id" SERIAL NOT NULL,
    "open_library_work_key" VARCHAR(20),
    "open_library_edition_key" VARCHAR(20),
    "title" VARCHAR(200) NOT NULL,
    "authors" TEXT[],
    "language" "learning_language" NOT NULL,
    "page_count" INTEGER,
    "status" "learning_status" NOT NULL DEFAULT 'want',
    "finished_on" DATE,
    "cover_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "learning_book_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "learning_reading_progress" (
    "book_id" INTEGER NOT NULL,
    "log_day" DATE NOT NULL,
    "page" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "learning_reading_progress_pkey" PRIMARY KEY ("book_id","log_day")
);

CREATE UNIQUE INDEX "learning_series_tvmaze_id_key" ON "learning_series"("tvmaze_id");

CREATE UNIQUE INDEX "learning_series_cover_id_key" ON "learning_series"("cover_id");

CREATE UNIQUE INDEX "learning_episode_tvmaze_id_key" ON "learning_episode"("tvmaze_id");

CREATE INDEX "learning_episode_series_id_season_number_idx" ON "learning_episode"("series_id", "season", "number");

CREATE INDEX "learning_viewing_episode_id_idx" ON "learning_viewing"("episode_id");

CREATE INDEX "learning_viewing_log_day_idx" ON "learning_viewing"("log_day");

CREATE UNIQUE INDEX "learning_book_cover_id_key" ON "learning_book"("cover_id");

ALTER TABLE "learning_series" ADD CONSTRAINT "learning_series_cover_id_fkey" FOREIGN KEY ("cover_id") REFERENCES "learning_cover"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "learning_episode" ADD CONSTRAINT "learning_episode_series_id_fkey" FOREIGN KEY ("series_id") REFERENCES "learning_series"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "learning_viewing" ADD CONSTRAINT "learning_viewing_episode_id_fkey" FOREIGN KEY ("episode_id") REFERENCES "learning_episode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "learning_book" ADD CONSTRAINT "learning_book_cover_id_fkey" FOREIGN KEY ("cover_id") REFERENCES "learning_cover"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "learning_reading_progress" ADD CONSTRAINT "learning_reading_progress_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "learning_book"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "learning_series" ADD CONSTRAINT "learning_series_name_not_blank" CHECK (char_length(btrim("name")) >= 1);

ALTER TABLE "learning_episode" ADD CONSTRAINT "learning_episode_position_range" CHECK ("season" >= 0 AND "number" >= 1);

ALTER TABLE "learning_book" ADD CONSTRAINT "learning_book_title_not_blank" CHECK (char_length(btrim("title")) >= 1);

ALTER TABLE "learning_book" ADD CONSTRAINT "learning_book_page_count_range" CHECK ("page_count" IS NULL OR "page_count" >= 1);

ALTER TABLE "learning_reading_progress" ADD CONSTRAINT "learning_reading_progress_page_range" CHECK ("page" >= 1);
