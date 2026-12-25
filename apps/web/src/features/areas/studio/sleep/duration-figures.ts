import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { toLocalDate } from "../../../../data";
import { MINUS_SIGN, type Wording } from "../../../../style";
import {
  sleepLevelMarkOf,
  type CounterSlot,
  type MatrixMark,
  type RecordRow,
  type RevealedFigure,
  type StripBar,
  type StripNote,
} from "../../../../ui";
import { lastDays } from "../../garmin-view";
import type { PeriodAverage } from "../recent-averages";
import { SHORT_NIGHTS } from "../sleep-figures";
import { sleptSlots } from "./last-night-figures";
import {
  asleepSecondsOf,
  averageValue,
  datedValues,
  highestOf,
  lowestOf,
  SECONDS_PER_HOUR,
  SECONDS_PER_MINUTE,
  type Dated,
} from "./night-values";
import { weeksOfNights } from "./sleep-columns";
import { HOUR_BANDS, levelIn } from "./sleep-matrices";

const NO_VALUE = "–";
const SHORTFALL_MARKS = [
  "short-one",
  "short-two",
  "short-three",
  "short-four",
] as const satisfies readonly MatrixMark[];
const PLUS_SIGN = "+";
export const SHORT_OF_GOAL_MINUTES = [90, 60, 30] as const;
export const RECORD_SCALE_HOURS = 9;

export function weekAverageOf(
  nights: readonly GarminDay[],
): { readonly value: number; readonly count: number } | null {
  return averageValue(lastDays(nights, SHORT_NIGHTS), asleepSecondsOf);
}

export interface AverageFigure {
  readonly title: string;
  readonly slots: readonly CounterSlot[];
}

export function averageFigureOf(
  nights: readonly GarminDay[],
  wording: Wording,
): AverageFigure {
  const week = weekAverageOf(nights);
  return {
    title: wording.messages.studioSleepTabs.duration.average(
      week?.count ?? SHORT_NIGHTS,
    ),
    slots: sleptSlots(week === null ? null : week.value, wording),
  };
}

export function stripMarkOf(
  seconds: number | null,
  goalSeconds: number | null,
): MatrixMark {
  if (seconds === null) {
    return "missing";
  }
  if (goalSeconds === null) {
    return sleepLevelMarkOf(levelIn(seconds / SECONDS_PER_HOUR, HOUR_BANDS));
  }
  if (seconds >= goalSeconds) {
    return "goal-met";
  }
  const short = (goalSeconds - seconds) / SECONDS_PER_MINUTE;
  const [far, middle, near] = SHORT_OF_GOAL_MINUTES;
  const depth = short >= far ? 3 : short >= middle ? 2 : short >= near ? 1 : 0;
  return SHORTFALL_MARKS[depth];
}

export interface NightStripFigure {
  readonly line: string;
  readonly bars: readonly StripBar[];
  readonly foot: readonly StripNote[];
}

export function nightStripOf(
  nights: readonly GarminDay[],
  goalMinutes: number | null,
  wording: Wording,
): NightStripFigure {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs.duration;
  const goal = goalMinutes === null ? null : goalMinutes * SECONDS_PER_MINUTE;
  const bars = nights.map((day) => {
    const seconds = day.sleep === null ? null : asleepSecondsOf(day);
    return {
      key: day.date,
      title: formats.formatDate(toLocalDate(day.date)),
      mark: stripMarkOf(seconds, goal),
      valueText:
        seconds === null
          ? messages.studioSleepTabs.notRecorded
          : formats.formatDuration(seconds),
    };
  });
  if (goal === null) {
    return {
      line: words.lastNights(nights.length),
      bars,
      foot: [
        {
          key: "no-target",
          figure: "",
          words: words.noTarget,
          tone: "neutral",
        },
      ],
    };
  }
  const atGoal = bars.filter(({ mark }) => mark === "goal-met").length;
  const week = weekAverageOf(nights);
  const foot: StripNote[] = [
    {
      key: "at-goal",
      figure: String(atGoal),
      words: words.atGoal,
      tone: "green",
    },
  ];
  if (week !== null) {
    const gap = week.value - goal;
    foot.push({
      key: "gap",
      figure: words.gapValue(
        gap < 0 ? MINUS_SIGN : PLUS_SIGN,
        formats.formatDuration(Math.abs(gap)),
      ),
      words: words.aNight,
      tone: gap < 0 ? "coral" : "green",
    });
  }
  return {
    line: words.againstGoal(nights.length, formats.formatDuration(goal)),
    bars,
    foot,
  };
}

export interface HoursHeader {
  readonly figures: readonly RevealedFigure[];
  readonly spoken: readonly string[];
}

export function hoursHeaderOf(
  nights: readonly GarminDay[],
  average: PeriodAverage | null,
  { formats, messages }: Wording,
): HoursHeader {
  const words = messages.studioSleepTabs;
  const { header } = words.lastNight;
  const { spoken: say } = words.duration;
  const longest = highestOf(datedValues(nights, asleepSecondsOf));
  const week = weekAverageOf(nights);
  const shortNights = lastDays(nights, SHORT_NIGHTS).length;
  const figures: RevealedFigure[] = [];
  const spoken: string[] = [];
  if (average !== null) {
    figures.push({
      key: "average",
      label: header.average,
      value: formats.formatShortDuration(average.value),
      note:
        average.periods < nights.length
          ? header.nights(average.periods)
          : undefined,
    });
    spoken.push(
      say.average(
        formats.formatDuration(average.value),
        average.periods,
        nights.length,
      ),
    );
  }
  if (longest !== undefined) {
    figures.push({
      key: "longest",
      label: words.duration.header.longest,
      value: formats.formatShortDuration(longest.value),
    });
    spoken.push(say.longest(formats.formatDuration(longest.value)));
  }
  if (week !== null) {
    figures.push({
      key: "week",
      label: header.nights(week.count),
      value: formats.formatShortDuration(week.value),
    });
  }
  spoken.push(
    say.week(
      week === null ? null : formats.formatDuration(week.value),
      week?.count ?? 0,
      shortNights,
    ),
  );
  return { figures, spoken };
}

export interface RecordsFigure {
  readonly title: string;
  readonly average: {
    readonly label: string;
    readonly note: string | undefined;
    readonly slots: readonly CounterSlot[];
  };
  readonly records: readonly RecordRow[];
  readonly averageShare: number | null;
  readonly averageLead: string;
  readonly averageValue: string;
}

const shareOnScale = (seconds: number): number =>
  Math.min(1, Math.max(0, seconds / (RECORD_SCALE_HOURS * SECONDS_PER_HOUR)));

function recordRow(
  key: "longest" | "shortest",
  label: string,
  night: Dated | undefined,
  wording: Wording,
): RecordRow {
  return {
    key,
    label,
    date:
      night === undefined
        ? ""
        : wording.formats.formatDate(toLocalDate(night.date)),
    slots: sleptSlots(night === undefined ? null : night.value, wording),
    share: night === undefined ? null : shareOnScale(night.value),
    tone: key === "longest" ? "bright" : "deep",
  };
}

export function recordsFigureOf(
  nights: readonly GarminDay[],
  average: PeriodAverage | null,
  wording: Wording,
): RecordsFigure {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs.duration;
  const recorded = datedValues(nights, asleepSecondsOf);
  return {
    title: words.lastNights(nights.length),
    average: {
      label: words.averageLabel,
      note:
        average !== null && average.periods < nights.length
          ? messages.studioSleepTabs.lastNight.header.nights(average.periods)
          : undefined,
      slots: sleptSlots(average === null ? null : average.value, wording),
    },
    records: [
      recordRow("longest", words.longest, highestOf(recorded), wording),
      recordRow("shortest", words.shortest, lowestOf(recorded), wording),
    ],
    averageShare: average === null ? null : shareOnScale(average.value),
    averageLead: words.nightAverage(nights.length),
    averageValue:
      average === null ? NO_VALUE : formats.formatShortDuration(average.value),
  };
}

export interface MissedWeek {
  readonly seconds: number | null;
  readonly text: string;
}

export function missedThisWeek(
  history: readonly GarminDay[],
  today: CalendarDateText,
  targetMinutes: number | null,
  { formats, messages }: Wording,
): MissedWeek {
  const words = messages.studioSleepTabs.duration;
  if (targetMinutes === null) {
    return { seconds: null, text: words.noTarget };
  }
  const target = targetMinutes * SECONDS_PER_MINUTE;
  const [week] = weeksOfNights(history, today, 1);
  const seconds = (week?.nights ?? []).reduce((sum, day) => {
    const asleep = asleepSecondsOf(day);
    return asleep === null ? sum : sum + Math.max(0, target - asleep);
  }, 0);
  return { seconds, text: formats.formatDuration(seconds) };
}
