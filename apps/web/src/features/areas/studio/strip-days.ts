import type { CalendarDateText, DaySummary } from "@lifeos/contracts";
import { addDays, toLocalDate } from "../../../data";
import type { Wording } from "../../../style";
import type { StripDay } from "../../../ui";

export function datesShown(
  today: CalendarDateText,
  chosen: CalendarDateText,
  count: number,
): readonly CalendarDateText[] {
  const first = addDays(today, 1 - count);
  const last = chosen < first ? chosen : today;
  return Array.from({ length: count }, (_, index) =>
    addDays(last, index + 1 - count),
  );
}

export function drinksStripDay(
  date: CalendarDateText,
  day: DaySummary | undefined,
  { formats, messages }: Wording,
): StripDay {
  const words = messages.studioDrinks.strip;
  const local = toLocalDate(date);
  const name = formats.formatDayInFull(local);
  const head = {
    key: date,
    weekday: formats.formatWeekday(local),
    number: String(local.getDate()),
  };
  if (day?.logged !== true) {
    return { ...head, mark: { kind: "none" }, reading: words.notLogged(name) };
  }
  return day.alcoholicDrinks > 0
    ? {
        ...head,
        mark: { kind: "dots", count: day.alcoholicDrinks },
        reading: words.drinks(name, day.alcoholicDrinks),
      }
    : { ...head, mark: { kind: "dash" }, reading: words.free(name) };
}
