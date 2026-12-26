import type {
  AlcoholFreeStretchResponse,
  CalendarDateText,
  DaySummary,
  GarminDay,
  WeeklyTargetKey,
  WeeklyTargetsResponse,
} from "@lifeos/contracts";
import { isBefore, stretchParts } from "../../../data";
import type { AreaName, Wording } from "../../../style";
import type { KpiCardProps } from "../../../ui";
import { largestUnitsOf, measuredFigures } from "../atlas/atlas-key-figures";
import { shareOf } from "../atlas/atlas-targets";
import { NO_VALUE } from "../day-kpis";

const UNITS_SHOWN = 2;

export type MeasuredArea = "body" | "sleep" | "activity" | "heart";

export interface StretchUnitView {
  readonly key: string;
  readonly amount: string;
  readonly unit: string;
  readonly between: string;
  readonly text: string;
}

export type StripCell =
  | {
      readonly kind: "figure";
      readonly key: MeasuredArea;
      readonly area: AreaName;
      readonly label: string;
      readonly value: string;
      readonly unit: string | null;
    }
  | {
      readonly kind: "stretch";
      readonly key: "alcoholFree";
      readonly area: AreaName;
      readonly label: string;
      readonly units: readonly StretchUnitView[];
      readonly text: string;
    }
  | {
      readonly kind: "target";
      readonly key: WeeklyTargetKey;
      readonly area: AreaName;
      readonly label: string;
      readonly value: string;
      readonly rest: string;
      readonly fraction: number | null;
    };

export interface StripSources {
  readonly kpis: readonly KpiCardProps[];
  readonly stretch: AlcoholFreeStretchResponse | undefined;
  readonly targets: WeeklyTargetsResponse | undefined;
  readonly now: Date;
}

const TARGET_AREAS: Readonly<Record<WeeklyTargetKey, AreaName>> = {
  gym: "gym",
  englishEpisodes: "learning",
  reading: "learning",
  alcoholFreeDays: "drinks",
  running: "activity",
};

const LOADING_TARGETS: readonly WeeklyTargetKey[] = [
  "gym",
  "englishEpisodes",
  "reading",
  "alcoholFreeDays",
];

const MEASURED_LABELS: Readonly<
  Record<MeasuredArea, "weight" | "sleepScore" | "steps" | "restingHeartRate">
> = {
  body: "weight",
  sleep: "sleepScore",
  activity: "steps",
  heart: "restingHeartRate",
};

function isMeasuredArea(area: AreaName): area is MeasuredArea {
  return area in MEASURED_LABELS;
}

function measuredCells(
  kpis: readonly KpiCardProps[],
  wording: Wording,
): readonly StripCell[] {
  const words = wording.messages.studioToday.strip;
  return measuredFigures(kpis).flatMap(({ area, kpi }): StripCell[] => {
    if (!isMeasuredArea(area)) {
      return [];
    }
    return [
      {
        kind: "figure",
        key: area,
        area,
        label: words[MEASURED_LABELS[area]],
        value: kpi.value,
        unit: kpi.value === NO_VALUE ? null : (kpi.unit ?? null),
      },
    ];
  });
}

export function stretchUnits(
  stretch: AlcoholFreeStretchResponse | undefined,
  now: Date,
  wording: Wording,
): readonly StretchUnitView[] {
  if (stretch?.state !== "counting") {
    return [];
  }
  const { formatAmount, formatFigure } = wording.formats;
  const parts = stretchParts(new Date(stretch.currentStretchStart), now);
  return largestUnitsOf(parts, wording)
    .slice(0, UNITS_SHOWN)
    .map(({ amount, unit }) => {
      const figure = formatFigure(amount);
      const text = formatAmount(amount, unit);
      return {
        key: unit,
        amount: figure,
        unit,
        between: text.slice(figure.length, text.length - unit.length),
        text,
      };
    });
}

function stretchCell(
  stretch: AlcoholFreeStretchResponse | undefined,
  now: Date,
  wording: Wording,
): StripCell {
  const units = stretchUnits(stretch, now, wording);
  return {
    kind: "stretch",
    key: "alcoholFree",
    area: "drinks",
    label: wording.messages.studioToday.strip.alcoholFree,
    units,
    text:
      units.length === 0 ? NO_VALUE : units.map(({ text }) => text).join(" "),
  };
}

function targetRest(
  key: WeeklyTargetKey,
  target: number,
  wording: Wording,
): string {
  const {
    formatDays,
    formatEpisodeCount,
    formatKilometres,
    formatPageCount,
    formatSessionCount,
  } = wording.formats;
  const amount = {
    gym: formatSessionCount,
    englishEpisodes: formatEpisodeCount,
    reading: formatPageCount,
    alcoholFreeDays: formatDays,
    running: formatKilometres,
  }[key](target);
  return `/ ${amount}`;
}

function targetValue(
  key: WeeklyTargetKey,
  amount: number,
  wording: Wording,
): string {
  const { formatWholeNumber, kilometresParts } = wording.formats;
  return key === "running"
    ? kilometresParts(amount).value
    : formatWholeNumber(amount);
}

function targetCells(
  targets: WeeklyTargetsResponse | undefined,
  wording: Wording,
): readonly StripCell[] {
  const names = wording.messages.studioToday.strip.targets;
  if (targets === undefined) {
    return LOADING_TARGETS.map((key) => ({
      kind: "target",
      key,
      area: TARGET_AREAS[key],
      label: names[key],
      value: NO_VALUE,
      rest: "",
      fraction: null,
    }));
  }
  return targets.targets
    .filter((target) => target.key !== "running" || target.target > 0)
    .map((target) => ({
      kind: "target",
      key: target.key,
      area: TARGET_AREAS[target.key],
      label: names[target.key],
      value: targetValue(target.key, target.amount, wording),
      rest: targetRest(target.key, target.target, wording),
      fraction: shareOf(target.amount, target.target),
    }));
}

export function stripCells(
  { kpis, stretch, targets, now }: StripSources,
  wording: Wording,
): readonly StripCell[] {
  return [
    ...measuredCells(kpis, wording),
    stretchCell(stretch, now, wording),
    ...targetCells(targets, wording),
  ];
}

export interface SparklineSources {
  readonly summaries: readonly DaySummary[] | undefined;
  readonly garminDays: readonly GarminDay[] | undefined;
  readonly through: CalendarDateText | undefined;
  readonly days: number;
}

function latest<Item extends { readonly date: CalendarDateText }>(
  items: readonly Item[] | undefined,
  through: CalendarDateText | undefined,
  valueOf: (item: Item) => number | null,
  days: number,
): readonly number[] {
  if (items === undefined || through === undefined) {
    return [];
  }
  return [...items]
    .filter((item) => !isBefore(through, item.date))
    .sort((first, second) => first.date.localeCompare(second.date))
    .slice(-days)
    .flatMap((item) => {
      const value = valueOf(item);
      return value === null ? [] : [value];
    });
}

export function sparklineValues(
  area: MeasuredArea,
  { summaries, garminDays, through, days }: SparklineSources,
): readonly number[] {
  switch (area) {
    case "body":
      return latest(
        summaries,
        through,
        (day) => (day.weightEstimated ? null : day.weightKg),
        days,
      );
    case "sleep":
      return latest(
        garminDays,
        through,
        (day) => day.sleep?.score ?? null,
        days,
      );
    case "activity":
      return latest(garminDays, through, (day) => day.steps, days);
    case "heart":
      return latest(garminDays, through, (day) => day.restingHeartRate, days);
  }
}
