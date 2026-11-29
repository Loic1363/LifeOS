import { type SettledOccurrence, settledOccurrences } from "./occurrence.js";
import type { PlanTimeline } from "./plan-day.js";

export function settledHomeOccurrences(
  timelines: readonly PlanTimeline[],
): readonly SettledOccurrence[] {
  return timelines
    .filter(({ plan }) => plan.category === "home")
    .flatMap(({ timeline }) => settledOccurrences(timeline));
}
