import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import {
  brusselsMoment,
  brusselsWallTime,
  stretchParts,
  toLocalDate,
} from "../../data";
import {
  formatLongestStretch,
  formatStretch,
  formatStretchDates,
  stretchSlots,
} from "../../style";
import type { StretchTimerSlot } from "../../ui";

export const ALCOHOL_FREE_LABEL = "Alcohol-free for";
export const LONGEST_STRETCH_LABEL = "Longest stretch";
export const NO_DRINK_LOGGED = "No drink logged yet";
export const SINCE_FRESH_START = "since your fresh start";
export const SECONDS_UNIT = "s";

export interface LongestStretchView {
  readonly duration: string;
  readonly dates: string;
}

export type AlcoholFreeView =
  | { readonly state: "loading" }
  | { readonly state: "no_data"; readonly message: string }
  | {
      readonly state: "counting";
      readonly reading: string;
      readonly slots: readonly StretchTimerSlot[];
      readonly longest: LongestStretchView;
      readonly origin: string | null;
    };

function brusselsDay(instant: Date): Date {
  return toLocalDate(brusselsMoment(instant).date);
}

function longestStretchView(
  startText: string,
  endText: string | null,
  now: Date,
): LongestStretchView {
  const start = new Date(startText);
  const end = endText === null ? null : new Date(endText);
  return {
    duration: formatLongestStretch(stretchParts(start, end ?? now)),
    dates: formatStretchDates(
      brusselsDay(start),
      end === null ? null : brusselsDay(end),
      brusselsWallTime(now).year,
    ),
  };
}

export function alcoholFreeView(
  stretch: AlcoholFreeStretchResponse | undefined,
  now: Date,
): AlcoholFreeView {
  if (stretch === undefined) {
    return { state: "loading" };
  }
  if (stretch.state === "no_data") {
    return { state: "no_data", message: NO_DRINK_LOGGED };
  }
  const elapsed = stretchParts(new Date(stretch.currentStretchStart), now);
  const { start, end } = stretch.longestStretch;
  return {
    state: "counting",
    reading: formatStretch(elapsed),
    slots: stretchSlots(elapsed).map((slot) => ({
      ...slot,
      steady: slot.unit === SECONDS_UNIT,
    })),
    longest: longestStretchView(start, end, now),
    origin: stretch.countedFrom === "fresh_start" ? SINCE_FRESH_START : null,
  };
}
