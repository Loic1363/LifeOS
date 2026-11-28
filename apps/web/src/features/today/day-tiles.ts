import {
  DRINK_TYPES,
  SCORE_MAX,
  type DayResponse,
  type DrinkType,
  type GarminActivity,
  type GarminDay,
  type GymDayResponse,
  type GymWorkout,
  type LearningDayResponse,
  type Outing,
} from "@lifeos/contracts";
import { minuteOfDay, minuteOfLogDay, timeOfMinute } from "../../data";
import {
  formatCompany,
  formatCups,
  formatDistance,
  formatDuration,
  formatHeartRate,
  formatHeartRateRange,
  formatOutingCount,
  formatPace,
  formatScore,
  formatSetCount,
  formatSteps,
  formatTimeSpan,
  formatVolume,
  formatWeight,
  formatWorkoutCount,
  formatWorkoutDuration,
  NO_WORKOUT,
  type AreaName,
} from "../../style";
import { areaLabels } from "../../ui";
import type { EntrySection } from "../daily-entry/EntryPanel";
import { learningDayParts } from "../learning/library-view";

export const NOT_LOGGED = "Not logged";
export const NO_GARMIN_DATA = "No Garmin data";
export const NO_OUTING = "No outing";
export const NO_ALCOHOL = "No alcohol";
export const LOWEST_AND_HIGHEST = "lowest and highest";
export const UNNAMED_WORKOUT = "Workout";

const SEPARATOR = " · ";
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_DAY = 1440;
const LOCAL_TIME_START = 11;
const LOCAL_TIME_END = 16;

export type DayRowArrangement = "row" | "grid" | "pairs";

export interface GarminDayRecords {
  readonly day: GarminDay | undefined;
  readonly runs: readonly GarminActivity[] | undefined;
}

export type TileTarget =
  | { readonly kind: "section"; readonly section: EntrySection }
  | { readonly kind: "area"; readonly area: AreaName };

export interface DayTileView {
  readonly id: string;
  readonly area?: AreaName;
  readonly title: string;
  readonly value?: string;
  readonly detail?: string;
  readonly empty?: string;
  readonly opens: TileTarget;
  readonly openLabel: string;
  readonly acrossColumns?: boolean;
  readonly singleLines?: boolean;
  readonly fullText?: string;
}

type AlcoholicDrinkType = keyof DayResponse["totals"]["alcoholicDrinksByType"];

type SoftDrinkType = Exclude<DrinkType, AlcoholicDrinkType>;

interface DrinkNoun {
  readonly one: string;
  readonly several: string;
}

const ALCOHOLIC_DRINK_NOUNS: Readonly<Record<AlcoholicDrinkType, DrinkNoun>> = {
  beer: { one: "beer", several: "beers" },
  wine: { one: "wine", several: "wines" },
  spirits: { one: "spirit", several: "spirits" },
};

const SOFT_DRINK_LABELS: Readonly<Record<SoftDrinkType, string>> = {
  water: "Water",
  coffee: "Coffee",
  soda: "Soda",
};

function isAlcoholicDrinkType(type: DrinkType): type is AlcoholicDrinkType {
  return type in ALCOHOLIC_DRINK_NOUNS;
}

const ALCOHOLIC_DRINK_TYPES = DRINK_TYPES.filter(isAlcoholicDrinkType);

const SOFT_DRINK_TYPES = DRINK_TYPES.filter(
  (type): type is SoftDrinkType => !isAlcoholicDrinkType(type),
);

function present(parts: readonly (string | null)[]): readonly string[] {
  return parts.filter((part): part is string => part !== null);
}

function joined(parts: readonly (string | null)[]): string | undefined {
  const kept = present(parts);
  return kept.length === 0 ? undefined : kept.join(SEPARATOR);
}

function withDetail(detail: string | undefined): { detail?: string } {
  return detail === undefined ? {} : { detail };
}

function opensSection(section: EntrySection): TileTarget {
  return { kind: "section", section };
}

function opensArea(area: AreaName): TileTarget {
  return { kind: "area", area };
}

function openAreaLabel(area: AreaName): string {
  return `Open ${areaLabels[area]}`;
}

export const ESTIMATED_WEIGHT = "Estimated";

function weightTile(day: DayResponse): DayTileView {
  const tile = {
    id: "body",
    area: "body",
    title: "Weight",
    opens: opensSection("body"),
    openLabel: "Log body",
  } as const;
  if (day.weightKg === null) {
    return { ...tile, empty: NOT_LOGGED };
  }
  return day.weightEstimated
    ? { ...tile, value: formatWeight(day.weightKg), detail: ESTIMATED_WEIGHT }
    : { ...tile, value: formatWeight(day.weightKg) };
}

function timeOfLocal(localDateTime: string): string {
  return localDateTime.slice(LOCAL_TIME_START, LOCAL_TIME_END);
}

function sleepTile({ day }: GarminDayRecords): DayTileView {
  const tile = {
    id: "sleep",
    area: "sleep",
    title: areaLabels.sleep,
    opens: opensArea("sleep"),
    openLabel: openAreaLabel("sleep"),
  } as const;
  const seconds = day?.sleep?.totalSeconds ?? null;
  const bedTime = day?.sleep?.startLocal ?? null;
  const wakeTime = day?.sleep?.endLocal ?? null;
  const duration = seconds === null ? null : formatDuration(seconds);
  const times =
    bedTime === null || wakeTime === null
      ? null
      : formatTimeSpan(timeOfLocal(bedTime), timeOfLocal(wakeTime));
  const [value, detail] = present([duration, times]);
  return value === undefined
    ? { ...tile, empty: NO_GARMIN_DATA }
    : { ...tile, value, ...withDetail(detail) };
}

export function runSummary(runs: readonly GarminActivity[]): string {
  const distanceM = runs.reduce((sum, run) => sum + (run.distanceM ?? 0), 0);
  const timedRuns = runs.filter(
    (run) => run.durationSeconds !== null && (run.distanceM ?? 0) > 0,
  );
  const timedDistanceM = timedRuns.reduce(
    (sum, run) => sum + (run.distanceM ?? 0),
    0,
  );
  const seconds = timedRuns.reduce(
    (sum, run) => sum + (run.durationSeconds ?? 0),
    0,
  );
  const distance = formatDistance(distanceM);
  return timedDistanceM > 0
    ? `${distance}${SEPARATOR}${formatPace(seconds / (timedDistanceM / 1000))}`
    : distance;
}

function runEndMinute(run: GarminActivity): number | null {
  return run.durationSeconds === null
    ? null
    : minuteOfDay(timeOfLocal(run.startLocal)) +
        Math.round(run.durationSeconds / SECONDS_PER_MINUTE);
}

export function runTimes(runs: readonly GarminActivity[]): string | undefined {
  const inOrder = [...runs].sort((left, right) =>
    left.startLocal.localeCompare(right.startLocal),
  );
  const first = inOrder.at(0);
  const last = inOrder.at(-1);
  if (first === undefined || last === undefined) {
    return undefined;
  }
  const start = timeOfLocal(first.startLocal);
  const end = runEndMinute(last);
  return end === null
    ? `from ${start}`
    : formatTimeSpan(start, timeOfMinute(end));
}

function activityTile({ day, runs }: GarminDayRecords): DayTileView {
  const tile = {
    id: "activity",
    area: "activity",
    opens: opensArea("activity"),
    openLabel: openAreaLabel("activity"),
  } as const;
  if (runs !== undefined && runs.length > 0) {
    return {
      ...tile,
      title: runs.length === 1 ? "Run" : `${String(runs.length)} runs`,
      value: runSummary(runs),
      ...withDetail(runTimes(runs)),
    };
  }
  const steps = day?.steps ?? null;
  return steps === null
    ? { ...tile, title: areaLabels.activity, empty: NO_GARMIN_DATA }
    : { ...tile, title: areaLabels.activity, value: formatSteps(steps) };
}

function heartTile({ day }: GarminDayRecords): DayTileView {
  const tile = {
    id: "heart",
    area: "heart",
    title: areaLabels.heart,
    opens: opensArea("heart"),
    openLabel: openAreaLabel("heart"),
  } as const;
  const lowest = day?.minHeartRate ?? null;
  const highest = day?.maxHeartRate ?? null;
  if (lowest !== null && highest !== null) {
    return {
      ...tile,
      value: formatHeartRateRange(lowest, highest),
      detail: LOWEST_AND_HIGHEST,
    };
  }
  const resting = day?.restingHeartRate ?? null;
  return resting === null
    ? { ...tile, empty: NO_GARMIN_DATA }
    : { ...tile, value: `Resting ${formatHeartRate(resting)}` };
}

function alcoholText(day: DayResponse): string | null {
  const { alcoholicDrinksByType, volumeMlByType } = day.totals;
  const types = ALCOHOLIC_DRINK_TYPES.filter(
    (type) => alcoholicDrinksByType[type] > 0,
  );
  if (types.length === 0) {
    return null;
  }
  const counts = types.map((type) => {
    const count = alcoholicDrinksByType[type];
    const noun = ALCOHOLIC_DRINK_NOUNS[type];
    return `${String(count)} ${count === 1 ? noun.one : noun.several}`;
  });
  const volume = types.reduce((sum, type) => sum + volumeMlByType[type], 0);
  return [...counts, formatVolume(volume)].join(SEPARATOR);
}

function softDrinkTotal(day: DayResponse, type: SoftDrinkType): string | null {
  if (type === "coffee") {
    return day.totals.coffeeCups === 0
      ? null
      : formatCups(day.totals.coffeeCups);
  }
  const millilitres = day.totals.volumeMlByType[type];
  return millilitres === 0 ? null : formatVolume(millilitres);
}

function softDrinksText(day: DayResponse): string | undefined {
  const drinks = SOFT_DRINK_TYPES.flatMap((type) => {
    const total = softDrinkTotal(day, type);
    return total === null ? [] : [`${SOFT_DRINK_LABELS[type]} ${total}`];
  });
  return joined(
    drinks.map((drink, index) =>
      index === 0 ? drink : `${drink.charAt(0).toLowerCase()}${drink.slice(1)}`,
    ),
  );
}

function drinksTile(day: DayResponse): DayTileView {
  const tile = {
    id: "drinks",
    area: "drinks",
    title: areaLabels.drinks,
    opens: opensSection("drinks"),
    openLabel: "Log drinks",
  } as const;
  const alcohol = alcoholText(day);
  const softDrinks = softDrinksText(day);
  if (alcohol === null && softDrinks === undefined) {
    return { ...tile, empty: NOT_LOGGED };
  }
  return {
    ...tile,
    value: alcohol ?? NO_ALCOHOL,
    ...withDetail(softDrinks),
  };
}

function outingEndMinute(outing: Outing): number | null {
  if (outing.start === null || outing.end === null) {
    return null;
  }
  const startShift = minuteOfLogDay(outing.start) - minuteOfDay(outing.start);
  return (
    minuteOfDay(outing.end) +
    startShift +
    (outing.endsNextDay ? MINUTES_PER_DAY : 0)
  );
}

function outingTimes(outings: readonly Outing[]): string | null {
  const starts = outings.flatMap((outing) =>
    outing.start === null ? [] : [outing.start],
  );
  const firstStart = starts.reduce<string | null>(
    (first, start) =>
      first === null || minuteOfLogDay(start) < minuteOfLogDay(first)
        ? start
        : first,
    null,
  );
  if (firstStart === null) {
    return null;
  }
  const lastEnd = outings.reduce<number | null>((last, outing) => {
    const end = outingEndMinute(outing);
    return end !== null && (last === null || end > last) ? end : last;
  }, null);
  return lastEnd === null
    ? `from ${firstStart}`
    : formatTimeSpan(firstStart, timeOfMinute(lastEnd));
}

function everyoneOn(outings: readonly Outing[]): readonly string[] {
  return [...new Set(outings.flatMap((outing) => outing.people))];
}

const LOG_OUTINGS = "Log outings";

function socialTile(day: DayResponse): DayTileView {
  const tile = {
    id: "social",
    area: "social",
    title: areaLabels.social,
    opens: opensSection("outings"),
    acrossColumns: true,
  } as const;
  const { outings } = day;
  const [only] = outings;
  if (only === undefined) {
    return { ...tile, value: NO_OUTING, openLabel: LOG_OUTINGS };
  }
  const value =
    outings.length === 1 ? only.description : formatOutingCount(outings.length);
  const detail = joined([
    outingTimes(outings),
    formatCompany(everyoneOn(outings)),
  ]);
  const fullText = joined([value, detail ?? null]) ?? value;
  return {
    ...tile,
    value,
    ...withDetail(detail),
    singleLines: true,
    fullText,
    openLabel: `${LOG_OUTINGS}: ${fullText}`,
  };
}

function learningTile(learning: LearningDayResponse | undefined): DayTileView {
  const tile = {
    id: "learning",
    area: "learning",
    title: areaLabels.learning,
    opens: opensSection("learning"),
    openLabel: "Log learning",
  } as const;
  const [value, detail] =
    learning === undefined ? [] : learningDayParts(learning.totals, true);
  return value === undefined
    ? { ...tile, empty: NOT_LOGGED }
    : { ...tile, value, ...withDetail(detail) };
}

function totalDuration(workouts: readonly GymWorkout[]): string | null {
  const durations = workouts.flatMap((workout) =>
    workout.durationSeconds === null ? [] : [workout.durationSeconds],
  );
  return durations.length === 0
    ? null
    : formatWorkoutDuration(
        durations.reduce((sum, seconds) => sum + seconds, 0),
      );
}

function firstStart(workouts: readonly GymWorkout[]): string | null {
  return workouts.reduce<string | null>(
    (first, { start }) =>
      start !== null &&
      (first === null || minuteOfLogDay(start) < minuteOfLogDay(first))
        ? start
        : first,
    null,
  );
}

function gymTile(gym: GymDayResponse | undefined): DayTileView {
  const tile = {
    id: "gym",
    area: "gym",
    title: areaLabels.gym,
    opens: opensSection("gym"),
    openLabel: "Log workout",
  } as const;
  const workouts = gym?.workouts ?? [];
  const [only] = workouts;
  if (only === undefined) {
    return { ...tile, value: NO_WORKOUT };
  }
  const sets = workouts.reduce((sum, workout) => sum + workout.sets.length, 0);
  return {
    ...tile,
    value:
      workouts.length === 1
        ? (only.routineName ?? UNNAMED_WORKOUT)
        : formatWorkoutCount(workouts.length),
    ...withDetail(
      joined([
        firstStart(workouts),
        formatSetCount(sets),
        totalDuration(workouts),
      ]),
    ),
  };
}

function scoresTile(day: DayResponse): DayTileView {
  const tile = {
    id: "scores",
    title: "Mood and energy",
    opens: opensSection("scores"),
    openLabel: "Log mood and energy",
  } as const;
  const value = joined([
    day.mood === null ? null : `Mood ${formatScore(day.mood, SCORE_MAX)}`,
    day.energy === null ? null : `Energy ${formatScore(day.energy, SCORE_MAX)}`,
  ]);
  return value === undefined
    ? { ...tile, empty: NOT_LOGGED }
    : { ...tile, value };
}

const NO_GARMIN_RECORDS: GarminDayRecords = { day: undefined, runs: undefined };

export function dayTiles(
  day: DayResponse,
  garmin: GarminDayRecords = NO_GARMIN_RECORDS,
  learning?: LearningDayResponse,
  gym?: GymDayResponse,
): readonly DayTileView[] {
  return [
    weightTile(day),
    sleepTile(garmin),
    activityTile(garmin),
    heartTile(garmin),
    drinksTile(day),
    socialTile(day),
    learningTile(learning),
    gymTile(gym),
    scoresTile(day),
  ];
}

function afterItsNeighbour(
  tiles: readonly DayTileView[],
): readonly DayTileView[] {
  return tiles.flatMap((tile, index) => {
    const previous = tiles[index - 1];
    if (tile.acrossColumns === true && index < tiles.length - 1) {
      return [];
    }
    return previous?.acrossColumns === true ? [tile, previous] : [tile];
  });
}

export function arrangedTiles(
  tiles: readonly DayTileView[],
  arrangement: DayRowArrangement,
): readonly DayTileView[] {
  return arrangement === "pairs" ? afterItsNeighbour(tiles) : tiles;
}
