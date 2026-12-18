import { listed, sideOfDifference } from "./difference-wording.js";
import type { Difference } from "./group-comparison.js";
import { HABITS, type HabitKey } from "./habits.js";
import {
  STATISTIC_SERIES,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import {
  ADJUSTMENT_MINIMUM_DAYS,
  COMPARISON_MINIMUM_DAYS,
} from "./statistics-thresholds.js";

interface WordedCell {
  readonly momentText: string;
  readonly difference: Difference | null;
}

interface WordedRow {
  readonly outcome: StatisticSeriesKey;
  readonly cells: readonly WordedCell[];
}

interface ClearCell extends WordedCell {
  readonly difference: Difference;
}

interface ClearStretch {
  readonly first: number;
  readonly cells: readonly ClearCell[];
}

const TRIGGER_DAY = 0;
const USUAL_FIRST_DAY = 1;
const USUAL_FIRST_NIGHT = 0;

export const NO_AFTERMATH_READY = `Nothing is clear yet. A day after the trigger is compared once it has ${String(COMPARISON_MINIMUM_DAYS)} days, against ${String(COMPARISON_MINIMUM_DAYS)} baseline days, and its outcome ${String(ADJUSTMENT_MINIMUM_DAYS)} days with a value.`;

function isClear(cell: WordedCell | undefined): cell is ClearCell {
  return cell?.difference?.clear === true;
}

function firstClearStretch(cells: readonly WordedCell[]): ClearStretch | null {
  const first = cells.findIndex(isClear);
  const start = cells[first];
  if (!isClear(start)) {
    return null;
  }
  const side = Math.sign(start.difference.value);
  const following = cells.slice(first);
  const end = following.findIndex(
    (cell) => !isClear(cell) || Math.sign(cell.difference.value) !== side,
  );
  return {
    first,
    cells: following
      .slice(0, end === -1 ? following.length : end)
      .filter(isClear),
  };
}

function durationText(
  outcome: StatisticSeriesKey,
  { first, cells }: ClearStretch,
): string {
  const { ofTheNight } = STATISTIC_SERIES[outcome];
  const from = cells[0]?.momentText ?? "";
  const until = cells.at(-1)?.momentText ?? "";
  const isOneMoment = cells.length === 1;
  if (isOneMoment && !ofTheNight && first === TRIGGER_DAY) {
    return `on ${from} only`;
  }
  if (first <= (ofTheNight ? USUAL_FIRST_NIGHT : USUAL_FIRST_DAY)) {
    return `until ${until}`;
  }
  return isOneMoment ? `only ${from}` : `only from ${from} until ${until}`;
}

export function aftermathSentence(
  trigger: HabitKey,
  rows: readonly WordedRow[],
): string {
  const compared = rows.filter(({ cells }) =>
    cells.some(({ difference }) => difference !== null),
  );
  if (compared.length === 0) {
    return NO_AFTERMATH_READY;
  }
  const said = compared.flatMap(({ outcome, cells }) => {
    const stretch = firstClearStretch(cells);
    const start = stretch?.cells[0];
    return stretch === null || start === undefined
      ? []
      : [
          `${sideOfDifference(outcome, start.difference)} ${durationText(outcome, stretch)}`,
        ];
  });
  const { name } = HABITS[trigger];
  if (said.length === 0) {
    return `Nothing is clear yet after ${name}: no outcome shows a reliable difference.`;
  }
  const others =
    rows.filter(({ cells }) => cells.length > 0).length - said.length;
  const rest =
    others === 0
      ? ""
      : ` Nothing is clear for the other ${others === 1 ? "outcome" : "outcomes"}.`;
  return `Clear after ${name}: ${listed(said)}.${rest}`;
}
