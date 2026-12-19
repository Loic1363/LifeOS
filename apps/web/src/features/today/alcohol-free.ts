import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import {
  brusselsMoment,
  brusselsWallTime,
  stretchParts,
  toLocalDate,
} from "../../data";
import type { Wording } from "../../style";
import type { StretchTimerSlot } from "../../ui";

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
  wording: Wording,
): LongestStretchView {
  const { formatLongestStretch, formatStretchDates } = wording.formats;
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
  wording: Wording,
): AlcoholFreeView {
  const { formatStretch, stretchSlots } = wording.formats;
  const words = wording.messages.today.alcoholFree;
  if (stretch === undefined) {
    return { state: "loading" };
  }
  if (stretch.state === "no_data") {
    return { state: "no_data", message: words.noDrink };
  }
  const elapsed = stretchParts(new Date(stretch.currentStretchStart), now);
  const { start, end } = stretch.longestStretch;
  return {
    state: "counting",
    reading: formatStretch(elapsed),
    slots: stretchSlots(elapsed).map((slot) => ({
      ...slot,
      steady: slot.unit === wording.messages.formats.stretch.units.seconds,
    })),
    longest: longestStretchView(start, end, now, wording),
    origin:
      stretch.countedFrom === "fresh_start" ? words.sinceFreshStart : null,
  };
}
