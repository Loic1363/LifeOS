import { brusselsMoment } from "../../../data";

export type GreetingPeriod = "morning" | "afternoon" | "evening" | "night";

export const PERIOD_START_HOURS: Readonly<Record<GreetingPeriod, number>> = {
  morning: 5,
  afternoon: 12,
  evening: 18,
  night: 22,
};

const MINUTES_PER_HOUR = 60;

export function periodAt(hour: number): GreetingPeriod {
  if (hour >= PERIOD_START_HOURS.night || hour < PERIOD_START_HOURS.morning) {
    return "night";
  }
  if (hour >= PERIOD_START_HOURS.evening) {
    return "evening";
  }
  return hour >= PERIOD_START_HOURS.afternoon ? "afternoon" : "morning";
}

export function periodOf(instant: Date): GreetingPeriod {
  return periodAt(
    Math.floor(brusselsMoment(instant).minute / MINUTES_PER_HOUR),
  );
}
