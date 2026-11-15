import {
  DRINK_TYPES,
  SCORE_MAX,
  type DayResponse,
  type DrinkType,
  type GarminActivity,
  type GarminDay,
  type GymDayResponse,
  type LearningDayResponse,
} from "@lifeos/contracts";
import {
  formatCups,
  formatDistance,
  formatDuration,
  formatGymDay,
  formatHeartRate,
  formatOutingLine,
  formatPace,
  formatScore,
  formatSteps,
  formatVolume,
  formatWeight,
  type AreaName,
} from "../../style";
import { areaLabels } from "../../ui";
import type { EntrySection } from "../daily-entry/EntryPanel";
import { learningDaySummary } from "../learning/library-view";

export const NOT_LOGGED = "Not logged";
export const NO_GARMIN_DATA = "No Garmin data";

export interface GarminDayRecords {
  readonly day: GarminDay | undefined;
  readonly runs: readonly GarminActivity[] | undefined;
}

export interface DayCard {
  readonly id: string;
  readonly area?: AreaName;
  readonly title: string;
  readonly lines: readonly string[];
  readonly empty?: string;
  readonly section?: EntrySection;
  readonly openLabel?: string;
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

function bodyCard(day: DayResponse): DayCard {
  const card = {
    id: "body",
    area: "body",
    section: "body",
    openLabel: "Log body",
  } as const;
  return day.weightKg === null
    ? { ...card, title: areaLabels.body, lines: [], empty: NOT_LOGGED }
    : { ...card, title: "Weight", lines: [formatWeight(day.weightKg)] };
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

function alcoholicDrinkLines(day: DayResponse): readonly string[] {
  return ALCOHOLIC_DRINK_TYPES.flatMap((type) => {
    const count = day.totals.alcoholicDrinksByType[type];
    if (count === 0) {
      return [];
    }
    const noun = ALCOHOLIC_DRINK_NOUNS[type];
    return [
      `${String(count)} ${count === 1 ? noun.one : noun.several} · ${formatVolume(day.totals.volumeMlByType[type])}`,
    ];
  });
}

function softDrinkLines(day: DayResponse): readonly string[] {
  return SOFT_DRINK_TYPES.flatMap((type) => {
    const total = softDrinkTotal(day, type);
    return total === null ? [] : [`${SOFT_DRINK_LABELS[type]} ${total}`];
  });
}

function drinksCard(day: DayResponse): DayCard {
  const card = {
    id: "drinks",
    area: "drinks",
    title: areaLabels.drinks,
    section: "drinks",
    openLabel: "Log drinks",
  } as const;
  const lines = [...alcoholicDrinkLines(day), ...softDrinkLines(day)];
  return lines.length === 0
    ? { ...card, lines, empty: NOT_LOGGED }
    : { ...card, lines };
}

export const NO_OUTING = "No outing";

function socialCard(day: DayResponse): DayCard {
  return {
    id: "social",
    area: "social",
    title: areaLabels.social,
    section: "outings",
    openLabel: "Log outings",
    lines:
      day.outings.length === 0
        ? [NO_OUTING]
        : day.outings.map(formatOutingLine),
  };
}

function learningCard(learning: LearningDayResponse | undefined): DayCard {
  const card = {
    id: "learning",
    area: "learning",
    title: areaLabels.learning,
    section: "learning",
    openLabel: "Log learning",
  } as const;
  const summary =
    learning === undefined ? "" : learningDaySummary(learning.totals, true);
  return summary === ""
    ? { ...card, lines: [], empty: NOT_LOGGED }
    : { ...card, lines: [summary] };
}

function gymCard(gym: GymDayResponse | undefined): DayCard {
  return {
    id: "gym",
    area: "gym",
    title: areaLabels.gym,
    section: "gym",
    openLabel: "Log workout",
    lines: [
      formatGymDay({
        exercises: gym?.summary.exercises ?? 0,
        sets: gym?.summary.sets ?? 0,
        workouts: gym?.summary.workouts ?? 0,
      }),
    ],
  };
}

function scoresCard(day: DayResponse): DayCard {
  const card = {
    id: "scores",
    title: "Mood and energy",
    section: "scores",
    openLabel: "Log mood and energy",
  } as const;
  const scores = [
    ...(day.mood === null ? [] : [`Mood ${formatScore(day.mood, SCORE_MAX)}`]),
    ...(day.energy === null
      ? []
      : [`Energy ${formatScore(day.energy, SCORE_MAX)}`]),
  ];
  return scores.length === 0
    ? { ...card, lines: [], empty: NOT_LOGGED }
    : { ...card, lines: [scores.join(" · ")] };
}

function sleepCard({ day }: GarminDayRecords): DayCard {
  const card = { id: "sleep", area: "sleep", title: areaLabels.sleep } as const;
  const night = day?.sleep ?? null;
  const parts = [
    ...(night?.score === null || night?.score === undefined
      ? []
      : [`Score ${String(night.score)}`]),
    ...(night?.totalSeconds === null || night?.totalSeconds === undefined
      ? []
      : [formatDuration(night.totalSeconds)]),
  ];
  return parts.length === 0
    ? { ...card, lines: [], empty: NO_GARMIN_DATA }
    : { ...card, lines: [parts.join(" · ")] };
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
    ? `${distance} · ${formatPace(seconds / (timedDistanceM / 1000))}`
    : distance;
}

function activityCard({ day, runs }: GarminDayRecords): DayCard {
  const card = { id: "activity", area: "activity" } as const;
  if (runs !== undefined && runs.length > 0) {
    const steps = day?.steps ?? null;
    return {
      ...card,
      title: runs.length === 1 ? "Run" : `${String(runs.length)} runs`,
      lines: [
        runSummary(runs),
        ...(steps === null ? [] : [formatSteps(steps)]),
      ],
    };
  }
  const steps = day?.steps ?? null;
  return steps === null
    ? { ...card, title: areaLabels.activity, lines: [], empty: NO_GARMIN_DATA }
    : { ...card, title: areaLabels.activity, lines: [formatSteps(steps)] };
}

function heartCard({ day }: GarminDayRecords): DayCard {
  const card = { id: "heart", area: "heart", title: areaLabels.heart } as const;
  const resting = day?.restingHeartRate ?? null;
  return resting === null
    ? { ...card, lines: [], empty: NO_GARMIN_DATA }
    : { ...card, lines: [`Resting ${formatHeartRate(resting)}`] };
}

const NO_GARMIN_RECORDS: GarminDayRecords = { day: undefined, runs: undefined };

export function dayCards(
  day: DayResponse,
  garmin: GarminDayRecords = NO_GARMIN_RECORDS,
  learning?: LearningDayResponse,
  gym?: GymDayResponse,
): readonly DayCard[] {
  return [
    bodyCard(day),
    sleepCard(garmin),
    activityCard(garmin),
    heartCard(garmin),
    drinksCard(day),
    socialCard(day),
    learningCard(learning),
    gymCard(gym),
    scoresCard(day),
  ];
}
