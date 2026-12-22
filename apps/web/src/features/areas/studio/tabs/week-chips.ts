import type { GoalsResponse, WeekProgressResponse } from "@lifeos/contracts";
import type { Wording } from "../../../../style";
import type { FigureChip, TrackColumn } from "../../../../ui";
import { limitStandingOf } from "../drinks-sentence";
import { oneDecimal } from "../drinks-figures";
import type { PeriodAverage } from "../recent-averages";

export interface WeekChipsSources {
  readonly weeks: readonly WeekProgressResponse[];
  readonly goals: GoalsResponse | undefined;
  readonly average: PeriodAverage | null;
}

export function averageChip(
  average: PeriodAverage | null,
  text: (value: number) => string,
  { messages }: Wording,
): readonly FigureChip[] {
  return average === null
    ? []
    : [
        {
          text: messages.studioDrinksTabs.chips.average(
            text(average.value),
            average.periods,
          ),
          tone: "neutral",
        },
      ];
}

export function squareChip(amount: string, { messages }: Wording): FigureChip {
  return {
    text: messages.studioDrinksTabs.chips.square(amount),
    tone: "neutral",
  };
}

const figureOf =
  ({ formats }: Wording) =>
  (value: number): string =>
    formats.formatFigure(oneDecimal(value));

function limitChip(
  weeks: readonly WeekProgressResponse[],
  goals: GoalsResponse | undefined,
  { messages }: Wording,
): readonly FigureChip[] {
  const words = messages.studioDrinksTabs.chips;
  if (goals === undefined) {
    return [];
  }
  const limit = goals.weeklyDrinkLimit;
  if (limit === null) {
    return [{ text: words.noLimit, tone: "neutral" }];
  }
  const standing = limitStandingOf(weeks.at(-1)?.alcohol.drinks ?? 0, limit);
  return [
    {
      text: words.limit(limit, standing),
      tone: standing.kind === "over" ? "coral" : "neutral",
    },
  ];
}

export function drinksWeekChips(
  { weeks, goals, average }: WeekChipsSources,
  wording: Wording,
): readonly FigureChip[] {
  return [
    ...limitChip(weeks, goals, wording),
    ...averageChip(average, figureOf(wording), wording),
  ];
}

export function freeDaysWeekChips(
  { weeks, goals, average }: WeekChipsSources,
  wording: Wording,
): readonly FigureChip[] {
  const words = wording.messages.studioDrinksTabs.chips;
  const target = goals?.weeklyAlcoholFreeDays ?? null;
  const targetChips: readonly FigureChip[] =
    goals === undefined
      ? []
      : target === null
        ? [{ text: words.noTarget, tone: "neutral" }]
        : [
            {
              text: words.target(
                target,
                weeks.filter(({ alcohol }) => alcohol.alcoholFreeDays >= target)
                  .length,
                weeks.length,
              ),
              tone: "neutral",
            },
          ];
  return [...targetChips, ...averageChip(average, figureOf(wording), wording)];
}

export function withOverLimit<Column extends TrackColumn>(
  columns: readonly Column[],
  limit: number | null,
  { messages }: Wording,
): readonly Column[] {
  if (limit === null) {
    return columns;
  }
  const over = columns.filter(({ value }) => value > limit).length;
  const detail = messages.studioDrinksTabs.boxes.overLimit(
    over,
    columns.length,
  );
  return columns.map((column) =>
    column.value > limit ? { ...column, detail } : column,
  );
}
