import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import type { Comparison } from "../../../../language";
import type { Wording } from "../../../../style";
import type {
  CounterSlot,
  FigureChip,
  KeyFigureProps,
  StageName,
} from "../../../../ui";
import { lastDays } from "../../garmin-view";
import { sleepAveragesOf, type PeriodAverage } from "../recent-averages";
import { bestInNights, SHORT_NIGHTS, STAGES } from "../sleep-figures";
import {
  averageValue,
  clockTextOf,
  datedValues,
  highestOf,
  MINUTES_PER_HOUR,
  SECONDS_PER_MINUTE,
  scoreOfNight,
  spanOf,
  stageOfNight,
  stagesOfNight,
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

export function sleptFigureOf(
  nights: readonly GarminDay[],
  chosen: CalendarDateText,
  averageScore: PeriodAverage | null,
  wording: Wording,
): SleptFigure {
  const words = wording.messages.studioSleepTabs;
  const day = nights.find(({ date }) => date === chosen);
  const night = day?.sleep ?? null;
  const span = day === undefined ? null : spanOf(day);
  const bestIn = bestInNights(nights, chosen);
  const score = night?.score ?? null;
  const scoreText =
    night === null
      ? words.notRecorded
      : score === null
        ? words.noScore
        : words.lastNight.score(score);
  const average = averageScore === null ? null : Math.round(averageScore.value);
  return {
    slots: sleptSlots(night?.totalSeconds ?? null, wording),
    chips: [
      ...(span === null
        ? []
        : [
            {
              text: words.lastNight.times(
                clockTextOf(span.from),
                clockTextOf(span.to),
              ),
              tone: "neutral" as const,
            },
          ]),
      ...(bestIn === null
        ? []
        : [{ text: words.bestIn(bestIn), tone: "green" as const }]),
    ],
    line:
      score === null || average === null || averageScore === null
        ? scoreText
        : words.lastNight.compared(
            scoreText,
            comparisonOf(score - average),
            Math.abs(score - average),
            averageScore.periods,
          ),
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

export function nightStageFigures(
  nights: readonly GarminDay[],
  chosen: CalendarDateText,
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const day = nights.find(({ date }) => date === chosen);
  const stages = stagesOfNight(day);
  const total = stages.reduce((sum, { seconds }) => sum + seconds, 0);
  const week = lastDays(
    nights.filter(({ date }) => date <= chosen),
    SHORT_NIGHTS,
  );
  return STAGES.map((stage: StageName) => {
    const seconds = stages.find((each) => each.stage === stage)?.seconds;
    const average = averageValue(week, stageOfNight(stage));
    return {
      label: messages.studioSleep.stages[stage],
      value: seconds === undefined ? NO_VALUE : formats.formatDuration(seconds),
      chips: [
        ...(seconds === undefined
          ? []
          : [
              {
                text: shareText(seconds, total, wording),
                tone: "neutral" as const,
              },
            ]),
        ...(average === null
          ? []
          : [
              {
                text: messages.studioSleepTabs.average(
                  formats.formatDuration(average.value),
                  average.count,
                ),
                tone: "neutral" as const,
              },
            ]),
      ],
    };
  });
}

export interface ScoreChips {
  readonly chips: readonly FigureChip[];
  readonly line: string;
  readonly best: Dated | undefined;
}

export function scoreChipsOf(
  nights: readonly GarminDay[],
  average: PeriodAverage | null,
  { messages }: Wording,
): ScoreChips {
  const words = messages.studioSleepTabs.lastNight;
  const best = highestOf(datedValues(nights, scoreOfNight));
  const week = lastDays(nights, SHORT_NIGHTS);
  const weekScore = sleepAveragesOf(week).score;
  return {
    chips: [
      ...(average === null
        ? []
        : [
            {
              text: words.scoreAverage(
                Math.round(average.value),
                average.periods,
                nights.length,
              ),
              tone: "neutral" as const,
            },
          ]),
      ...(best === undefined
        ? []
        : [{ text: words.best(best.value), tone: "neutral" as const }]),
    ],
    line: words.shortAverage(
      weekScore === null ? null : Math.round(weekScore.value),
      weekScore?.periods ?? 0,
      week.length,
    ),
    best,
  };
}
