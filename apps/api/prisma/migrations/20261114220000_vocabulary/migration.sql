CREATE TYPE "learning_part_of_speech" AS ENUM ('noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition', 'conjunction', 'determiner', 'interjection', 'phrase', 'other');

CREATE TYPE "learning_sense_source" AS ENUM ('dictionary', 'own');

CREATE TABLE "learning_word_audio" (
    "id" SERIAL NOT NULL,
    "media_type" VARCHAR(40) NOT NULL,
    "content" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "learning_word_audio_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "learning_word" (
    "id" SERIAL NOT NULL,
    "term" VARCHAR(120) NOT NULL,
    "normalized_term" VARCHAR(120) NOT NULL,
    "phonetic" VARCHAR(120),
    "source_url" VARCHAR(300),
    "audio_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "learning_word_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "learning_sense" (
    "id" SERIAL NOT NULL,
    "word_id" INTEGER NOT NULL,
    "part_of_speech" "learning_part_of_speech" NOT NULL,
    "definition" VARCHAR(1000),
    "translation" VARCHAR(300),
    "example" VARCHAR(500),
    "source" "learning_sense_source" NOT NULL,
    "own_note" VARCHAR(1000),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "learning_sense_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "learning_sighting" (
    "id" SERIAL NOT NULL,
    "sense_id" INTEGER NOT NULL,
    "episode_id" INTEGER,
    "book_id" INTEGER,
    "page" INTEGER,
    "log_day" DATE NOT NULL,
    "line" VARCHAR(500),
    "context_note" VARCHAR(1000),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "learning_sighting_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "learning_word_normalized_term_key" ON "learning_word"("normalized_term");

CREATE UNIQUE INDEX "learning_word_audio_id_key" ON "learning_word"("audio_id");

CREATE INDEX "learning_sense_word_id_idx" ON "learning_sense"("word_id");

CREATE INDEX "learning_sighting_sense_id_idx" ON "learning_sighting"("sense_id");

CREATE INDEX "learning_sighting_episode_id_idx" ON "learning_sighting"("episode_id");

CREATE INDEX "learning_sighting_book_id_idx" ON "learning_sighting"("book_id");

ALTER TABLE "learning_word" ADD CONSTRAINT "learning_word_audio_id_fkey" FOREIGN KEY ("audio_id") REFERENCES "learning_word_audio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "learning_sense" ADD CONSTRAINT "learning_sense_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "learning_word"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "learning_sighting" ADD CONSTRAINT "learning_sighting_sense_id_fkey" FOREIGN KEY ("sense_id") REFERENCES "learning_sense"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "learning_sighting" ADD CONSTRAINT "learning_sighting_episode_id_fkey" FOREIGN KEY ("episode_id") REFERENCES "learning_episode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "learning_sighting" ADD CONSTRAINT "learning_sighting_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "learning_book"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "learning_word" ADD CONSTRAINT "learning_word_term_not_blank" CHECK (char_length(btrim("term")) >= 1 AND char_length(btrim("normalized_term")) >= 1);

ALTER TABLE "learning_sense" ADD CONSTRAINT "learning_sense_dictionary_definition" CHECK ("source" = 'own' OR "definition" IS NOT NULL);

ALTER TABLE "learning_sense" ADD CONSTRAINT "learning_sense_meaning" CHECK ("translation" IS NOT NULL OR "own_note" IS NOT NULL);

ALTER TABLE "learning_sighting" ADD CONSTRAINT "learning_sighting_one_place" CHECK (("episode_id" IS NULL) <> ("book_id" IS NULL));

ALTER TABLE "learning_sighting" ADD CONSTRAINT "learning_sighting_page_of_book" CHECK ("page" IS NULL OR ("book_id" IS NOT NULL AND "page" >= 1));
