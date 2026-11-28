import {
  type AlcoholFreeStretchResponse,
  alcoholFreeStretchResponseSchema,
} from "@lifeos/contracts";
import type { AlcoholFreeStretchView } from "../../application/drinks/get-alcohol-free-stretch.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";

export function toAlcoholFreeStretchResponse(
  stretch: AlcoholFreeStretchView,
): AlcoholFreeStretchResponse {
  if (stretch.state === "no_data") {
    return alcoholFreeStretchResponseSchema.parse({ state: stretch.state });
  }
  const { start, end } = stretch.longestStretch;
  return alcoholFreeStretchResponseSchema.parse({
    state: stretch.state,
    currentStretchStart: stretch.currentStretchStart.toISOString(),
    countedFrom: stretch.countedFrom,
    lastDrinkDay:
      stretch.lastDrinkDay === null
        ? null
        : formatCalendarDate(stretch.lastDrinkDay),
    longestStretch: {
      start: start.toISOString(),
      end: end === null ? null : end.toISOString(),
    },
  });
}
