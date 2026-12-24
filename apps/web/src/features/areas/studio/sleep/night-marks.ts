import type { CalendarDateText, DayMark } from "@lifeos/contracts";
import { addDays } from "../../../../data";
import type { Wording } from "../../../../style";
import type { NightMarker } from "../../../../ui";

export const MARKER_PRIORITY: readonly NightMarker[] = [
  "star",
  "sun",
  "people",
  "glass",
];

export interface NightReason {
  readonly marker: NightMarker;
  readonly text: string;
}

export interface NightMark {
  readonly marker: NightMarker;
  readonly reasons: readonly string[];
}

export function dayANightStartsOn(night: CalendarDateText): CalendarDateText {
  return addDays(night, -1);
}

export function reasonsOf(
  mark: DayMark,
  { messages }: Wording,
): readonly NightReason[] {
  const words = messages.studioSleepTabs.lastNight.reasons;
  const reasons: NightReason[] = [
    ...mark.publicDays.map(({ key }): NightReason => ({
      marker: "star",
      text: words.publicDays[key],
    })),
  ];
  if (mark.dayOff) {
    reasons.push({ marker: "sun", text: words.dayOff });
  }
  if (mark.outings > 0) {
    reasons.push({ marker: "people", text: words.outings(mark.outings) });
  }
  if (mark.alcoholicDrinks > 0) {
    reasons.push({
      marker: "glass",
      text: words.drinks(mark.alcoholicDrinks),
    });
  }
  return [...reasons].sort(
    (left, right) =>
      MARKER_PRIORITY.indexOf(left.marker) -
      MARKER_PRIORITY.indexOf(right.marker),
  );
}

export function nightMarksOf(
  nights: readonly CalendarDateText[],
  dayMarks: readonly DayMark[],
  wording: Wording,
): ReadonlyMap<CalendarDateText, NightMark> {
  const byDay = new Map(dayMarks.map((mark) => [mark.date, mark]));
  const marks = new Map<CalendarDateText, NightMark>();
  for (const night of nights) {
    const mark = byDay.get(dayANightStartsOn(night));
    const reasons = mark === undefined ? [] : reasonsOf(mark, wording);
    const [first] = reasons;
    if (first !== undefined) {
      marks.set(night, {
        marker: first.marker,
        reasons: reasons.map(({ text }) => text),
      });
    }
  }
  return marks;
}
