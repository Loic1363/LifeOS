import type { ResetCategory } from "../../domain/fresh-start/reset-categories.js";

export type TableFate =
  | { readonly kind: "kept" }
  | { readonly kind: "emptied"; readonly category: ResetCategory }
  | { readonly kind: "restarted"; readonly category: ResetCategory }
  | { readonly kind: "mixed" }
  | { readonly kind: "written" };

const KEPT: TableFate = { kind: "kept" };

function emptiedBy(category: ResetCategory): TableFate {
  return { kind: "emptied", category };
}

export const TABLE_FATES: Readonly<Record<string, TableFate>> = {
  _prisma_migrations: KEPT,
  app_settings: KEPT,
  calendar: KEPT,
  calendar_event: KEPT,
  day_log: { kind: "mixed" },
  drink_serving: emptiedBy("drinks"),
  drink_time: emptiedBy("drinks"),
  files_lock: KEPT,
  files_lock_failure: KEPT,
  files_quick_access: KEPT,
  files_session: KEPT,
  fresh_start: { kind: "written" },
  garmin_activity: KEPT,
  garmin_daily_summary: KEPT,
  garmin_sleep: KEPT,
  garmin_sync: KEPT,
  goals: KEPT,
  gym_exercise: KEPT,
  gym_routine: KEPT,
  gym_routine_exercise: KEPT,
  gym_set: emptiedBy("gym"),
  gym_workout: emptiedBy("gym"),
  instant_correction: KEPT,
  learning_book: KEPT,
  learning_cover: KEPT,
  learning_episode: KEPT,
  learning_reading_progress: KEPT,
  learning_sense: KEPT,
  learning_series: KEPT,
  learning_sighting: KEPT,
  learning_video: KEPT,
  learning_viewing: KEPT,
  learning_word: KEPT,
  learning_word_audio: KEPT,
  milestone_achievement_tier: emptiedBy("milestones"),
  milestone_coin_entry: emptiedBy("milestones"),
  milestone_coin_shown: emptiedBy("milestones"),
  milestone_daily_xp: emptiedBy("milestones"),
  milestone_level_up: emptiedBy("milestones"),
  milestone_mission: emptiedBy("milestones"),
  milestone_reward_state: { kind: "restarted", category: "milestones" },
  milestone_trait_week: emptiedBy("milestones"),
  outing: emptiedBy("outings"),
  outing_person: emptiedBy("outings"),
  person: KEPT,
  plan: KEPT,
  plan_occurrence: emptiedBy("plans"),
  profile: KEPT,
  profile_photo: KEPT,
  statistics_chart: KEPT,
  tracking_start: { kind: "written" },
};

export function tablesWithFate(kind: TableFate["kind"]): readonly string[] {
  return Object.entries(TABLE_FATES)
    .filter(([, fate]) => fate.kind === kind)
    .map(([table]) => table);
}

export function tablesEmptiedBy(category: ResetCategory): readonly string[] {
  return Object.entries(TABLE_FATES)
    .filter(([, fate]) => fate.kind === "emptied" && fate.category === category)
    .map(([table]) => table);
}
