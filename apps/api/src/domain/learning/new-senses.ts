import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import type { Sense, Word } from "./vocabulary.js";

export function firstMetOn(sense: Sense): CalendarDate | null {
  return sense.sightings.reduce<CalendarDate | null>(
    (earliest, { day }) =>
      earliest === null || compareCalendarDates(day, earliest) < 0
        ? day
        : earliest,
    null,
  );
}

export function newSenseDays(words: readonly Word[]): readonly CalendarDate[] {
  return words.flatMap((word) =>
    word.senses.flatMap((sense) => {
      const day = firstMetOn(sense);
      return day === null ? [] : [day];
    }),
  );
}
