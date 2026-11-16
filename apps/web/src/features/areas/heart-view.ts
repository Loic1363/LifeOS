import { CHART_WINDOWS, type GarminDay } from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import { formatHeartRate } from "../../style";
import type { ChartBar, LineSeries, TimeDomain } from "../../ui";
import {
  averageOf,
  garminDayBar,
  lastDays,
  periodOfDays,
  presentValues,
} from "./garmin-view";

export const RESTING_DAYS = CHART_WINDOWS.restingHeartRateDays;
export const STRESS_DAYS = CHART_WINDOWS.stressDays;

export interface HeartView {
  readonly hasData: boolean;
  readonly resting: readonly LineSeries[];
  readonly restingDomain: TimeDomain | null;
  readonly restingSummary: string;
  readonly stress: readonly ChartBar[];
  readonly stressSummary: string;
  readonly bodyBattery: readonly ChartBar[];
  readonly bodyBatterySummary: string;
}

function restingSummary(days: readonly GarminDay[]): string {
  const values = presentValues(days, (day) => day.restingHeartRate);
  const average = averageOf(values);
  const latest = values.at(-1);
  if (average === null || latest === undefined) {
    return `${periodOfDays(days)}: no resting heart rate.`;
  }
  return `${periodOfDays(days)}: on average ${formatHeartRate(average)} at rest, ${formatHeartRate(latest)} on the latest day.`;
}

function stressSummary(days: readonly GarminDay[]): string {
  const average = averageOf(presentValues(days, (day) => day.averageStress));
  return average === null
    ? `${periodOfDays(days)}: no stress level.`
    : `${periodOfDays(days)}: an average stress level of ${String(Math.round(average))} out of 100.`;
}

function bodyBatterySummary(days: readonly GarminDay[]): string {
  const lows = presentValues(days, (day) => day.bodyBatteryLowest);
  const highs = presentValues(days, (day) => day.bodyBatteryHighest);
  const low = averageOf(lows);
  const high = averageOf(highs);
  return low === null || high === null
    ? `${periodOfDays(days)}: no Body Battery.`
    : `${periodOfDays(days)}: Body Battery from ${String(Math.round(low))} to ${String(Math.round(high))} on an average day.`;
}

function bodyBatteryBar(day: GarminDay): ChartBar {
  const { bodyBatteryLowest: low, bodyBatteryHighest: high } = day;
  if (low === null || high === null) {
    return garminDayBar(day, 0, "No Body Battery recorded");
  }
  return garminDayBar(day, high, `${String(low)}–${String(high)}`, { low });
}

export function heartView(days: readonly GarminDay[]): HeartView {
  const restingDays = lastDays(days, RESTING_DAYS);
  const recentDays = lastDays(days, STRESS_DAYS);
  const first = restingDays[0];
  const last = restingDays.at(-1);
  return {
    hasData: restingDays.some(
      (day) =>
        day.restingHeartRate !== null ||
        day.averageStress !== null ||
        day.bodyBatteryHighest !== null,
    ),
    resting: [
      {
        id: "resting",
        label: "Resting heart rate",
        points: restingDays.flatMap((day) =>
          day.restingHeartRate === null
            ? []
            : [{ date: toLocalDate(day.date), value: day.restingHeartRate }],
        ),
      },
    ],
    restingDomain:
      first === undefined || last === undefined
        ? null
        : { from: toLocalDate(first.date), to: toLocalDate(last.date) },
    restingSummary: restingSummary(restingDays),
    stress: recentDays.map((day) =>
      day.averageStress === null
        ? garminDayBar(day, 0, "No stress recorded")
        : garminDayBar(day, day.averageStress, String(day.averageStress)),
    ),
    stressSummary: stressSummary(recentDays),
    bodyBattery: recentDays.map(bodyBatteryBar),
    bodyBatterySummary: bodyBatterySummary(recentDays),
  };
}
