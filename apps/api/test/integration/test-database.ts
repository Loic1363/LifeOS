import { createPrismaClient } from "../../src/infrastructure/database/create-prisma-client.js";
import type { PrismaClient } from "../../src/infrastructure/database/generated/prisma/client.js";
import { requireTestDatabaseUrl } from "./test-database-url.js";

export function testDatabaseUrl(): string {
  return requireTestDatabaseUrl(process.env["DATABASE_URL"]);
}

export function createTestPrismaClient(): PrismaClient {
  return createPrismaClient(testDatabaseUrl());
}

export async function truncateAll(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "plan_occurrence", "plan", "milestone_coin_shown", "milestone_coin_entry", "milestone_mission", "milestone_level_up", "milestone_achievement_tier", "milestone_trait_week", "milestone_daily_xp", "gym_set", "gym_workout", "gym_routine_exercise", "gym_routine", "learning_sighting", "learning_sense", "learning_word", "learning_word_audio", "learning_viewing", "learning_video", "learning_episode", "learning_series", "learning_reading_progress", "learning_book", "learning_cover", "outing_person", "outing", "person", "drink_time", "drink_serving", "day_log", "goals", "garmin_daily_summary", "garmin_sleep", "garmin_activity", "garmin_sync", "calendar_event", "calendar", "app_settings", "profile", "profile_photo", "files_lock", "files_session", "files_lock_failure", "files_quick_access", "statistics_chart", "fresh_start" RESTART IDENTITY',
  );
  await prisma.$executeRawUnsafe(
    'DELETE FROM "gym_exercise" WHERE "built_in_key" IS NULL',
  );
  await prisma.$executeRawUnsafe(
    'UPDATE "tracking_start" SET "start_date" = NULL, "reset_at" = NULL',
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "app_settings" ("id", "theme_id", "updated_at") VALUES (1, 'default', CURRENT_TIMESTAMP)`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "profile" ("id", "display_name", "updated_at") VALUES (1, 'Loïc', CURRENT_TIMESTAMP)`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "files_lock" ("id", "password_hash", "updated_at") VALUES (1, NULL, CURRENT_TIMESTAMP)`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "calendar" ("name", "color", "visible", "position", "is_default", "updated_at") VALUES ('My calendar', 'sleep', true, 0, true, CURRENT_TIMESTAMP)`,
  );
}
