import {
  SCORE_MAX,
  type CalendarDateText,
  type DayResponse,
  type GymDayResponse,
  type LearningDayResponse,
  type Video,
} from "@lifeos/contracts";
import { toLocalDate } from "../../../data";
import type { Wording } from "../../../style";
import type { MarkerArea } from "../../../ui";
import type { EntrySection } from "../../daily-entry/EntryPanel";
import { learningDayParts } from "../../learning/library-view";
import { drinksTexts, workoutsTexts, type LogTexts } from "../day-log-texts";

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

const ROW_PLACES: Readonly<
  Record<LoggedRowKey, Pick<RowKind, "area" | "section">>
> = {
  drinks: { area: "drinks", section: "drinks" },
  workout: { area: "gym", section: "gym" },
  learning: { area: "learning", section: "learning" },
  mood: { area: "neutral", section: "scores" },
  energy: { area: "neutral", section: "scores" },
};

function kindOf(key: LoggedRowKey, wording: Wording): RowKind {
  const words = wording.messages.today.logged;
  const { name, log } = words.rows[key];
  return { key, name, logLabel: log, ...ROW_PLACES[key] };
}

export function loggedTitle(
  day: CalendarDateText,
  today: CalendarDateText | undefined,
  wording: Wording,
): string {
  const { formatDate } = wording.formats;
  const words = wording.messages.today.logged;
  return today === undefined || day === today
    ? words.title
    : words.titleOn(formatDate(toLocalDate(day)));
}

function textRow(
  key: LoggedRowKey,
  texts: LogTexts | null,
  wording: Wording,
): LoggedRow {
  const kind = kindOf(key, wording);
  if (texts === null) {
    return { ...kind, state: "empty" };
  }
  return texts.detail === undefined
    ? { ...kind, state: "text", value: texts.value }
    : { ...kind, state: "text", value: texts.value, detail: texts.detail };
}

function scoreRow(
  key: LoggedRowKey,
  score: number | null,
  wording: Wording,
): LoggedRow {
  const kind = kindOf(key, wording);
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
  wording: Wording,
): LogTexts | null {
  const { formatVideoCount } = wording.formats;
  const [value, ...rest] = [
    ...(learning === undefined
      ? []
      : learningDayParts(learning.totals, wording, true)),
    ...(videoCount === 0 ? [] : [formatVideoCount(videoCount)]),
  ];
  if (value === undefined) {
    return null;
  }
  return rest.length === 0
    ? { value }
    : { value, detail: rest.join(SEPARATOR) };
}

export function loggedView(
  { day, today, learning, gym, videos }: LoggedSources,
  wording: Wording,
): LoggedView {
  const words = wording.messages.today.logged;
  if (day === undefined) {
    return { state: "loading", title: words.title };
  }
  const title = loggedTitle(day.date, today, wording);
  const videoCount = (videos ?? []).filter(
    (video) => video.day === day.date,
  ).length;
  const rows = [
    textRow("drinks", drinksTexts(day, wording), wording),
    textRow(
      "workout",
      workoutsTexts(gym?.date === day.date ? gym : undefined, wording),
      wording,
    ),
    textRow(
      "learning",
      learningTextsWithVideos(
        learning?.date === day.date ? learning : undefined,
        videoCount,
        wording,
      ),
      wording,
    ),
    scoreRow("mood", day.mood, wording),
    scoreRow("energy", day.energy, wording),
  ];
  return rows.every((row) => row.state === "empty")
    ? { state: "empty", title, section: ROW_PLACES.drinks.section }
    : { state: "listed", title, rows };
}
