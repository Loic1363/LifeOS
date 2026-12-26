import type {
  CalendarDateText,
  DaySummary,
  LoggedWeight,
  WeightPlanResponse,
} from "@lifeos/contracts";
import { addDays } from "../src/data";
import type { BodyTabData } from "../src/features/areas/studio/body/body-tabs";

export const BODY_TODAY: CalendarDateText = "2026-12-16";
export const BODY_START: CalendarDateText = "2026-09-01";
export const BODY_TARGET_DATE: CalendarDateText = "2027-06-30";

export function datesFrom(
  from: CalendarDateText,
  to: CalendarDateText,
): readonly CalendarDateText[] {
  const dates: CalendarDateText[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    dates.push(date);
  }
  return dates;
}

export function weighIn(
  date: CalendarDateText,
  weightKg: number,
  estimated = false,
): LoggedWeight {
  return { date, weightKg, estimated };
}

export function steadyWeights(
  from: CalendarDateText,
  to: CalendarDateText,
  startKg: number,
  kgPerDay: number,
  skipped: (date: CalendarDateText, index: number) => boolean = () => false,
): readonly LoggedWeight[] {
  return datesFrom(from, to).flatMap((date, index) =>
    skipped(date, index)
      ? []
      : [weighIn(date, Math.round((startKg + kgPerDay * index) * 100) / 100)],
  );
}

export function daySummary(
  date: CalendarDateText,
  alcoholicDrinks = 0,
  logged = true,
): DaySummary {
  return {
    date,
    logged,
    weightKg: null,
    weightEstimated: false,
    mood: null,
    energy: null,
    outings: [],
    alcoholicDrinks,
    alcoholUnits: alcoholicDrinks,
    coffeeCups: 0,
    waterMl: 0,
    sodaMl: 0,
    alcoholicKcal: 0,
    sugaryKcal: 0,
    hasMemo: false,
  };
}

export function planResponse(
  change: Partial<WeightPlanResponse> = {},
): WeightPlanResponse {
  return {
    plan: {
      startDate: BODY_START,
      startWeightKg: 95,
      targetDate: BODY_TARGET_DATE,
      targetWeightKg: 85,
    },
    headline: { code: "on_track", tone: "positive" },
    points: [
      { date: BODY_START, fastKg: 95, slowKg: 95, middleKg: 95 },
      { date: "2026-12-01", fastKg: 91, slowKg: 93, middleKg: 92 },
      { date: BODY_TARGET_DATE, fastKg: 85, slowKg: 85, middleKg: 85 },
    ],
    journey: {
      startDate: BODY_START,
      startWeightKg: 95.4,
      latestDate: BODY_TODAY,
      latestWeightKg: 91.4,
      targetWeightKg: 85,
      progress: 0.4,
    },
    status: {
      date: BODY_TODAY,
      weightKg: 91.4,
      fastKg: 90.5,
      slowKg: 92.6,
      position: "inside",
      requiredKgPerWeek: -0.22,
    },
    corridorToday: { date: BODY_TODAY, fastKg: 90.5, slowKg: 92.6 },
    trend: {
      position: "on_track",
      kgPerWeek: -0.3,
      projectedDate: "2027-05-30",
      daysFromTargetDate: -31,
      points: [
        { date: "2026-11-18", weightKg: 92.6 },
        { date: BODY_TODAY, weightKg: 91.4 },
        { date: "2027-05-30", weightKg: 85 },
      ],
    },
    nextThreshold: null,
    ...change,
  };
}

export function noPlanResponse(): WeightPlanResponse {
  return planResponse({
    plan: null,
    headline: null,
    points: [],
    status: null,
    corridorToday: null,
    journey: {
      startDate: BODY_START,
      startWeightKg: 95.4,
      latestDate: BODY_TODAY,
      latestWeightKg: 91.4,
      targetWeightKg: null,
      progress: null,
    },
    trend: {
      position: null,
      kgPerWeek: -0.3,
      projectedDate: null,
      daysFromTargetDate: null,
      points: [],
    },
  });
}

export function bodyData(change: Partial<BodyTabData> = {}): BodyTabData {
  const weights = steadyWeights(
    BODY_START,
    BODY_TODAY,
    95.4,
    -4 / 106,
    (date, index) => index % 9 === 4,
  );
  const days = datesFrom(addDays(BODY_TODAY, -364), BODY_TODAY).map(
    (date, index) => daySummary(date, index % 7 === 5 ? 3 : 0),
  );
  return {
    today: BODY_TODAY,
    weights,
    plan: planResponse(),
    freshStartDate: null,
    days,
    ...change,
  };
}
