import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { addDays, isBefore } from "../../data";
import type { Wording } from "../../style";
import type {
  DeltaDirection,
  DeltaTrend,
  KpiCardProps,
  KpiDelta,
} from "../../ui";
import { NO_VALUE } from "./day-kpis";

export const SLEEP_AVERAGE_NIGHTS = 7;
export const STEPS_COMPARED_DAYS = 7;
export const RESTING_COMPARED_DAYS = 30;
export const GARMIN_KPI_HISTORY_DAYS = RESTING_COMPARED_DAYS + 1;
export interface GarminKpiSources {
  readonly days: readonly GarminDay[] | undefined;
  readonly selectedDay: CalendarDateText | undefined;
  readonly today?: CalendarDateText | undefined;
}

type Preference = "higher" | "lower";

function trendOf(change: number): DeltaTrend {
  if (change === 0) {
    return "flat";
  }
  return change > 0 ? "up" : "down";
}

function directionOf(change: number, preference: Preference): DeltaDirection {
  if (change === 0) {
    return "neutral";
  }
  const wanted = preference === "higher" ? 1 : -1;
  return Math.sign(change) === wanted ? "positive" : "negative";
}

function deltaOf(
  change: number,
  preference: Preference,
  label: string,
): KpiDelta {
  return {
    direction: directionOf(change, preference),
    trend: trendOf(change),
    label,
  };
}

function dayOf(
  days: readonly GarminDay[],
  date: CalendarDateText,
): GarminDay | undefined {
  return days.find((day) => day.date === date);
}

function averageBefore(
  days: readonly GarminDay[],
  date: CalendarDateText,
  count: number,
  valueOf: (day: GarminDay) => number | null,
): number | null {
  const first = addDays(date, -count);
  const values = days
    .filter((day) => !isBefore(day.date, first) && isBefore(day.date, date))
    .flatMap((day) => {
      const value = valueOf(day);
      return value === null ? [] : [value];
    });
  return values.length === 0
    ? null
    : values.reduce((sum, value) => sum + value, 0) / values.length;
}

interface Measure {
  readonly name: "sleepScore" | "steps" | "restingHeartRate";
  readonly valueOf: (day: GarminDay) => number | null;
}

function isStillAccumulating({
  selectedDay,
  today,
}: GarminKpiSources): boolean {
  return today !== undefined && selectedDay === today;
}

function current(
  { days, selectedDay }: GarminKpiSources,
  measure: Measure,
):
  | { readonly kind: "pending" }
  | { readonly kind: "missing" }
  | {
      readonly kind: "known";
      readonly value: number;
      readonly days: readonly GarminDay[];
      readonly date: CalendarDateText;
    } {
  if (days === undefined || selectedDay === undefined) {
    return { kind: "pending" };
  }
  const day = dayOf(days, selectedDay);
  const value = day === undefined ? null : measure.valueOf(day);
  return value === null
    ? { kind: "missing" }
    : { kind: "known", value, days, date: selectedDay };
}

const SLEEP_SCORE: Measure = {
  name: "sleepScore",
  valueOf: (day) => day.sleep?.score ?? null,
};

const STEPS: Measure = { name: "steps", valueOf: (day) => day.steps };

const RESTING_HEART_RATE: Measure = {
  name: "restingHeartRate",
  valueOf: (day) => day.restingHeartRate,
};

function unknownKpi(
  measure: Measure,
  state: { readonly kind: "pending" } | { readonly kind: "missing" },
  wording: Wording,
): KpiCardProps {
  const words = wording.messages.today.kpis;
  return state.kind === "pending"
    ? { label: words[measure.name], value: NO_VALUE }
    : {
        label: words[measure.name],
        value: NO_VALUE,
        placeholder: words.noData,
      };
}

export function sleepScoreKpi(
  sources: GarminKpiSources,
  wording: Wording,
): KpiCardProps {
  const words = wording.messages.today.kpis;
  const state = current(sources, SLEEP_SCORE);
  if (state.kind !== "known") {
    return unknownKpi(SLEEP_SCORE, state, wording);
  }
  const label = words.sleepScore;
  const value = String(state.value);
  const average = averageBefore(
    state.days,
    state.date,
    SLEEP_AVERAGE_NIGHTS,
    SLEEP_SCORE.valueOf,
  );
  if (average === null) {
    return { label, value, comparison: words.noEarlierNights };
  }
  const change = Math.round(state.value - average);
  return {
    label,
    value,
    delta: deltaOf(change, "higher", String(Math.abs(change))),
    comparison: words.versusSevenDays,
  };
}

export function stepsKpi(
  sources: GarminKpiSources,
  wording: Wording,
): KpiCardProps {
  const { formatPercentage, stepsParts } = wording.formats;
  const words = wording.messages.today.kpis;
  const state = current(sources, STEPS);
  if (state.kind !== "known") {
    return unknownKpi(STEPS, state, wording);
  }
  const label = words.steps;
  const { value } = stepsParts(state.value);
  if (isStillAccumulating(sources)) {
    return { label, value, comparison: words.soFarToday };
  }
  const average = averageBefore(
    state.days,
    state.date,
    STEPS_COMPARED_DAYS,
    STEPS.valueOf,
  );
  if (average === null || average === 0) {
    return { label, value, comparison: words.noStepsLastWeek };
  }
  const fraction = (state.value - average) / average;
  const shown = Math.round(fraction * 1000) / 1000;
  return {
    label,
    value,
    delta: deltaOf(shown, "higher", formatPercentage(Math.abs(fraction))),
    comparison: words.versusLastWeek,
  };
}

export function restingHeartRateKpi(
  sources: GarminKpiSources,
  wording: Wording,
): KpiCardProps {
  const { heartRateParts } = wording.formats;
  const words = wording.messages.today.kpis;
  const state = current(sources, RESTING_HEART_RATE);
  if (state.kind !== "known") {
    return unknownKpi(RESTING_HEART_RATE, state, wording);
  }
  const label = words.restingHeartRate;
  const figure = heartRateParts(state.value);
  const average = averageBefore(
    state.days,
    state.date,
    RESTING_COMPARED_DAYS,
    RESTING_HEART_RATE.valueOf,
  );
  if (average === null) {
    return { label, ...figure, comparison: words.noEarlierDays };
  }
  const change = Math.round(state.value - average);
  return {
    label,
    ...figure,
    delta: deltaOf(change, "lower", String(Math.abs(change))),
    comparison: words.versusLastMonth,
  };
}

export function garminKpis(
  sources: GarminKpiSources,
  wording: Wording,
): readonly KpiCardProps[] {
  return [
    { ...sleepScoreKpi(sources, wording), marker: "sleep" },
    { ...stepsKpi(sources, wording), marker: "activity" },
    { ...restingHeartRateKpi(sources, wording), marker: "heart" },
  ];
}

export function withGarminKpis(
  manual: readonly KpiCardProps[],
  garmin: readonly KpiCardProps[],
): readonly KpiCardProps[] {
  return [...manual.slice(0, 1), ...garmin, ...manual.slice(1)];
}

export function garminHistoryRange(selectedDay: CalendarDateText): {
  readonly from: CalendarDateText;
  readonly to: CalendarDateText;
} {
  return {
    from: addDays(selectedDay, 1 - GARMIN_KPI_HISTORY_DAYS),
    to: selectedDay,
  };
}
