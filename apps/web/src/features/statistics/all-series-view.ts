import type {
  StatisticsInsightsResponse,
  StatisticsSeriesKey,
} from "@lifeos/contracts";
import { formatShortStatistic, formatStatistic } from "../../style";
import type { RowSeries } from "../../ui";
import { daysText, type AskedPeriod } from "./insights-period";
import { SERIES_GROUPS, startsAtZero } from "./series-catalogue";
import { SHORTEST_PERIOD, rangeText } from "./insights-view";

export const BOARD_TITLE = "All series together";
export const PRESETS_LABEL = "Presets";
export const LEGEND_LABEL = "Series of the chart";
export const ROWS_TITLE = "Series one by one";
export const NO_SERIES_SELECTED =
  "No series is switched on. Choose a preset or a series.";
export const NO_VALUE_SELECTED =
  "No value in this period for the series switched on.";
export const NO_VALUE_IN_PERIOD = "No value in this period";
export const DAILY_NOTE = "Daily values: a day without a value is a gap.";
export const AVERAGED_NOTE =
  "7-day averages: with fewer than 4 values in 7 days, the line has a gap.";
export const OWN_SCALE_NOTE =
  "Each line runs from its own lowest to its own highest value.";
export const FEW_DAYS = 7;

export interface BoardSeries extends RowSeries {
  readonly key: StatisticsSeriesKey;
  readonly range: string;
}

export function boardSeries(
  answer: Pick<StatisticsInsightsResponse, "series">,
): readonly BoardSeries[] {
  return SERIES_GROUPS.flatMap((group) =>
    group.series.flatMap((entry) => {
      const series = answer.series.find(({ key }) => key === entry.key);
      if (series === undefined) {
        return [];
      }
      const { unit, values, averages } = series;
      return [
        {
          ...entry,
          values,
          averages,
          range: rangeText(series),
          fromZero: startsAtZero(entry.key),
          formatValue: (value: number) => formatStatistic(value, unit),
          formatTick: (value: number) => formatShortStatistic(value, unit),
        },
      ];
    }),
  );
}

export function smoothingNote(
  asked: AskedPeriod,
  answer: Pick<StatisticsInsightsResponse, "days" | "series"> | undefined,
): string {
  const averaged =
    answer === undefined
      ? asked !== SHORTEST_PERIOD
      : answer.series.some(({ averages }) => averages !== null);
  return averaged ? AVERAGED_NOTE : DAILY_NOTE;
}

export function fewDaysNote({
  days,
}: Pick<StatisticsInsightsResponse, "days">): string | null {
  return days < FEW_DAYS
    ? `Only ${daysText(days)} since your start date: the lines grow as days are logged.`
    : null;
}

export function legendNote(
  asked: AskedPeriod,
  answer: Pick<StatisticsInsightsResponse, "days" | "series"> | undefined,
): string {
  const few = answer === undefined ? null : fewDaysNote(answer);
  return [
    smoothingNote(asked, answer),
    OWN_SCALE_NOTE,
    ...(few === null ? [] : [few]),
  ].join(" ");
}
