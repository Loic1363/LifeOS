import { logDayShiftMinutes } from "../calendar/log-day-time.js";
import {
  MINUTES_PER_DAY,
  fallsOnNextDay,
  formatMinuteOfDay,
  parseMinuteOfDay,
} from "../calendar/time-of-day.js";
import {
  PERSON_NAME_MAX_LENGTH,
  PERSON_NAME_MIN_LENGTH,
  displayPersonName,
  distinctPeople,
} from "../people/person-name.js";
import { IssueCollector, type Validated } from "../validation/issue.js";

export const OUTING_DESCRIPTION_MIN_LENGTH = 1;
export const OUTING_DESCRIPTION_MAX_LENGTH = 120;
export const OUTING_PEOPLE_MAX = 12;
export const OUTINGS_PER_DAY_MAX = 20;

export interface Outing {
  readonly description: string;
  readonly startMinute: number | null;
  readonly endMinute: number | null;
  readonly people: readonly string[];
}

export interface OutingDraft {
  readonly description: string;
  readonly start: string | null;
  readonly end: string | null;
  readonly people: readonly string[];
}

interface OutingMinutes {
  readonly startMinute: number | null;
  readonly endMinute: number | null;
}

const NO_OUTINGS: readonly Outing[] = [];

function validateDescription(
  description: string,
  collector: IssueCollector,
  path: readonly string[],
): string {
  const trimmed = description.trim();
  if (
    trimmed.length < OUTING_DESCRIPTION_MIN_LENGTH ||
    trimmed.length > OUTING_DESCRIPTION_MAX_LENGTH
  ) {
    collector.add(
      [...path, "description"],
      `must be between ${String(OUTING_DESCRIPTION_MIN_LENGTH)} and ${String(OUTING_DESCRIPTION_MAX_LENGTH)} characters`,
    );
  }
  return trimmed;
}

function validateMinutes(
  draft: OutingDraft,
  collector: IssueCollector,
  path: readonly string[],
): OutingMinutes {
  const startMinute =
    draft.start === null
      ? null
      : collector.take(parseMinuteOfDay(draft.start, [...path, "start"]), null);
  const endOfDay =
    draft.end === null
      ? null
      : collector.take(parseMinuteOfDay(draft.end, [...path, "end"]), null);

  if (endOfDay === null) {
    return { startMinute, endMinute: null };
  }
  if (startMinute === null) {
    if (draft.start === null) {
      collector.add([...path, "start"], "an end time needs a start time");
    }
    return { startMinute: null, endMinute: null };
  }
  if (endOfDay === startMinute) {
    collector.add([...path, "end"], "must differ from the start");
    return { startMinute, endMinute: null };
  }
  return {
    startMinute,
    endMinute: endOfDay < startMinute ? endOfDay + MINUTES_PER_DAY : endOfDay,
  };
}

function validatePeople(
  names: readonly string[],
  collector: IssueCollector,
  path: readonly string[],
): readonly string[] {
  names.forEach((name, index) => {
    const length = displayPersonName(name).length;
    if (length < PERSON_NAME_MIN_LENGTH || length > PERSON_NAME_MAX_LENGTH) {
      collector.add(
        [...path, "people", String(index)],
        `must be between ${String(PERSON_NAME_MIN_LENGTH)} and ${String(PERSON_NAME_MAX_LENGTH)} characters`,
      );
    }
  });
  const people = distinctPeople(names);
  if (people.length > OUTING_PEOPLE_MAX) {
    collector.add(
      [...path, "people"],
      `must name at most ${String(OUTING_PEOPLE_MAX)} people`,
    );
  }
  return people;
}

export function createOuting(
  draft: OutingDraft,
  path: readonly string[] = [],
): Validated<Outing> {
  const collector = new IssueCollector();
  const description = validateDescription(draft.description, collector, path);
  const { startMinute, endMinute } = validateMinutes(draft, collector, path);
  const people = validatePeople(draft.people, collector, path);
  return collector.result(() => ({
    description,
    startMinute,
    endMinute,
    people,
  }));
}

export function createOutings(
  drafts: readonly OutingDraft[],
  path: readonly string[] = [],
): Validated<readonly Outing[]> {
  const collector = new IssueCollector();
  if (drafts.length > OUTINGS_PER_DAY_MAX) {
    collector.add(
      path,
      `must hold at most ${String(OUTINGS_PER_DAY_MAX)} outings`,
    );
  }
  const outings = drafts.flatMap((draft, index) => {
    const outing = createOuting(draft, [...path, String(index)]);
    if (!outing.ok) {
      collector.addAll(outing.issues);
      return [];
    }
    return [outing.value];
  });
  return collector.result(() => (outings.length === 0 ? NO_OUTINGS : outings));
}

export function outingStartText(outing: Outing): string | null {
  return outing.startMinute === null
    ? null
    : formatMinuteOfDay(outing.startMinute);
}

export function outingEndText(outing: Outing): string | null {
  return outing.endMinute === null ? null : formatMinuteOfDay(outing.endMinute);
}

export function outingEndsNextDay(outing: Outing): boolean {
  return outing.endMinute !== null && fallsOnNextDay(outing.endMinute);
}

export function outingEndMinuteOfLogDay(outing: Outing): number | null {
  const { startMinute, endMinute } = outing;
  return startMinute === null || endMinute === null
    ? null
    : endMinute + logDayShiftMinutes(startMinute);
}

export function latestOutingEndMinute(
  outings: readonly Outing[],
): number | null {
  return outings.reduce<number | null>((latest, outing) => {
    const end = outingEndMinuteOfLogDay(outing);
    return end !== null && (latest === null || end > latest) ? end : latest;
  }, null);
}
