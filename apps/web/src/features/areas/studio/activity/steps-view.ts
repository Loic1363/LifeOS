import { addDays, toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  areaMarkOf,
  paddedScaleOf,
  type KeyFigureProps,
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
  averageBefore,
  byDateOf,
  datesEndingOn,
  highestOf,
  higherIsBrighterLevel,
  meanOf,
  presentReadings,
  readSteps,
  readingsOn,
  rollingAverageOn,
  signedTextOf,
  toneOf,
  weekdayOf,
  type QuartileBands,
} from "../garmin-tabs/garmin-tab-days";
import type { ActivityTabData } from "./activity-tabs";

export const STEP_REFERENCE = 10_000;
export const STEP_SEGMENT = 2_000;
export const STEP_SEGMENTS = STEP_REFERENCE / STEP_SEGMENT;
export const STEP_BANDS: QuartileBands = [7_000, 9_000, 11_000];
export const STEP_DAYS = 30;
export const WEEKDAY_DAYS = 84;
const STEP_SCALE_STEP = 2_000;
const STEPS_PER_THOUSAND = 1_000;
const BRIGHTEST_WEEKDAYS = 2;
const LABEL_EVERY = 7;
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const A_MONDAY = "2026-01-05";

export function stepsTextOf(steps: number, { formats }: Wording): string {
  return formats.stepsParts(steps).value;
}

export function todayStepsOf(data: ActivityTabData): number | null {
  return byDateOf(data.days).get(data.today)?.steps ?? null;
}

export interface StepsCounter {
  readonly value: string;
  readonly unit: string;
  readonly segmentsValue: number;
  readonly reading: string;
  readonly toned: TonedLine | null;
  readonly line: string | null;
}

export function stepsCounterOf(
  data: ActivityTabData,
  wording: Wording,
): StepsCounter {
  const words = wording.messages.studioActivityTabs.steps;
  const steps = todayStepsOf(data);
  const average = averageBefore(data.days, data.today, readSteps);
  const reference = stepsTextOf(STEP_REFERENCE, wording);
  if (steps === null) {
    return {
      value: "–",
      unit: words.unit(0),
      segmentsValue: 0,
      reading: words.noToday,
      toned: null,
      line: words.noToday,
    };
  }
  const difference =
    average === null ? null : Math.round(steps - average.value);
  return {
    value: stepsTextOf(steps, wording),
    unit: words.unit(steps),
    segmentsValue: Math.min(steps, STEP_REFERENCE),
    reading: words.segments(stepsTextOf(steps, wording), reference),
    toned:
      difference === null
        ? null
        : {
            lead: signedTextOf(
              difference,
              stepsTextOf(Math.abs(difference), wording),
            ),
            tone: toneOf(difference, "higher"),
            rest: words.versusAverage,
          },
    line: difference === null ? words.noAverage : null,
  };
}

export function stepsMarkLevel(steps: number): 1 | 2 | 3 | 4 {
  return higherIsBrighterLevel(steps, STEP_BANDS);
}

export function stepsMatrixOf(
  data: ActivityTabData,
  wording: Wording,
): GarminMatrix {
  const { messages } = wording;
  const words = messages.studioActivityTabs;
  const [second, third, fourth] = STEP_BANDS.map((band) =>
    stepsTextOf(band, wording),
  );
  const below = (band: number): string => stepsTextOf(band - 1, wording);
  return garminMatrixOf(
    {
      days: data.days,
      last: data.today,
      read: readSteps,
      markOf: (steps) => areaMarkOf(stepsMarkLevel(steps)),
      valueTextOf: (steps) => wording.formats.formatSteps(steps),
      entries: [
        {
          marks: [areaMarkOf(1)],
          label: words.steps.matrixKey.below(second ?? ""),
        },
        {
          marks: [areaMarkOf(2)],
          label: words.steps.matrixKey.between(
            second ?? "",
            below(STEP_BANDS[1]),
          ),
        },
        {
          marks: [areaMarkOf(3)],
          label: words.steps.matrixKey.between(
            third ?? "",
            below(STEP_BANDS[2]),
          ),
        },
        {
          marks: [areaMarkOf(4)],
          label: words.steps.matrixKey.atLeast(fourth ?? ""),
        },
        { marks: ["zero"], label: words.steps.noSteps },
      ],
      words: {
        ...words.matrix,
        noValue: words.steps.noSteps,
        legendLabel: words.steps.matrixKey.label,
      },
    },
    wording,
  );
}

export function stepsFiguresOf(
  data: ActivityTabData,
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const words = messages.studioActivityTabs.steps;
  const readings = readingsOn(
    byDateOf(data.days),
    datesEndingOn(data.today, STEP_DAYS),
    readSteps,
  );
  const average = averageBefore(data.days, data.today, readSteps);
  const best = highestOf(readings);
  const atReference = presentReadings(readings).filter(
    ({ value }) => value >= STEP_REFERENCE,
  ).length;
  return [
    average === null
      ? { label: words.averageLabel, value: "–", note: words.noAverage }
      : {
          label: words.averageLabel,
          value: stepsTextOf(Math.round(average.value), wording),
          unit: words.unit(Math.round(average.value)),
          ...(average.days < STEP_DAYS
            ? { note: words.averageNote(average.days) }
            : {}),
        },
    best === null
      ? { label: words.best, value: "–", note: words.noFigure }
      : {
          label: words.best,
          value: stepsTextOf(best.value, wording),
          unit: words.unit(best.value),
          note: formats.formatDate(toLocalDate(best.date)),
        },
    {
      label: words.atReference(stepsTextOf(STEP_REFERENCE, wording)),
      value: String(atReference),
      unit: words.ofDays(STEP_DAYS),
    },
  ];
}

export interface StepsLine {
  readonly points: readonly LinePoint[];
  readonly scale: LineScale;
  readonly summary: string;
  readonly empty: boolean;
}

export function thousandsOf(steps: number, wording: Wording): string {
  const words = wording.messages.studioActivityTabs.steps;
  const thousands = Math.round(steps / (STEPS_PER_THOUSAND / 10)) / 10;
  return words.thousands(
    Number.isInteger(thousands)
      ? wording.formats.formatFigure(thousands)
      : wording.formats.formatOneDecimal(thousands),
  );
}

export function stepsLineOf(
  data: ActivityTabData,
  wording: Wording,
): StepsLine {
  const { formats, messages } = wording;
  const words = messages.studioActivityTabs.steps;
  const byDate = byDateOf(data.days);
  const dates = datesEndingOn(data.today, STEP_DAYS);
  const readings = readingsOn(byDate, dates, readSteps);
  const points = readings.map(({ date, value }, index): LinePoint => {
    const average = rollingAverageOn(byDate, date, readSteps);
    const local = toLocalDate(date);
    return {
      key: date,
      title: formats.formatDate(local),
      value,
      average,
      valueText:
        value === null
          ? words.noSteps
          : words.dayValue(
              formats.formatSteps(value),
              average === null
                ? null
                : stepsTextOf(Math.round(average), wording),
            ),
      label:
        (dates.length - 1 - index) % LABEL_EVERY === 0
          ? formats.formatDayOfMonth(local)
          : undefined,
    };
  });
  const present = presentReadings(readings).map(({ value }) => value);
  const average = meanOf(present);
  return {
    points,
    scale: paddedScaleOf(
      [
        ...present,
        ...points.flatMap(({ average: rolling }) =>
          rolling === null ? [] : [rolling],
        ),
      ],
      STEP_SCALE_STEP,
      (value) => thousandsOf(value, wording),
      0,
    ),
    summary:
      average === null
        ? words.noPerDay
        : words.perDaySummary(
            present.length,
            stepsTextOf(Math.round(average), wording),
          ),
    empty: present.length === 0,
  };
}

export interface WeekdaySteps {
  readonly bars: readonly RoundedBar[];
  readonly scaleTop: number;
  readonly summary: string;
  readonly empty: boolean;
}

export function brightestOf(
  values: readonly (number | null)[],
  count: number,
): ReadonlySet<number> {
  return new Set(
    values
      .flatMap((value, index) => (value === null ? [] : [{ value, index }]))
      .sort(
        (left, right) => right.value - left.value || left.index - right.index,
      )
      .slice(0, count)
      .map(({ index }) => index),
  );
}

export function weekdayStepsOf(
  data: ActivityTabData,
  wording: Wording,
): WeekdaySteps {
  const { formats, messages } = wording;
  const words = messages.studioActivityTabs.steps;
  const readings = presentReadings(
    readingsOn(
      byDateOf(data.days),
      datesEndingOn(addDays(data.today, -1), WEEKDAY_DAYS),
      readSteps,
    ),
  );
  const byWeekday = WEEKDAYS.map((weekday) =>
    readings
      .filter(({ date }) => weekdayOf(date) === weekday)
      .map(({ value }) => value),
  );
  const averages = byWeekday.map((values) => meanOf(values));
  const brightest = brightestOf(averages, BRIGHTEST_WEEKDAYS);
  const nameOf = (weekday: number): string =>
    formats.formatWeekday(toLocalDate(addDays(A_MONDAY, weekday - 1)));
  const bars = WEEKDAYS.map((weekday, index): RoundedBar => {
    const average = averages[index] ?? null;
    const rounded = average === null ? null : Math.round(average);
    const name = nameOf(weekday);
    return {
      key: String(weekday),
      title: formats.formatCapitalized(
        formats.formatWeekdayInFull(
          toLocalDate(addDays(A_MONDAY, weekday - 1)),
        ),
      ),
      value: rounded,
      mark: brightest.has(index) ? areaMarkOf(4) : areaMarkOf(2),
      valueLabel: rounded === null ? "–" : thousandsOf(rounded, wording),
      label: name,
      shortLabel: name.slice(0, 1),
      strong: false,
      valueText:
        rounded === null
          ? words.noSteps
          : words.weekdayValue(
              formats.formatSteps(rounded),
              byWeekday[index]?.length ?? 0,
            ),
    };
  });
  const highest = Math.max(
    0,
    ...averages.flatMap((value) => (value === null ? [] : [value])),
  );
  const best = [...brightest][0];
  return {
    bars,
    scaleTop: Math.max(STEP_SCALE_STEP, highest),
    summary:
      best === undefined
        ? words.noWeekday
        : words.byWeekdaySummary(bars[best]?.title ?? ""),
    empty: readings.length === 0,
  };
}
