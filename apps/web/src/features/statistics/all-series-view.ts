import type {
  StatisticsInsightsResponse,
  StatisticsSeriesKey,
} from "@lifeos/contracts";
import type { Wording } from "../../style";
import type { RowSeries } from "../../ui";
import type { AskedPeriod } from "./insights-period";
import { seriesGroups, startsAtZero } from "./series-catalogue";
import { SHORTEST_PERIOD, rangeText } from "./insights-view";

export const FEW_DAYS = 7;

export interface BoardSeries extends RowSeries {
  readonly key: StatisticsSeriesKey;
  readonly range: string;
}

export function boardSeries(
  answer: Pick<StatisticsInsightsResponse, "series">,
  wording: Wording,
): readonly BoardSeries[] {
  const { formatShortStatistic, formatStatistic } = wording.formats;
  return seriesGroups(wording).flatMap((group) =>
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
          range: rangeText(series, wording),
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
  wording: Wording,
): string {
  const words = wording.messages.statistics.board;
  const averaged =
    answer === undefined
      ? asked !== SHORTEST_PERIOD
      : answer.series.some(({ averages }) => averages !== null);
  return averaged ? words.averagedNote : words.dailyNote;
}

export function fewDaysNote(
  { days }: Pick<StatisticsInsightsResponse, "days">,
  wording: Wording,
): string | null {
  const words = wording.messages.statistics.board;
  return days < FEW_DAYS ? words.fewDays(days) : null;
}

export function legendNote(
  asked: AskedPeriod,
  answer: Pick<StatisticsInsightsResponse, "days" | "series"> | undefined,
  wording: Wording,
): string {
  const words = wording.messages.statistics.board;
  const few = answer === undefined ? null : fewDaysNote(answer, wording);
  return [
    smoothingNote(asked, answer, wording),
    words.ownScaleNote,
    ...(few === null ? [] : [few]),
  ].join(" ");
}
