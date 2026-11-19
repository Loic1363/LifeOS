CREATE TABLE "files_lock" (
    "id" SMALLINT NOT NULL,
    "password_hash" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "files_lock_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "files_session" (
    "id" SERIAL NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "files_session_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "files_lock_failure" (
    "client_address" VARCHAR(64) NOT NULL,
    "failures" INTEGER NOT NULL,
    "locked_until" TIMESTAMPTZ(3),
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "files_lock_failure_pkey" PRIMARY KEY ("client_address")
);

CREATE UNIQUE INDEX "files_session_token_hash_key" ON "files_session"("token_hash");

ALTER TABLE "files_lock" ADD CONSTRAINT "files_lock_single_row" CHECK ("id" = 1);

ALTER TABLE "files_lock_failure" ADD CONSTRAINT "files_lock_failure_failures_positive" CHECK ("failures" >= 1);

INSERT INTO "files_lock" ("id", "password_hash", "updated_at") VALUES (1, NULL, CURRENT_TIMESTAMP);
