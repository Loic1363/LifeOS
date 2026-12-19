import {
  STATISTICS_CHART_SERIES_COUNTS,
  STATISTICS_CHART_TYPES,
  STATISTICS_SERIES_FAR_FROM_ZERO,
  STATISTICS_STACKABLE_SERIES,
  STATISTICS_UNIT_OF_SERIES,
  type StatisticsChartType,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import type { Wording } from "../../style";

export interface TypeOption {
  readonly value: StatisticsChartType;
  readonly label: string;
}

export function typeOptions({ messages }: Wording): readonly TypeOption[] {
  const { types } = messages.statistics.editor;
  return STATISTICS_CHART_TYPES.map((type) => ({
    value: type,
    label: types[type],
  }));
}

const SLEEP_AS_A_WHOLE: StatisticsSeriesKey = "sleepDuration";

export function mostSeriesText(
  type: StatisticsChartType,
  wording: Wording,
): string {
  const words = wording.messages.statistics.editor;
  return words.mostSeries(STATISTICS_CHART_SERIES_COUNTS[type].most);
}

function stackReason(
  key: StatisticsSeriesKey,
  others: readonly StatisticsSeriesKey[],
  wording: Wording,
): string | null {
  const words = wording.messages.statistics.editor;
  const stacks = STATISTICS_STACKABLE_SERIES.filter((stack) =>
    stack.includes(key),
  );
  if (stacks.length === 0) {
    return words.notAPart;
  }
  const stackable = others.filter((other) =>
    STATISTICS_STACKABLE_SERIES.some((stack) => stack.includes(other)),
  );
  if (stacks.some((stack) => stackable.every((each) => stack.includes(each)))) {
    return null;
  }
  return key === SLEEP_AS_A_WHOLE ? words.holdsThePhases : words.countedTwice;
}

function unitReason(
  key: StatisticsSeriesKey,
  others: readonly StatisticsSeriesKey[],
  wording: Wording,
): string | null {
  const words = wording.messages.statistics.editor;
  if (STATISTICS_SERIES_FAR_FROM_ZERO.includes(key)) {
    return words.farFromZero;
  }
  const [first] = others.filter(
    (other) => !STATISTICS_SERIES_FAR_FROM_ZERO.includes(other),
  );
  return first === undefined ||
    STATISTICS_UNIT_OF_SERIES[first] === STATISTICS_UNIT_OF_SERIES[key]
    ? null
    : words.otherUnit;
}

export function misfitReason(
  type: StatisticsChartType,
  key: StatisticsSeriesKey,
  chosen: readonly StatisticsSeriesKey[],
  wording: Wording,
): string | null {
  const place = chosen.indexOf(key);
  const others = place < 0 ? chosen : chosen.slice(0, place);
  if (type === "stackedBars") {
    const reason = stackReason(key, others, wording);
    if (reason !== null) {
      return reason;
    }
  } else if (type !== "lines") {
    const reason = unitReason(key, others, wording);
    if (reason !== null) {
      return reason;
    }
  }
  return others.length >= STATISTICS_CHART_SERIES_COUNTS[type].most
    ? mostSeriesText(type, wording)
    : null;
}

export function sharesOneUnit(series: readonly StatisticsSeriesKey[]): boolean {
  return new Set(series.map((key) => STATISTICS_UNIT_OF_SERIES[key])).size <= 1;
}
