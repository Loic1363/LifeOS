import { calendarDateSchema, type CalendarDateText } from "@lifeos/contracts";

export interface LastDrinkEditState {
  readonly editLastDrinkOn: CalendarDateText;
}

export function lastDrinkEditState(day: CalendarDateText): LastDrinkEditState {
  return { editLastDrinkOn: day };
}

export function lastDrinkEditDay(state: unknown): CalendarDateText | null {
  if (typeof state !== "object" || state === null) {
    return null;
  }
  const day = calendarDateSchema.safeParse(
    (state as Partial<LastDrinkEditState>).editLastDrinkOn,
  );
  return day.success ? day.data : null;
}
