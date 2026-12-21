import type { DrinkStatisticsResponse } from "@lifeos/contracts";
import type { Wording } from "../../../../style";
import { squaresFor, squareStepOf, type MatrixMark } from "../../../../ui";
import { oneDecimal } from "../drinks-figures";

export interface WeightRow {
  readonly key: "actual" | "without" | "next";
  readonly value: string;
  readonly words: string;
  readonly mark: MatrixMark;
  readonly amount: number;
  readonly squares: number;
}

export interface WeightRows {
  readonly rows: readonly WeightRow[];
  readonly square: string;
  readonly step: number;
  readonly complete: boolean;
}

const STEPS = [0.1, 0.2, 0.5, 1, 2] as const;
const MOST_SQUARES = 14;

export function weightRowsOf(
  statistics: DrinkStatisticsResponse | undefined,
  { formats, messages }: Wording,
): WeightRows {
  const words = messages.studioDrinksTabs.impact;
  const impact = statistics?.weightImpact;
  const drank = (impact?.monthKg ?? 0) > 0;
  const change = impact?.withoutAlcohol ?? null;
  const next = impact?.nextMonth ?? null;
  const moved = oneDecimal(change?.actualChangeKg ?? 0);
  const found = [
    ...(change === null
      ? []
      : [
          {
            key: "actual" as const,
            kilograms: change.actualChangeKg,
            words:
              moved === 0
                ? words.unchanged
                : moved < 0
                  ? words.lost
                  : words.gained,
            mark: moved > 0 ? ("drinks-two" as const) : ("stretch" as const),
          },
        ]),
    ...(change === null || !drank
      ? []
      : [
          {
            key: "without" as const,
            kilograms: change.withoutAlcoholChangeKg,
            words: words.without,
            mark: "met" as const,
          },
        ]),
    ...(next === null
      ? []
      : [
          {
            key: "next" as const,
            kilograms: next.kg,
            words: words.pace,
            mark: "drinks-two" as const,
          },
        ]),
  ];
  const step = squareStepOf(
    Math.max(0, ...found.map(({ kilograms }) => Math.abs(kilograms))),
    STEPS,
    MOST_SQUARES,
  );
  return {
    step,
    square: formats.formatWeight(step),
    rows: found.map(({ key, kilograms, words: name, mark }) => {
      const amount = Math.abs(oneDecimal(kilograms));
      return {
        key,
        value: formats.formatWeightImpactChange(kilograms),
        words: name,
        mark,
        amount,
        squares: squaresFor(amount, step),
      };
    }),
    complete:
      statistics === undefined || !drank || (change !== null && next !== null),
  };
}
