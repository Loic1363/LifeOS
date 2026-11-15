import {
  type AlcoholFreeStretchResponse,
  alcoholFreeStretchResponseSchema,
} from "@lifeos/contracts";
import type { AlcoholFreeStretch } from "../../domain/day/alcohol-free-stretch.js";

export function toAlcoholFreeStretchResponse(
  stretch: AlcoholFreeStretch,
): AlcoholFreeStretchResponse {
  if (stretch.state === "no_data") {
    return alcoholFreeStretchResponseSchema.parse({ state: stretch.state });
  }
  const { start, end } = stretch.longestStretch;
  return alcoholFreeStretchResponseSchema.parse({
    state: stretch.state,
    currentStretchStart: stretch.currentStretchStart.toISOString(),
    longestStretch: {
      start: start.toISOString(),
      end: end === null ? null : end.toISOString(),
    },
  });
}
