CREATE TABLE "learning_video" (
    "id" SERIAL NOT NULL,
    "youtube_id" VARCHAR(11) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "channel" VARCHAR(120) NOT NULL,
    "channel_id" VARCHAR(40),
    "duration_seconds" INTEGER NOT NULL,
    "thumbnail_url" VARCHAR(300) NOT NULL,
    "log_day" DATE NOT NULL,

    CONSTRAINT "learning_video_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "learning_video_youtube_id_idx" ON "learning_video"("youtube_id");

CREATE INDEX "learning_video_log_day_idx" ON "learning_video"("log_day");

ALTER TABLE "learning_sighting" ADD COLUMN "video_id" INTEGER;

CREATE INDEX "learning_sighting_video_id_idx" ON "learning_sighting"("video_id");

ALTER TABLE "learning_sighting" ADD CONSTRAINT "learning_sighting_video_id_fkey" FOREIGN KEY ("video_id") REFERENCES "learning_video"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "goals" ADD COLUMN "weekly_english_hours" DECIMAL(4,1);


ALTER TABLE "learning_video" ADD CONSTRAINT "learning_video_youtube_id_shape" CHECK ("youtube_id" ~ '^[A-Za-z0-9_-]{11}$');

ALTER TABLE "learning_video" ADD CONSTRAINT "learning_video_texts_not_blank" CHECK (char_length(btrim("title")) >= 1 AND char_length(btrim("channel")) >= 1);

ALTER TABLE "learning_video" ADD CONSTRAINT "learning_video_channel_id_shape" CHECK ("channel_id" IS NULL OR "channel_id" ~ '^[A-Za-z0-9_-]{1,40}$');

ALTER TABLE "learning_video" ADD CONSTRAINT "learning_video_duration_range" CHECK ("duration_seconds" >= 1 AND "duration_seconds" <= 86400);

ALTER TABLE "learning_video" ADD CONSTRAINT "learning_video_thumbnail_host" CHECK (left("thumbnail_url", 20) = 'https://i.ytimg.com/');

ALTER TABLE "learning_sighting" DROP CONSTRAINT "learning_sighting_one_place";

ALTER TABLE "learning_sighting" ADD CONSTRAINT "learning_sighting_one_place" CHECK (num_nonnulls("episode_id", "book_id", "video_id") = 1);

ALTER TABLE "goals" ADD CONSTRAINT "goals_weekly_english_hours_range" CHECK ("weekly_english_hours" IS NULL OR ("weekly_english_hours" >= 0.5 AND "weekly_english_hours" <= 100));
