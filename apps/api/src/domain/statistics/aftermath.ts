import {
  adjustedSeries,
  compareDays,
  protectionOver,
  valuesAt,
} from "./adjusted-comparison.js";
import type { Language } from "../language/language.js";
import { aftermathSentence } from "./aftermath-wording.js";
import { statisticsWordsOf } from "./statistics-words.js";
import type { DailySeries } from "./daily-values.js";
import {
  type Difference,
  type GroupAverage,
  groupAverage,
  readingState,
  sizeAgainst,
  usualSpread,
} from "./group-comparison.js";
import {
  type HabitDays,
  type HabitKey,
  habitDays,
  isHabitMeasuredWith,
  lagAfterHabit,
} from "./habits.js";
import { type ReadinessState, hasAnyValue } from "./series-links.js";
import {
  STATISTIC_SERIES,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import type { StatisticsPeriod } from "./statistics-period.js";
import {
  AFTERMATH_CALM_DAYS_BEFORE,
  AFTERMATH_DAYS,
} from "./statistics-thresholds.js";

export interface AftermathCell {
  readonly momentText: string;
  readonly after: GroupAverage;
  readonly difference: Difference | null;
  readonly strength: number;
}

export interface AftermathRow {
  readonly outcome: StatisticSeriesKey;
  readonly measuredTogether: boolean;
  readonly baseline: GroupAverage;
  readonly cells: readonly AftermathCell[];
}

export interface Aftermath {
  readonly trigger: HabitKey;
  readonly triggerDays: number;
  readonly state: ReadinessState;
  readonly sentence: string;
  readonly rows: readonly AftermathRow[];
}

const DAYS_AFTER = Array.from({ length: AFTERMATH_DAYS }, (_, day) => day);

function isFreeOver(
  trigger: HabitDays,
  from: number,
  through: number,
): boolean {
  for (let position = from; position <= through; position += 1) {
    if (trigger[position] !== false) {
      return false;
    }
  }
  return true;
}

export function positionsAfter(
  trigger: HabitDays,
  daysAfter: number,
): readonly number[] {
  return trigger.flatMap((held, position) =>
    held === true && isFreeOver(trigger, position + 1, position + daysAfter)
      ? [position + daysAfter]
      : [],
  );
}

export function baselinePositions(trigger: HabitDays): readonly number[] {
  return trigger.flatMap((_, position) =>
    isFreeOver(trigger, position - AFTERMATH_CALM_DAYS_BEFORE, position)
      ? [position]
      : [],
  );
}

function compareOutcome(
  outcome: StatisticSeriesKey,
  trigger: HabitKey,
  days: HabitDays,
  period: StatisticsPeriod,
  series: DailySeries,
  language: Language,
) {
  const isNight = STATISTIC_SERIES[outcome].ofTheNight;
  const shift = isNight ? lagAfterHabit(trigger) : 0;
  const shifted = (positions: readonly number[]): readonly number[] =>
    positions.map((position) => position + shift);
  const measured = adjustedSeries(period, series[outcome]);
  const usual = shifted(baselinePositions(days));
  const { dayMoments, nightMoments } = statisticsWordsOf(language);
  const moments = isNight ? nightMoments : dayMoments;
  return {
    outcome,
    baseline: groupAverage(valuesAt(usual, series[outcome])),
    spread: usualSpread(series[outcome]),
    cells: DAYS_AFTER.map((daysAfter) => {
      const { one, difference } = compareDays(
        measured,
        shifted(positionsAfter(days, daysAfter)),
        usual,
      );
      return {
        momentText: moments[daysAfter]?.text ?? "",
        after: one,
        difference,
      };
    }),
  };
}

function notCompared(outcome: StatisticSeriesKey): AftermathRow {
  return {
    outcome,
    measuredTogether: true,
    baseline: groupAverage([]),
    cells: [],
  };
}

export function aftermathOf(
  period: StatisticsPeriod,
  trigger: HabitKey,
  outcomes: readonly StatisticSeriesKey[],
  series: DailySeries,
  language: Language,
): Aftermath {
  const days = habitDays(trigger, series);
  const compared = outcomes
    .filter((outcome) => !isHabitMeasuredWith(trigger, outcome))
    .map((outcome) =>
      compareOutcome(outcome, trigger, days, period, series, language),
    );
  const withProtection = protectionOver(
    compared.flatMap(({ cells }) => cells.map(({ difference }) => difference)),
  );
  const rows = outcomes.map((outcome): AftermathRow => {
    const line = compared.find((each) => each.outcome === outcome);
    return line === undefined
      ? notCompared(outcome)
      : {
          outcome,
          measuredTogether: false,
          baseline: line.baseline,
          cells: line.cells.map((cell) => {
            const difference = withProtection(cell.difference);
            return {
              ...cell,
              difference,
              strength:
                difference?.clear === true
                  ? Math.min(1, sizeAgainst(difference, line.spread))
                  : 0,
            };
          }),
        };
  });
  return {
    trigger,
    triggerDays: days.filter((held) => held === true).length,
    state: readingState(
      hasAnyValue(series),
      rows.flatMap(({ cells }) => cells.map(({ difference }) => difference)),
    ),
    sentence: aftermathSentence(trigger, rows, language),
    rows,
  };
}
