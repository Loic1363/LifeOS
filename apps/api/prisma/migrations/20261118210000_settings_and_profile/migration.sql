CREATE TABLE "app_settings" (
    "id" SMALLINT NOT NULL,
    "theme_id" VARCHAR(40) NOT NULL DEFAULT 'default',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "profile_photo" (
    "id" SERIAL NOT NULL,
    "media_type" VARCHAR(40) NOT NULL,
    "content" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profile_photo_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "profile" (
    "id" SMALLINT NOT NULL,
    "display_name" VARCHAR(40) NOT NULL,
    "birth_date" DATE,
    "height_cm" SMALLINT,
    "photo_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "profile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "profile_photo_id_key" ON "profile"("photo_id");

ALTER TABLE "profile" ADD CONSTRAINT "profile_photo_id_fkey" FOREIGN KEY ("photo_id") REFERENCES "profile_photo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "app_settings" ADD CONSTRAINT "app_settings_single_row" CHECK ("id" = 1);

ALTER TABLE "profile" ADD CONSTRAINT "profile_single_row" CHECK ("id" = 1);

ALTER TABLE "profile" ADD CONSTRAINT "profile_height_cm_range" CHECK ("height_cm" IS NULL OR ("height_cm" >= 50 AND "height_cm" <= 260));

INSERT INTO "app_settings" ("id", "theme_id", "updated_at") VALUES (1, 'default', CURRENT_TIMESTAMP);

INSERT INTO "profile" ("id", "display_name", "updated_at") VALUES (1, 'Loïc', CURRENT_TIMESTAMP);
