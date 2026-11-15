import type { CalendarDateText, Occurrence } from "@lifeos/contracts";

export const AGENDA_SEPARATOR = " · ";

const SHOWN_KINDS: readonly Occurrence["kind"][] = ["holiday", "event"];

function coversDay(occurrence: Occurrence, day: CalendarDateText): boolean {
  const endsAtMidnight =
    !occurrence.allDay &&
    occurrence.endTime === "00:00" &&
    occurrence.endDate > occurrence.startDate;
  return (
    occurrence.startDate <= day &&
    (endsAtMidnight ? occurrence.endDate > day : occurrence.endDate >= day)
  );
}

function startsWithinDay(
  occurrence: Occurrence,
  day: CalendarDateText,
): boolean {
  return (
    !occurrence.allDay &&
    occurrence.startTime !== null &&
    occurrence.startDate === day
  );
}

function rank(occurrence: Occurrence, day: CalendarDateText): number {
  if (occurrence.kind === "holiday") {
    return 0;
  }
  return startsWithinDay(occurrence, day) ? 2 : 1;
}

function entryText(occurrence: Occurrence, day: CalendarDateText): string {
  return startsWithinDay(occurrence, day)
    ? `${occurrence.startTime ?? ""} ${occurrence.title}`
    : occurrence.title;
}

export function dayAgenda(
  occurrences: readonly Occurrence[] | undefined,
  day: CalendarDateText | undefined,
): string | null {
  if (occurrences === undefined || day === undefined) {
    return null;
  }
  const entries = occurrences
    .filter(
      (occurrence) =>
        SHOWN_KINDS.includes(occurrence.kind) && coversDay(occurrence, day),
    )
    .sort(
      (left, right) =>
        rank(left, day) - rank(right, day) ||
        (left.startTime ?? "").localeCompare(right.startTime ?? "") ||
        left.title.localeCompare(right.title, "en"),
    )
    .map((occurrence) => entryText(occurrence, day));
  return entries.length === 0 ? null : entries.join(AGENDA_SEPARATOR);
}
