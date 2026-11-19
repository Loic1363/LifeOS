import {
  type CalendarDate,
  compareCalendarDates,
  formatCalendarDate,
  parseCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  type NumberBounds,
  validateOptionalBoundedNumber,
} from "../validation/bounded-number.js";
import { IssueCollector, type Validated } from "../validation/issue.js";
import { type Birthday, ageOn, birthdayOf } from "./birthday.js";

export const DISPLAY_NAME_MIN_LENGTH = 1;
export const DISPLAY_NAME_MAX_LENGTH = 40;
export const INITIAL_DISPLAY_NAME = "Loïc";
export const BIRTH_DATE_EARLIEST = unsafeCalendarDate(1900, 1, 1);
export const HEIGHT_CM_MIN = 50;
export const HEIGHT_CM_MAX = 260;

export const HEIGHT_CM_BOUNDS: NumberBounds = {
  name: "heightCm",
  minimum: HEIGHT_CM_MIN,
  maximum: HEIGHT_CM_MAX,
  decimals: 0,
};

export const DISPLAY_NAME_MESSAGE = `must be between ${String(DISPLAY_NAME_MIN_LENGTH)} and ${String(DISPLAY_NAME_MAX_LENGTH)} characters`;
export const BIRTH_DATE_TOO_EARLY_MESSAGE = `must not be before ${formatCalendarDate(BIRTH_DATE_EARLIEST)}`;
export const BIRTH_DATE_IN_FUTURE_MESSAGE = "must not be in the future";

export interface Profile {
  readonly displayName: string;
  readonly birthDate: CalendarDate | null;
  readonly heightCm: number | null;
}

export interface ProfileDraft {
  readonly displayName: string;
  readonly birthDate: string | null;
  readonly heightCm: number | null;
}

export const INITIAL_PROFILE: Profile = {
  displayName: INITIAL_DISPLAY_NAME,
  birthDate: null,
  heightCm: null,
};

const DISPLAY_NAME_PATH = ["displayName"];
const BIRTH_DATE_PATH = ["birthDate"];
const HEIGHT_CM_PATH = ["heightCm"];

function displayNameOf(collector: IssueCollector, text: string): string {
  const displayName = text.trim();
  if (
    displayName.length < DISPLAY_NAME_MIN_LENGTH ||
    displayName.length > DISPLAY_NAME_MAX_LENGTH
  ) {
    collector.add(DISPLAY_NAME_PATH, DISPLAY_NAME_MESSAGE);
  }
  return displayName;
}

function birthDateOf(
  collector: IssueCollector,
  text: string | null,
  today: CalendarDate,
): CalendarDate | null {
  if (text === null) {
    return null;
  }
  const birthDate = collector.take(
    parseCalendarDate(text, BIRTH_DATE_PATH),
    null,
  );
  if (birthDate === null) {
    return null;
  }
  if (compareCalendarDates(birthDate, BIRTH_DATE_EARLIEST) < 0) {
    collector.add(BIRTH_DATE_PATH, BIRTH_DATE_TOO_EARLY_MESSAGE);
  }
  if (compareCalendarDates(birthDate, today) > 0) {
    collector.add(BIRTH_DATE_PATH, BIRTH_DATE_IN_FUTURE_MESSAGE);
  }
  return birthDate;
}

export function createProfile(
  draft: ProfileDraft,
  today: CalendarDate,
): Validated<Profile> {
  const collector = new IssueCollector();
  const displayName = displayNameOf(collector, draft.displayName);
  const birthDate = birthDateOf(collector, draft.birthDate, today);
  const heightCm = collector.take(
    validateOptionalBoundedNumber(
      draft.heightCm,
      HEIGHT_CM_BOUNDS,
      HEIGHT_CM_PATH,
    ),
    null,
  );
  return collector.result(() => ({ displayName, birthDate, heightCm }));
}

export function ageOf(
  profile: Pick<Profile, "birthDate">,
  today: CalendarDate,
): number | null {
  return profile.birthDate === null ? null : ageOn(profile.birthDate, today);
}

export function birthdayOfProfile(
  profile: Pick<Profile, "birthDate">,
): Birthday | null {
  return profile.birthDate === null ? null : birthdayOf(profile.birthDate);
}
