CREATE TABLE "files_quick_access" (
    "id" SERIAL NOT NULL,
    "path" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "files_quick_access_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "files_quick_access_path_key" ON "files_quick_access" (md5(lower("path")));

ALTER TABLE "files_quick_access" ADD CONSTRAINT "files_quick_access_path_not_empty" CHECK ("path" <> '');

ALTER TABLE "files_quick_access" ADD CONSTRAINT "files_quick_access_position_not_negative" CHECK ("position" >= 0);
