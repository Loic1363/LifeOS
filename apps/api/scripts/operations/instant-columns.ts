export type InstantRule = "as-read" | "rebuilt-from-payload" | "untouched";

export interface InstantColumn {
  readonly table: string;
  readonly column: string;
}

export interface ClassifiedInstantColumn extends InstantColumn {
  readonly rule: InstantRule;
}

type ColumnsByTable = Readonly<Record<string, readonly string[]>>;

const CREATED = "created_at";
const UPDATED = "updated_at";
const BOTH = [CREATED, UPDATED] as const;

const AS_READ: ColumnsByTable = {
  app_settings: BOTH,
  calendar: BOTH,
  calendar_event: BOTH,
  day_log: BOTH,
  drink_time: ["drunk_at"],
  files_lock: BOTH,
  files_lock_failure: ["locked_until", UPDATED],
  files_quick_access: [CREATED],
  files_session: [CREATED, "expires_at"],
  fresh_start: ["performed_at", "backup_created_at"],
  garmin_activity: ["fetched_at", CREATED, UPDATED],
  garmin_daily_summary: ["fetched_at", CREATED, UPDATED],
  garmin_sleep: ["fetched_at", CREATED, UPDATED],
  garmin_sync: ["started_at", "finished_at"],
  goals: BOTH,
  gym_exercise: BOTH,
  gym_routine: BOTH,
  gym_workout: BOTH,
  learning_book: BOTH,
  learning_cover: [CREATED],
  learning_reading_progress: BOTH,
  learning_sense: BOTH,
  learning_series: ["refreshed_at", CREATED, UPDATED],
  learning_sighting: [CREATED],
  learning_viewing: BOTH,
  learning_word: BOTH,
  learning_word_audio: [CREATED],
  milestone_achievement_tier: [CREATED],
  milestone_coin_entry: [CREATED],
  milestone_coin_shown: ["shown_at"],
  milestone_daily_xp: [CREATED],
  milestone_level_up: [CREATED],
  milestone_mission: [CREATED],
  milestone_reward_state: ["history_granted_at"],
  milestone_trait_week: [CREATED],
  person: [CREATED],
  profile: BOTH,
  profile_photo: [CREATED],
  tracking_start: ["reset_at"],
};

const REBUILT_FROM_PAYLOAD: ColumnsByTable = {
  garmin_activity: ["start_utc"],
  garmin_sleep: ["start_utc", "end_utc"],
};

const UNTOUCHED: ColumnsByTable = {
  _prisma_migrations: ["started_at", "finished_at", "rolled_back_at"],
  instant_correction: ["decided_at"],
};

function classified(
  columns: ColumnsByTable,
  rule: InstantRule,
): ClassifiedInstantColumn[] {
  return Object.entries(columns).flatMap(([table, names]) =>
    names.map((column) => ({ table, column, rule })),
  );
}

export function nameOf(column: InstantColumn): string {
  return `${column.table}.${column.column}`;
}

export const INSTANT_COLUMNS: readonly ClassifiedInstantColumn[] = [
  ...classified(AS_READ, "as-read"),
  ...classified(REBUILT_FROM_PAYLOAD, "rebuilt-from-payload"),
  ...classified(UNTOUCHED, "untouched"),
].sort((left, right) => nameOf(left).localeCompare(nameOf(right)));

export const AS_READ_COLUMNS: ColumnsByTable = AS_READ;

export interface InventoryDifference {
  readonly unclassified: readonly string[];
  readonly missing: readonly string[];
}

export function inventoryDifference(
  found: readonly InstantColumn[],
): InventoryDifference {
  const known = new Set(INSTANT_COLUMNS.map(nameOf));
  const present = new Set(found.map(nameOf));
  return {
    unclassified: [...present].filter((name) => !known.has(name)).sort(),
    missing: [...known].filter((name) => !present.has(name)).sort(),
  };
}
