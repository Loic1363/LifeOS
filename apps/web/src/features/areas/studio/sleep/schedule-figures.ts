import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import type {
  CounterSlot,
  FigureChip,
  KeyFigureProps,
  NightRange,
} from "../../../../ui";
import { averageOf, lastDays } from "../../garmin-view";
import { comparisonOf } from "./last-night-figures";
import {
  bedMinuteOf,
  clockTextOf,
  datedValues,
  isLate,
  meanDeviation,
  SECONDS_PER_MINUTE,
  spanOf,
  wakeMinuteOf,
} from "./night-values";
import { NIGHTS_OF_COLUMNS } from "./sleep-columns";

const NO_VALUE = "–";

function minutesOf(
  nights: readonly GarminDay[],
  valueOf: (day: GarminDay) => number | null,
): readonly number[] {
  return datedValues(nights, valueOf).map(({ value }) => value);
}

export interface AsleepFigure {
  readonly slots: readonly CounterSlot[];
  readonly chips: readonly FigureChip[];
  readonly line: string | undefined;
}

export function asleepFigureOf(
  nights: readonly GarminDay[],
  chosen: CalendarDateText,
  { formats, messages }: Wording,
): AsleepFigure {
  const words = messages.studioSleepTabs.schedule;
  const day = nights.find(({ date }) => date === chosen);
  const span = day === undefined ? null : spanOf(day);
  if (span === null) {
    return {
      slots: [{ value: NO_VALUE, unit: "" }],
      chips: [],
      line: undefined,
    };
  }
  const average = averageOf(minutesOf(nights, bedMinuteOf));
  const difference = average === null ? null : Math.round(span.from - average);
  return {
    slots: [{ value: clockTextOf(span.from), unit: "" }],
    chips:
      difference === null
        ? []
        : [
            {
              text: words.fromAverage(
                formats.formatDuration(
                  Math.abs(difference) * SECONDS_PER_MINUTE,
                ),
                comparisonOf(difference),
              ),
              tone:
                difference > 0 ? "coral" : difference < 0 ? "green" : "neutral",
            },
          ],
    line: words.upAt(clockTextOf(span.to)),
  };
}

function regularityChip(
  spread: number,
  before: number | null,
  { messages }: Wording,
): readonly FigureChip[] {
  const words = messages.studioSleepTabs.schedule;
  if (before === null) {
    return [];
  }
  const now = Math.round(spread);
  const earlier = Math.round(before);
  return [
    now > earlier
      ? { text: words.lessRegular, tone: "coral" }
      : now < earlier
        ? { text: words.moreRegular, tone: "green" }
        : { text: words.asRegular, tone: "neutral" },
  ];
}

export function scheduleFiguresOf(
  nights: readonly GarminDay[],
  history: readonly GarminDay[],
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs;
  const beds = minutesOf(nights, bedMinuteOf);
  const wakes = minutesOf(nights, wakeMinuteOf);
  const first = nights[0]?.date ?? "";
  const before = lastDays(
    history.filter(({ date }) => date < first),
    nights.length,
  );
  const averageBed = averageOf(beds);
  const averageWake = averageOf(wakes);
  const spread = meanDeviation(beds);
  const spreadBefore = meanDeviation(minutesOf(before, bedMinuteOf));
  const nightsChip = (count: number): readonly FigureChip[] =>
    count === 0 ? [] : [{ text: words.nightsShort(count), tone: "neutral" }];
  return [
    {
      label: words.schedule.averageAsleep,
      value: averageBed === null ? NO_VALUE : clockTextOf(averageBed),
      chips: nightsChip(beds.length),
    },
    {
      label: words.schedule.averageUp,
      value: averageWake === null ? NO_VALUE : clockTextOf(averageWake),
      chips: nightsChip(wakes.length),
    },
    {
      label: words.schedule.regularity,
      value:
        spread === null
          ? NO_VALUE
          : words.schedule.spread(
              formats.formatDuration(Math.round(spread) * SECONDS_PER_MINUTE),
            ),
      chips:
        spread === null ? [] : regularityChip(spread, spreadBefore, wording),
    },
  ];
}

export function nightRangesOf(
  nights: readonly GarminDay[],
  current: CalendarDateText,
  today: CalendarDateText,
  bedtime: string | null,
  { formats, messages }: Wording,
): readonly NightRange[] {
  const words = messages.studioSleepTabs;
  return [...lastDays(nights, NIGHTS_OF_COLUMNS)].reverse().map((day) => {
    const span = spanOf(day);
    const name = formats.formatDate(toLocalDate(day.date));
    const late = isLate(day, bedtime);
    const text =
      span === null
        ? day.sleep === null
          ? words.notRecorded
          : words.noTimes
        : words.schedule.range(clockTextOf(span.from), clockTextOf(span.to));
    return {
      key: day.date,
      name: day.date === today ? messages.studioSleep.nights.lastNight : name,
      title: name,
      span,
      late,
      valueText: late ? `${text} · ${words.schedule.late}` : text,
      current: day.date === current,
    };
  });
}
