import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import type { BarGoal, ListBar, RoundedBar } from "../../../../ui";
import { averageOf, lastDays } from "../../garmin-view";
import {
  asleepSecondsOf,
  MINUTES_PER_HOUR,
  scoreOfNight,
  SECONDS_PER_HOUR,
} from "./night-values";
import {
  NIGHTS_OF_COLUMNS,
  WEEKS_OF_COLUMNS,
  weeksOfNights,
} from "./sleep-columns";
import { scoreMarkOf } from "./sleep-matrices";

export const HOURS_SCALE_TOP = 10;
export const SCORE_SCALE_TOP = 100;
const GOAL_DECIMALS = 100;
const NO_VALUE = "–";

export interface HoursAndScoresChart {
  readonly title: string;
  readonly summary: string;
  readonly bars: readonly RoundedBar[];
  readonly scaleTop: number;
  readonly goal: BarGoal | undefined;
}

export interface ScoreWeeksChart {
  readonly title: string;
  readonly summary: string;
  readonly rows: readonly ListBar[];
  readonly scaleTop: number;
}

function hoursOf(day: GarminDay): number | null {
  const seconds = asleepSecondsOf(day);
  return day.sleep === null || seconds === null
    ? null
    : seconds / SECONDS_PER_HOUR;
}

export function hoursAndScoresOf(
  nights: readonly GarminDay[],
  chosen: CalendarDateText,
  goalMinutes: number | null,
  wording: Wording,
): HoursAndScoresChart {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs;
  const { lastNight } = words;
  const shown = lastDays(nights, NIGHTS_OF_COLUMNS);
  const figureOf = (value: number, decimals: number): string =>
    formats.formatFigure(Math.round(value * decimals) / decimals);
  const goalHours =
    goalMinutes === null ? null : goalMinutes / MINUTES_PER_HOUR;
  return {
    title: lastNight.hoursAndScorePerNight,
    summary: words.summaries.columns(
      lastNight.hoursAndScorePerNight,
      shown.length,
    ),
    bars: shown.map((day) => {
      const hours = hoursOf(day);
      const score = scoreOfNight(day);
      const date = toLocalDate(day.date);
      const hoursText = hours === null ? "" : formats.formatOneDecimal(hours);
      return {
        key: day.date,
        title: formats.formatDate(date),
        value: hours,
        mark: hours === null ? "missing" : scoreMarkOf(score),
        valueLabel: hoursText,
        label: formats.formatDayOfMonth(date),
        strong: day.date === chosen,
        valueText:
          hours === null ? words.notRecorded : lastNight.hours(hoursText),
        detail:
          hours === null
            ? undefined
            : score === null
              ? lastNight.barNoScore
              : lastNight.barScore(score),
      };
    }),
    scaleTop: HOURS_SCALE_TOP,
    goal:
      goalHours === null
        ? undefined
        : {
            value: goalHours,
            label: lastNight.hours(figureOf(goalHours, GOAL_DECIMALS)),
          },
  };
}

export function scoreWeeksOf(
  history: readonly GarminDay[],
  today: CalendarDateText,
  wording: Wording,
): ScoreWeeksChart {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs;
  const { lastNight } = words;
  const weeks = weeksOfNights(history, today, WEEKS_OF_COLUMNS);
  return {
    title: lastNight.scorePerWeek,
    summary: words.summaries.weeks(lastNight.scorePerWeek, weeks.length),
    rows: weeks.map((week, index) => {
      const scores = week.nights.flatMap((day) => {
        const score = scoreOfNight(day);
        return score === null ? [] : [score];
      });
      const average = averageOf(scores);
      const rounded = average === null ? null : Math.round(average);
      const label = formats.formatWeekNumber(week.isoWeek);
      const current = index === weeks.length - 1;
      return {
        key: week.isoWeek,
        label,
        value: rounded,
        valueLabel: rounded === null ? NO_VALUE : String(rounded),
        current,
        title: current
          ? `${label} · ${messages.studioWindow.inProgress}`
          : label,
        valueText:
          rounded === null
            ? lastNight.weekNoScore
            : lastNight.weekAverage(rounded),
      };
    }),
    scaleTop: SCORE_SCALE_TOP,
  };
}
