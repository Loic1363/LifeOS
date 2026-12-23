import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { toLocalDate } from "../../../../data";
import { MINUS_SIGN, type Wording } from "../../../../style";
import type { FigureChip, KeyFigureProps } from "../../../../ui";
import { lastDays } from "../../garmin-view";
import type { PeriodAverage } from "../recent-averages";
import { SHORT_NIGHTS } from "../sleep-figures";
import { sleptSlots, type SleptFigure } from "./last-night-figures";
import {
  asleepSecondsOf,
  averageValue,
  datedValues,
  highestOf,
  lowestOf,
  SECONDS_PER_MINUTE,
  type Dated,
} from "./night-values";
import { weeksOfNights } from "./sleep-columns";

const NO_VALUE = "–";
const PLUS_SIGN = "+";

export function weekAverageOf(
  nights: readonly GarminDay[],
): { readonly value: number; readonly count: number } | null {
  return averageValue(lastDays(nights, SHORT_NIGHTS), asleepSecondsOf);
}

export function averageFigureOf(
  nights: readonly GarminDay[],
  targetMinutes: number | null,
  wording: Wording,
): Omit<SleptFigure, "line"> & { readonly title: string } {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs.duration;
  const week = weekAverageOf(nights);
  const recorded = datedValues(nights, asleepSecondsOf);
  const target =
    targetMinutes === null ? null : targetMinutes * SECONDS_PER_MINUTE;
  const chips: FigureChip[] =
    target === null
      ? [{ text: words.noTarget, tone: "neutral" }]
      : [
          {
            text: words.target(
              formats.formatDuration(target),
              recorded.filter(({ value }) => value >= target).length,
              recorded.length,
            ),
            tone: "neutral",
          },
        ];
  if (target !== null && week !== null) {
    const gap = week.value - target;
    chips.push({
      text: words.gap(
        gap < 0 ? MINUS_SIGN : PLUS_SIGN,
        formats.formatDuration(Math.abs(gap)),
      ),
      tone: gap < 0 ? "coral" : "green",
    });
  }
  return {
    title: words.average(week?.count ?? SHORT_NIGHTS),
    slots: sleptSlots(week === null ? null : week.value, wording),
    chips,
  };
}

function datedFigure(
  label: string,
  night: Dated | undefined,
  { formats }: Wording,
): KeyFigureProps {
  return {
    label,
    value: night === undefined ? NO_VALUE : formats.formatDuration(night.value),
    chips:
      night === undefined
        ? []
        : [
            {
              text: formats.formatDate(toLocalDate(night.date)),
              tone: "neutral",
            },
          ],
  };
}

export function durationFiguresOf(
  nights: readonly GarminDay[],
  average: PeriodAverage | null,
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs.duration;
  const recorded = datedValues(nights, asleepSecondsOf);
  return [
    {
      label: words.average(average?.periods ?? nights.length),
      value:
        average === null ? NO_VALUE : formats.formatDuration(average.value),
    },
    datedFigure(words.longest, highestOf(recorded), wording),
    datedFigure(words.shortest, lowestOf(recorded), wording),
  ];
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
