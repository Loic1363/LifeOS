import {
  STATISTICS_CHART_SERIES_COUNTS,
  STATISTICS_CHART_TYPES,
  STATISTICS_SERIES_FAR_FROM_ZERO,
  STATISTICS_STACKABLE_SERIES,
  STATISTICS_UNIT_OF_SERIES,
  type StatisticsChartType,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";

export const TYPE_LABELS: Readonly<Record<StatisticsChartType, string>> = {
  lines: "Lines",
  area: "Area",
  bars: "Bars",
  stackedBars: "Stacked bars",
};

export const TYPE_HINTS: Readonly<Record<StatisticsChartType, string>> = {
  lines:
    "Up to 4 series of any kind. Different units each get their own scale.",
  area: "1 or 2 series of the same unit, filled from zero.",
  bars: "Up to 4 series of the same unit, side by side, from zero.",
  stackedBars:
    "2 to 4 parts that add up to one whole: the sleep phases, or sleep and time awake.",
};

export const TYPE_OPTIONS = STATISTICS_CHART_TYPES.map((type) => ({
  value: type,
  label: TYPE_LABELS[type],
}));

export const FAR_FROM_ZERO = "Never near zero: use Lines";
export const OTHER_UNIT = "Another unit: use Lines";
export const NOT_A_PART = "Not part of a whole: use Lines or Bars";
export const COUNTED_TWICE = "Already counted in Sleep duration";
export const HOLDS_THE_PHASES = "Already holds the phases";

const SLEEP_AS_A_WHOLE: StatisticsSeriesKey = "sleepDuration";

export function mostSeriesText(type: StatisticsChartType): string {
  return `${String(STATISTICS_CHART_SERIES_COUNTS[type].most)} series at most`;
}

function stackReason(
  key: StatisticsSeriesKey,
  others: readonly StatisticsSeriesKey[],
): string | null {
  const stacks = STATISTICS_STACKABLE_SERIES.filter((stack) =>
    stack.includes(key),
  );
  if (stacks.length === 0) {
    return NOT_A_PART;
  }
  const stackable = others.filter((other) =>
    STATISTICS_STACKABLE_SERIES.some((stack) => stack.includes(other)),
  );
  if (stacks.some((stack) => stackable.every((each) => stack.includes(each)))) {
    return null;
  }
  return key === SLEEP_AS_A_WHOLE ? HOLDS_THE_PHASES : COUNTED_TWICE;
}

function unitReason(
  key: StatisticsSeriesKey,
  others: readonly StatisticsSeriesKey[],
): string | null {
  if (STATISTICS_SERIES_FAR_FROM_ZERO.includes(key)) {
    return FAR_FROM_ZERO;
  }
  const [first] = others.filter(
    (other) => !STATISTICS_SERIES_FAR_FROM_ZERO.includes(other),
  );
  return first === undefined ||
    STATISTICS_UNIT_OF_SERIES[first] === STATISTICS_UNIT_OF_SERIES[key]
    ? null
    : OTHER_UNIT;
}

export function misfitReason(
  type: StatisticsChartType,
  key: StatisticsSeriesKey,
  chosen: readonly StatisticsSeriesKey[],
): string | null {
  const place = chosen.indexOf(key);
  const others = place < 0 ? chosen : chosen.slice(0, place);
  if (type === "stackedBars") {
    const reason = stackReason(key, others);
    if (reason !== null) {
      return reason;
    }
  } else if (type !== "lines") {
    const reason = unitReason(key, others);
    if (reason !== null) {
      return reason;
    }
  }
  return others.length >= STATISTICS_CHART_SERIES_COUNTS[type].most
    ? mostSeriesText(type)
    : null;
}

export function sharesOneUnit(series: readonly StatisticsSeriesKey[]): boolean {
  return new Set(series.map((key) => STATISTICS_UNIT_OF_SERIES[key])).size <= 1;
}
