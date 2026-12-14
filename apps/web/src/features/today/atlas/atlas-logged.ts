import {
  SCORE_MAX,
  type CalendarDateText,
  type DayResponse,
  type GymDayResponse,
  type LearningDayResponse,
  type Video,
} from "@lifeos/contracts";
import { toLocalDate } from "../../../data";
import { formatDate, formatVideoCount } from "../../../style";
import type { MarkerArea } from "../../../ui";
import type { EntrySection } from "../../daily-entry/EntryPanel";
import { learningDayParts } from "../../learning/library-view";
import { drinksTexts, workoutsTexts, type LogTexts } from "../day-log-texts";

export const LOGGED_TODAY = "Logged today";
export const NOT_LOGGED = "Not logged";
export const NOTHING_LOGGED = "Nothing logged yet";
export const EDIT = "Edit";
export const LOG = "Log";

const SEPARATOR = " · ";

export type LoggedRowKey =
  "drinks" | "workout" | "learning" | "mood" | "energy";

export type LoggedRow =
  | {
      readonly key: LoggedRowKey;
      readonly name: string;
      readonly area: MarkerArea;
      readonly section: EntrySection;
      readonly logLabel: string;
      readonly state: "text";
      readonly value: string;
      readonly detail?: string;
    }
  | {
      readonly key: LoggedRowKey;
      readonly name: string;
      readonly area: MarkerArea;
      readonly section: EntrySection;
      readonly logLabel: string;
      readonly state: "score";
      readonly score: number;
      readonly scoreText: string;
    }
  | {
      readonly key: LoggedRowKey;
      readonly name: string;
      readonly area: MarkerArea;
      readonly section: EntrySection;
      readonly logLabel: string;
      readonly state: "empty";
    };

export type LoggedView =
  | { readonly state: "loading"; readonly title: string }
  | {
      readonly state: "empty";
      readonly title: string;
      readonly section: EntrySection;
    }
  | {
      readonly state: "listed";
      readonly title: string;
      readonly rows: readonly LoggedRow[];
    };

export interface LoggedSources {
  readonly day: DayResponse | undefined;
  readonly today: CalendarDateText | undefined;
  readonly learning: LearningDayResponse | undefined;
  readonly gym: GymDayResponse | undefined;
  readonly videos: readonly Video[] | undefined;
}

interface RowKind {
  readonly key: LoggedRowKey;
  readonly name: string;
  readonly area: MarkerArea;
  readonly section: EntrySection;
  readonly logLabel: string;
}

const DRINKS: RowKind = {
  key: "drinks",
  name: "Drinks",
  area: "drinks",
  section: "drinks",
  logLabel: "Log drinks",
};

const WORKOUT: RowKind = {
  key: "workout",
  name: "Workout",
  area: "gym",
  section: "gym",
  logLabel: "Log a workout",
};

const LEARNING: RowKind = {
  key: "learning",
  name: "Learning",
  area: "learning",
  section: "learning",
  logLabel: "Log learning",
};

const MOOD: RowKind = {
  key: "mood",
  name: "Mood",
  area: "neutral",
  section: "scores",
  logLabel: "Log mood",
};

const ENERGY: RowKind = {
  key: "energy",
  name: "Energy",
  area: "neutral",
  section: "scores",
  logLabel: "Log energy",
};

export function loggedTitle(
  day: CalendarDateText,
  today: CalendarDateText | undefined,
): string {
  return today === undefined || day === today
    ? LOGGED_TODAY
    : `Logged on ${formatDate(toLocalDate(day))}`;
}

function textRow(kind: RowKind, texts: LogTexts | null): LoggedRow {
  if (texts === null) {
    return { ...kind, state: "empty" };
  }
  return texts.detail === undefined
    ? { ...kind, state: "text", value: texts.value }
    : { ...kind, state: "text", value: texts.value, detail: texts.detail };
}

function scoreRow(kind: RowKind, score: number | null): LoggedRow {
  return score === null
    ? { ...kind, state: "empty" }
    : {
        ...kind,
        state: "score",
        score,
        scoreText: `${String(score)} / ${String(SCORE_MAX)}`,
      };
}

export function learningTextsWithVideos(
  learning: LearningDayResponse | undefined,
  videoCount: number,
): LogTexts | null {
  const [value, ...rest] = [
    ...(learning === undefined ? [] : learningDayParts(learning.totals, true)),
    ...(videoCount === 0 ? [] : [formatVideoCount(videoCount)]),
  ];
  if (value === undefined) {
    return null;
  }
  return rest.length === 0
    ? { value }
    : { value, detail: rest.join(SEPARATOR) };
}

export function loggedView({
  day,
  today,
  learning,
  gym,
  videos,
}: LoggedSources): LoggedView {
  if (day === undefined) {
    return { state: "loading", title: LOGGED_TODAY };
  }
  const title = loggedTitle(day.date, today);
  const videoCount = (videos ?? []).filter(
    (video) => video.day === day.date,
  ).length;
  const rows = [
    textRow(DRINKS, drinksTexts(day)),
    textRow(WORKOUT, workoutsTexts(gym?.date === day.date ? gym : undefined)),
    textRow(
      LEARNING,
      learningTextsWithVideos(
        learning?.date === day.date ? learning : undefined,
        videoCount,
      ),
    ),
    scoreRow(MOOD, day.mood),
    scoreRow(ENERGY, day.energy),
  ];
  return rows.every((row) => row.state === "empty")
    ? { state: "empty", title, section: DRINKS.section }
    : { state: "listed", title, rows };
}
