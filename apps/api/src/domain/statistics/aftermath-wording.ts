import type { Language } from "../language/language.js";
import { sideOfDifference } from "./difference-wording.js";
import type { Difference } from "./group-comparison.js";
import type { HabitKey } from "./habits.js";
import {
  STATISTIC_SERIES,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import {
  ADJUSTMENT_MINIMUM_DAYS,
  COMPARISON_MINIMUM_DAYS,
} from "./statistics-thresholds.js";
import { statisticsWordsOf } from "./statistics-words.js";

interface WordedCell {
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

export function aftermathNotReady(language: Language): string {
  return statisticsWordsOf(language).aftermathNotReady(
    COMPARISON_MINIMUM_DAYS,
    ADJUSTMENT_MINIMUM_DAYS,
  );
}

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
  language: Language,
): string {
  const { ofTheNight } = STATISTIC_SERIES[outcome];
  const { dayMoments, nightMoments, onlyAt, onlyBetween, until } =
    statisticsWordsOf(language);
  const moments = ofTheNight ? nightMoments : dayMoments;
  const start = moments[first];
  const end = moments[first + cells.length - 1];
  if (start === undefined || end === undefined) {
    return "";
  }
  const isOneMoment = cells.length === 1;
  if (isOneMoment && !ofTheNight && first === TRIGGER_DAY) {
    return onlyAt(start);
  }
  if (first <= (ofTheNight ? USUAL_FIRST_NIGHT : USUAL_FIRST_DAY)) {
    return until(end);
  }
  return isOneMoment ? onlyAt(start) : onlyBetween(start, end);
}

export function aftermathSentence(
  trigger: HabitKey,
  rows: readonly WordedRow[],
  language: Language,
): string {
  const compared = rows.filter(({ cells }) =>
    cells.some(({ difference }) => difference !== null),
  );
  if (compared.length === 0) {
    return aftermathNotReady(language);
  }
  const effects = compared.flatMap(({ outcome, cells }) => {
    const stretch = firstClearStretch(cells);
    const start = stretch?.cells[0];
    return stretch === null || start === undefined
      ? []
      : [
          `${sideOfDifference(outcome, start.difference, language)} ${durationText(outcome, stretch, language)}`,
        ];
  });
  const { habits, clearAfter, nothingClearAfter } = statisticsWordsOf(language);
  const { name } = habits[trigger];
  return effects.length === 0
    ? nothingClearAfter(name)
    : clearAfter(
        name,
        effects,
        rows.filter(({ cells }) => cells.length > 0).length - effects.length,
      );
}
