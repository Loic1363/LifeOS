import { addDays, isoWeekOf, toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  areaMarkOf,
  paddedScaleOf,
  type KeyFigureProps,
  type LegendEntry,
  type LinePoint,
  type LineScale,
  type RoundedBar,
  type TonedLine,
} from "../../../../ui";
import {
  garminMatrixOf,
  type GarminMatrix,
} from "../garmin-tabs/garmin-matrix";
import {
  DAYS_OF_A_WEEK,
  averageBefore,
  byDateOf,
  datesEndingOn,
  latestReading,
  lowerIsBrighterLevel,
  lowestOf,
  meanOf,
  mondaysEndingWith,
  presentReadings,
  quartileBandsOf,
  readResting,
  readingsOn,
  rollingAverageOn,
  signedTextOf,
  toneOf,
  type EarlierAverage,
  type Extreme,
  type QuartileBands,
} from "../garmin-tabs/garmin-tab-days";
import type { HeartTabData } from "./heart-tabs";

export const RESTING_DAYS = 90;
export const TREND_DAYS = 30;
export const RESTING_WEEKS = 8;
const RESTING_SCALE_STEP = 5;
const MONTH_START = "01";

export interface RestingNow {
  readonly latest: Extreme | null;
  readonly average: EarlierAverage | null;
}

export function restingNowOf(data: HeartTabData): RestingNow {
  const latest = latestReading(data.days, data.today, readResting);
  return {
    latest,
    average:
      latest === null
        ? null
        : averageBefore(data.days, latest.date, readResting),
  };
}

export interface RestingCounter {
  readonly value: string;
  readonly toned: TonedLine | null;
  readonly line: string | null;
}

export function restingCounterOf(
  data: HeartTabData,
  wording: Wording,
): RestingCounter {
  const { formats, messages } = wording;
  const words = messages.studioHeartTabs;
  const { latest, average } = restingNowOf(data);
  if (latest === null) {
    return { value: "–", toned: null, line: words.resting.noLatest };
  }
  const difference =
    average === null ? null : Math.round(latest.value - average.value);
  return {
    value: formats.formatFigure(latest.value),
    toned:
      difference === null
        ? null
        : {
            lead: signedTextOf(
              difference,
              formats.formatFigure(Math.abs(difference)),
            ),
            tone: toneOf(difference, "lower"),
            rest: words.versusAverage,
          },
    line:
      difference === null
        ? words.noAverage
        : latest.date === data.today
          ? null
          : words.resting.on(formats.formatDate(toLocalDate(latest.date))),
  };
}

export interface RestingLine {
  readonly points: readonly LinePoint[];
  readonly scale: LineScale;
  readonly summary: string;
  readonly empty: boolean;
}

export function restingLineOf(
  data: HeartTabData,
  wording: Wording,
): RestingLine {
  const { formats, messages } = wording;
  const words = messages.studioHeartTabs.resting;
  const byDate = byDateOf(data.days);
  const readings = readingsOn(
    byDate,
    datesEndingOn(data.today, RESTING_DAYS),
    readResting,
  );
  const points = readings.map(({ date, value }): LinePoint => {
    const average = rollingAverageOn(byDate, date, readResting);
    const local = toLocalDate(date);
    return {
      key: date,
      title: formats.formatDate(local),
      value,
      average,
      valueText:
        value === null
          ? words.noValue
          : words.dayValue(
              formats.formatHeartRate(value),
              average === null ? null : formats.formatHeartRate(average),
            ),
      label:
        date.slice(8) === MONTH_START ? formats.formatMonth(local) : undefined,
    };
  });
  const present = presentReadings(readings).map(({ value }) => value);
  const average = meanOf(present);
  return {
    points,
    scale: paddedScaleOf(present, RESTING_SCALE_STEP, (value) =>
      formats.formatFigure(value),
    ),
    summary:
      average === null
        ? words.noLine
        : words.lineSummary(present.length, formats.formatHeartRate(average)),
    empty: present.length === 0,
  };
}

export function restingTrendOf(data: HeartTabData): number | null {
  const { average } = restingNowOf(data);
  const first = presentReadings(
    readingsOn(
      byDateOf(data.days),
      datesEndingOn(addDays(data.today, TREND_DAYS - RESTING_DAYS), TREND_DAYS),
      readResting,
    ),
  ).map(({ value }) => value);
  const earlier = meanOf(first);
  return average === null || earlier === null
    ? null
    : Math.round(average.value - earlier);
}

export function restingFiguresOf(
  data: HeartTabData,
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const words = messages.studioHeartTabs;
  const { average } = restingNowOf(data);
  const lowest = lowestOf(
    readingsOn(
      byDateOf(data.days),
      datesEndingOn(data.today, RESTING_DAYS),
      readResting,
    ),
  );
  const trend = restingTrendOf(data);
  return [
    average === null
      ? { label: words.average, value: "–", note: words.noAverage }
      : { label: words.average, ...formats.heartRateParts(average.value) },
    lowest === null
      ? { label: words.resting.lowest, value: "–", note: words.resting.noLine }
      : {
          label: words.resting.lowest,
          ...formats.heartRateParts(lowest.value),
          note: formats.formatDate(toLocalDate(lowest.date)),
        },
    trend === null
      ? {
          label: words.resting.trend,
          value: "–",
          note: words.resting.noTrend,
        }
      : {
          label: words.resting.trend,
          value: signedTextOf(trend, formats.formatFigure(Math.abs(trend))),
          unit: formats.heartRateParts(0).unit,
          note: words.resting.trendNote,
          tone: toneOf(trend, "lower"),
          info: {
            label: words.resting.trendInfo,
            text: words.resting.trendText,
          },
        },
  ];
}

export function restingBandsOf(data: HeartTabData): QuartileBands | null {
  return quartileBandsOf(
    presentReadings(
      readingsOn(
        byDateOf(data.days),
        datesEndingOn(data.today, RESTING_DAYS),
        readResting,
      ),
    ).map(({ value }) => value),
  );
}

export function restingKeyOf(
  bands: QuartileBands | null,
  wording: Wording,
): readonly LegendEntry[] {
  const words = wording.messages.studioHeartTabs.resting.matrixKey;
  const figure = wording.formats.formatFigure;
  if (bands === null) {
    return [];
  }
  const [first, second, third] = bands;
  const entries: LegendEntry[] = [
    { marks: [areaMarkOf(4)], label: words.atMost(figure(first)) },
  ];
  if (second > first) {
    entries.push({
      marks: [areaMarkOf(3)],
      label:
        second === first + 1
          ? figure(second)
          : words.between(figure(first + 1), figure(second)),
    });
  }
  if (third > second) {
    entries.push({
      marks: [areaMarkOf(2)],
      label:
        third === second + 1
          ? figure(third)
          : words.between(figure(second + 1), figure(third)),
    });
  }
  entries.push({ marks: [areaMarkOf(1)], label: words.above(figure(third)) });
  return entries;
}

export function restingMatrixOf(
  data: HeartTabData,
  wording: Wording,
): GarminMatrix {
  const words = wording.messages.studioHeartTabs;
  const bands = restingBandsOf(data);
  return garminMatrixOf(
    {
      days: data.days,
      last: data.today,
      read: readResting,
      markOf: (value) =>
        bands === null
          ? "zero"
          : areaMarkOf(lowerIsBrighterLevel(value, bands)),
      valueTextOf: (value) => wording.formats.formatHeartRate(value),
      entries: [
        ...restingKeyOf(bands, wording),
        { marks: ["zero"], label: words.resting.noValue },
      ],
      words: {
        ...words.matrix,
        noValue: words.resting.noValue,
        legendLabel: words.resting.matrixKey.label,
      },
    },
    wording,
  );
}

export interface WeekAverageBars {
  readonly bars: readonly RoundedBar[];
  readonly scaleTop: number;
  readonly summary: string;
  readonly empty: boolean;
}

export function restingWeeksOf(
  data: HeartTabData,
  wording: Wording,
): WeekAverageBars {
  const { formats, messages } = wording;
  const words = messages.studioHeartTabs;
  const byDate = byDateOf(data.days);
  const mondays = mondaysEndingWith(data.today, RESTING_WEEKS);
  const bars = mondays.map((monday, index): RoundedBar => {
    const current = index === mondays.length - 1;
    const values = presentReadings(
      readingsOn(
        byDate,
        datesEndingOn(
          addDays(monday, DAYS_OF_A_WEEK - 1),
          DAYS_OF_A_WEEK,
        ).filter((date) => date <= data.today),
        readResting,
      ),
    ).map(({ value }) => value);
    const average = meanOf(values);
    const rounded = average === null ? null : Math.round(average);
    const week = toLocalDate(monday);
    const label = formats.formatWeekNumber(isoWeekOf(monday));
    return {
      key: monday,
      title: `${label} · ${formats.formatDayMonth(week)}`,
      value: rounded,
      mark: current ? areaMarkOf(4) : areaMarkOf(2),
      valueLabel: rounded === null ? "–" : formats.formatFigure(rounded),
      label,
      shortLabel: label.replace(/\D/g, ""),
      strong: current,
      valueText:
        rounded === null
          ? words.resting.noValue
          : words.weekValue(
              formats.formatHeartRate(rounded),
              values.length,
              current,
            ),
    };
  });
  const values = bars.flatMap(({ value }) => (value === null ? [] : [value]));
  return {
    bars,
    scaleTop: Math.max(1, ...values),
    summary:
      values.length === 0
        ? words.resting.noWeekly
        : words.resting.weeklySummary(values.length),
    empty: values.length === 0,
  };
}
