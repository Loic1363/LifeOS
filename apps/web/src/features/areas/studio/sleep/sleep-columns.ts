import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import {
  addDays,
  isoWeekdayOf,
  isoWeekOf,
  toLocalDate,
} from "../../../../data";
import type { Wording } from "../../../../style";
import type { FigureChip, MatrixMark, SquareColumn } from "../../../../ui";
import { averageOf, lastDays } from "../../garmin-view";
import {
  asleepSecondsOf,
  averageValue,
  bedMinuteOf,
  bedtimeOnTheNight,
  clockTextOf,
  isLate,
  MINUTES_PER_HOUR,
  scoreOfNight,
  SECONDS_PER_HOUR,
  SECONDS_PER_MINUTE,
  stageOfNight,
} from "./night-values";

export interface SleepColumnsChart {
  readonly title: string;
  readonly summary: string;
  readonly columns: readonly SquareColumn[];
  readonly step: number;
  readonly rows: number;
  readonly target?: number | undefined;
  readonly chips: readonly FigureChip[];
  readonly by: "week" | "night";
}

export const NIGHTS_OF_COLUMNS = 14;
export const NIGHTS_OF_REM = 7;
export const WEEKS_OF_COLUMNS = 6;
const DAYS_OF_A_WEEK = 7;
const DECIMALS = 10;
const LEAST_HOUR_ROWS = 9;
const SCORE_STEP = 20;
const SCORE_ROWS = 5;
const STAGE_STEP_MINUTES = 10;
const LEAST_STAGE_ROWS = 6;
const ASLEEP_STEP_MINUTES = 30;
const LEAST_ASLEEP_ROWS = 8;
const EVENING = -2 * MINUTES_PER_HOUR;

function nightColumn(
  day: GarminDay,
  current: CalendarDateText,
  value: number | null,
  valueLabel: string,
  valueText: string,
  mark: MatrixMark,
  { formats, messages }: Wording,
): SquareColumn {
  const date = toLocalDate(day.date);
  return {
    key: day.date,
    label: formats.formatDayOfMonth(date),
    title: formats.formatDate(date),
    value: value ?? 0,
    valueLabel: value === null ? "" : valueLabel,
    valueText:
      day.sleep === null ? messages.studioSleepTabs.notRecorded : valueText,
    mark,
    state: day.date === current ? "highlighted" : undefined,
  };
}

export function hoursPerNightChart(
  nights: readonly GarminDay[],
  current: CalendarDateText,
  targetMinutes: number | null,
  wording: Wording,
): SleepColumnsChart {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs;
  const shown = lastDays(nights, NIGHTS_OF_COLUMNS);
  const hours = shown.map((day) => {
    const seconds = asleepSecondsOf(day);
    return seconds === null ? null : seconds / SECONDS_PER_HOUR;
  });
  const target =
    targetMinutes === null ? undefined : targetMinutes / MINUTES_PER_HOUR;
  const highest = Math.max(0, target ?? 0, ...hours.map((each) => each ?? 0));
  return {
    title: words.lastNight.hoursPerNight,
    summary: words.summaries.columns(
      words.lastNight.hoursPerNight,
      shown.length,
    ),
    columns: shown.map((day, index) => {
      const value = hours[index] ?? null;
      const seconds = asleepSecondsOf(day);
      return nightColumn(
        day,
        current,
        value,
        value === null
          ? ""
          : formats.formatFigure(Math.round(value * DECIMALS) / DECIMALS),
        seconds === null ? words.notRecorded : formats.formatDuration(seconds),
        "sleep-three",
        wording,
      );
    }),
    step: 1,
    rows: Math.max(LEAST_HOUR_ROWS, Math.ceil(highest)),
    target,
    chips: [],
    by: "night",
  };
}

export function stagePerNightChart(
  nights: readonly GarminDay[],
  current: CalendarDateText,
  stage: "deep" | "rem",
  wording: Wording,
): SleepColumnsChart {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs;
  const count = stage === "deep" ? NIGHTS_OF_COLUMNS : NIGHTS_OF_REM;
  const shown = lastDays(nights, count);
  const valueOf = stageOfNight(stage);
  const minutes = shown.map((day) => {
    const seconds = valueOf(day);
    return seconds === null ? null : seconds / SECONDS_PER_MINUTE;
  });
  const highest = Math.max(0, ...minutes.map((each) => each ?? 0));
  const average = averageValue(nights, valueOf);
  const title =
    stage === "deep" ? words.stages.deepPerNight : words.stages.remPerNight;
  return {
    title,
    summary: words.summaries.columns(title, shown.length),
    columns: shown.map((day, index) => {
      const value = minutes[index] ?? null;
      return nightColumn(
        day,
        current,
        value === null ? null : value / STAGE_STEP_MINUTES,
        value === null ? "" : formats.formatFigure(Math.round(value)),
        value === null
          ? words.notRecorded
          : formats.formatDuration(value * SECONDS_PER_MINUTE),
        stage === "deep" ? "sleep-four" : "sleep-two",
        wording,
      );
    }),
    step: 1,
    rows: Math.max(LEAST_STAGE_ROWS, Math.ceil(highest / STAGE_STEP_MINUTES)),
    chips:
      average === null
        ? []
        : [
            {
              text: words.average(
                formats.formatDuration(average.value),
                average.count,
              ),
              tone: "neutral",
            },
          ],
    by: "night",
  };
}

export function asleepPerNightChart(
  nights: readonly GarminDay[],
  current: CalendarDateText,
  bedtime: string | null,
  wording: Wording,
): SleepColumnsChart {
  const words = wording.messages.studioSleepTabs;
  const shown = lastDays(nights, NIGHTS_OF_COLUMNS);
  const sinceEvening = shown.map((day) => {
    const from = bedMinuteOf(day);
    return from === null ? null : Math.max(0, from - EVENING);
  });
  const goal =
    bedtime === null ? undefined : bedtimeOnTheNight(bedtime) - EVENING;
  const highest = Math.max(
    0,
    goal ?? 0,
    ...sinceEvening.map((each) => each ?? 0),
  );
  return {
    title: words.schedule.asleepPerNight,
    summary: words.summaries.columns(
      words.schedule.asleepPerNight,
      shown.length,
    ),
    columns: shown.map((day, index) => {
      const value = sinceEvening[index] ?? null;
      const from = bedMinuteOf(day);
      const text = from === null ? words.noTimes : clockTextOf(from);
      return nightColumn(
        day,
        current,
        value === null ? null : value / ASLEEP_STEP_MINUTES,
        text,
        isLate(day, bedtime) ? `${text} · ${words.schedule.late}` : text,
        isLate(day, bedtime) ? "late" : "asleep",
        wording,
      );
    }),
    step: 1,
    rows: Math.max(LEAST_ASLEEP_ROWS, Math.ceil(highest / ASLEEP_STEP_MINUTES)),
    target: goal === undefined ? undefined : goal / ASLEEP_STEP_MINUTES,
    chips: [],
    by: "night",
  };
}

export interface NightWeek {
  readonly isoWeek: string;
  readonly from: CalendarDateText;
  readonly to: CalendarDateText;
  readonly nights: readonly GarminDay[];
}

export function weeksOfNights(
  history: readonly GarminDay[],
  today: CalendarDateText,
  count: number,
): readonly NightWeek[] {
  const monday = addDays(today, 1 - isoWeekdayOf(today));
  return Array.from({ length: count }, (_, index) => {
    const from = addDays(monday, -(count - 1 - index) * DAYS_OF_A_WEEK);
    const to = addDays(from, DAYS_OF_A_WEEK - 1);
    return {
      isoWeek: isoWeekOf(from),
      from,
      to,
      nights: history.filter(({ date }) => date >= from && date <= to),
    };
  });
}

function weekColumn(
  week: NightWeek,
  index: number,
  count: number,
  value: number,
  valueLabel: string,
  valueText: string,
  mark: MatrixMark,
  { formats }: Wording,
): SquareColumn {
  const label = formats.formatWeekNumber(week.isoWeek);
  return {
    key: week.isoWeek,
    label,
    shortLabel: label.slice(1),
    title: `${label} · ${formats.formatDayRange(toLocalDate(week.from), toLocalDate(week.to))}`,
    value,
    valueLabel,
    valueText,
    mark,
    state: index === count - 1 ? "in-progress" : undefined,
  };
}

export function scorePerWeekChart(
  history: readonly GarminDay[],
  today: CalendarDateText,
  wording: Wording,
): SleepColumnsChart {
  const words = wording.messages.studioSleepTabs;
  const weeks = weeksOfNights(history, today, WEEKS_OF_COLUMNS);
  return {
    title: words.lastNight.scorePerWeek,
    summary: words.summaries.weeks(words.lastNight.scorePerWeek, weeks.length),
    columns: weeks.map((week, index) => {
      const scores = week.nights.flatMap((day) => {
        const score = scoreOfNight(day);
        return score === null ? [] : [score];
      });
      const average = averageOf(scores);
      const rounded = average === null ? null : Math.round(average);
      return weekColumn(
        week,
        index,
        weeks.length,
        rounded === null ? 0 : rounded / SCORE_STEP,
        rounded === null ? "" : String(rounded),
        rounded === null
          ? words.lastNight.weekNoScore
          : words.lastNight.weekScore(rounded, scores.length),
        "sleep-three",
        wording,
      );
    }),
    step: 1,
    rows: SCORE_ROWS,
    chips: [],
    by: "week",
  };
}

export function lateNightsChart(
  history: readonly GarminDay[],
  today: CalendarDateText,
  bedtime: string | null,
  wording: Wording,
): SleepColumnsChart {
  const words = wording.messages.studioSleepTabs;
  const weeks = weeksOfNights(history, today, WEEKS_OF_COLUMNS);
  const title = words.schedule.latePerWeek;
  return {
    title,
    summary: words.summaries.weeks(title, weeks.length),
    columns:
      bedtime === null
        ? []
        : weeks.map((week, index) => {
            const late = week.nights.filter((day) =>
              isLate(day, bedtime),
            ).length;
            return weekColumn(
              week,
              index,
              weeks.length,
              late,
              String(late),
              words.schedule.lateNights(late),
              "late",
              wording,
            );
          }),
    step: 1,
    rows: DAYS_OF_A_WEEK,
    chips: [],
    by: "week",
  };
}
