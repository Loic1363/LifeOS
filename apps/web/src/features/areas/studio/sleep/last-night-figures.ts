import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import type { Comparison } from "../../../../language";
import type { Wording } from "../../../../style";
import type {
  CounterSlot,
  DialAside,
  DialDuration,
  DialSpan,
  FigureChip,
  RevealedFigure,
} from "../../../../ui";
import { lastDays } from "../../garmin-view";
import { sleepAveragesOf, type PeriodAverage } from "../recent-averages";
import { bestInNights, SHORT_NIGHTS } from "../sleep-figures";
import {
  clockTextOf,
  datedValues,
  highestOf,
  MINUTES_PER_HOUR,
  SECONDS_PER_MINUTE,
  scoreOfNight,
  spanOf,
  type Dated,
} from "./night-values";

const NO_VALUE = "–";
const PERCENT = 100;

export function comparisonOf(difference: number): Comparison {
  return difference > 0 ? "above" : difference < 0 ? "below" : "same";
}

export function sleptSlots(
  seconds: number | null,
  { messages }: Wording,
): readonly CounterSlot[] {
  if (seconds === null) {
    return [{ value: NO_VALUE, unit: "" }];
  }
  const minutes = Math.round(seconds / SECONDS_PER_MINUTE);
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  const { units } = messages.formats.stretch;
  return [
    { value: String(hours), unit: units.hours },
    { value: String(rest).padStart(2, "0"), unit: units.minutes },
  ];
}

export interface SleptFigure {
  readonly slots: readonly CounterSlot[];
  readonly chips: readonly FigureChip[];
  readonly line: string;
}

export interface SleepDial {
  readonly span: DialSpan | null;
  readonly duration: DialDuration | null;
  readonly times: string | null;
  readonly hover: string | null;
  readonly empty: string;
  readonly dialLabel: string;
  readonly aside: DialAside | null;
}

const MINUS = "−";

export function scoreGapText(points: number): string {
  return points === 0
    ? "0"
    : `${points > 0 ? "+" : MINUS}${String(Math.abs(points))}`;
}

export function sleepDialOf(
  nights: readonly GarminDay[],
  chosen: CalendarDateText,
  averageScore: PeriodAverage | null,
  wording: Wording,
): SleepDial {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs;
  const dial = words.lastNight.dial;
  const day = nights.find(({ date }) => date === chosen);
  const night = day?.sleep ?? null;
  if (day === undefined || night === null) {
    return {
      span: null,
      duration: null,
      times: null,
      hover: null,
      empty: words.notRecorded,
      dialLabel: dial.notRecorded,
      aside: null,
    };
  }
  const span = spanOf(day);
  const seconds = night.totalSeconds;
  const from = span === null ? null : clockTextOf(span.from);
  const to = span === null ? null : clockTextOf(span.to);
  const durationText =
    seconds === null ? NO_VALUE : formats.formatDuration(seconds);
  const score = night.score;
  const average = averageScore === null ? null : Math.round(averageScore.value);
  const bestIn = bestInNights(nights, chosen);
  const points = score === null || average === null ? null : score - average;
  return {
    span,
    duration:
      seconds === null
        ? null
        : {
            minutes: Math.round(seconds / SECONDS_PER_MINUTE),
            hoursUnit: messages.formats.stretch.units.hours,
            text: durationText,
          },
    times:
      from === null || to === null ? null : words.lastNight.times(from, to),
    hover: from === null || to === null ? null : dial.hover(from, to),
    empty: NO_VALUE,
    dialLabel:
      from === null || to === null
        ? dial.withoutTimes(durationText)
        : dial.label(from, to, durationText),
    aside: {
      label: dial.score,
      value: score,
      emptyText: words.noScore,
      note:
        points === null || averageScore === null
          ? null
          : {
              text: dial.versus(
                scoreGapText(points),
                comparisonOf(points),
                averageScore.periods,
              ),
              tone: comparisonOf(points),
            },
      chips:
        bestIn === null
          ? []
          : [{ text: words.bestIn(bestIn), tone: "green" as const }],
    },
  };
}

export function shareText(
  seconds: number,
  total: number,
  { formats }: Wording,
): string {
  return formats.formatShare(
    total <= 0 ? 0 : Math.round((seconds / total) * PERCENT),
  );
}

export interface ScoreHeader {
  readonly figures: readonly RevealedFigure[];
  readonly spoken: readonly string[];
  readonly best: Dated | undefined;
}

export function scoreHeaderOf(
  nights: readonly GarminDay[],
  average: PeriodAverage | null,
  { messages }: Wording,
): ScoreHeader {
  const words = messages.studioSleepTabs.lastNight;
  const best = highestOf(datedValues(nights, scoreOfNight));
  const week = lastDays(nights, SHORT_NIGHTS);
  const weekScore = sleepAveragesOf(week).score;
  const figures: RevealedFigure[] = [];
  const spoken: string[] = [];
  if (average !== null) {
    figures.push({
      key: "average",
      label: words.header.average,
      value: String(Math.round(average.value)),
      note:
        average.periods < nights.length
          ? words.header.nights(average.periods)
          : undefined,
    });
    spoken.push(
      words.scoreAverage(
        Math.round(average.value),
        average.periods,
        nights.length,
      ),
    );
  }
  if (best !== undefined) {
    figures.push({
      key: "best",
      label: words.header.best,
      value: String(best.value),
    });
    spoken.push(words.best(best.value));
  }
  if (weekScore !== null) {
    figures.push({
      key: "week",
      label: words.header.nights(weekScore.periods),
      value: String(Math.round(weekScore.value)),
    });
  }
  spoken.push(
    words.shortAverage(
      weekScore === null ? null : Math.round(weekScore.value),
      weekScore?.periods ?? 0,
      week.length,
    ),
  );
  return { figures, spoken, best };
}
