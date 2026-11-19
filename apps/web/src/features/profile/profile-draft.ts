import {
  BIRTH_DATE_EARLIEST,
  DISPLAY_NAME_MAX_LENGTH,
  HEIGHT_CM_MAX,
  HEIGHT_CM_MIN,
  type ApiErrorIssue,
  type CalendarDateText,
  type ProfileInput,
  type ProfileResponse,
} from "@lifeos/contracts";

export interface ProfileDraft {
  readonly displayName: string;
  readonly birthDate: string;
  readonly heightCm: string;
}

export type ProfileField = keyof ProfileDraft;

export type ProfileErrors = Readonly<
  Partial<Record<ProfileField | "profile", string>>
>;

export const NAME_MISSING = "Enter a name";
export const BIRTH_DATE_IN_FUTURE = "Must be today or earlier";
export const BIRTH_DATE_TOO_EARLY = "Must be 1900 or later";
export const HEIGHT_OUT_OF_RANGE = `Between ${String(HEIGHT_CM_MIN)} and ${String(HEIGHT_CM_MAX)} cm`;

const WHOLE_UP_TO_999 = /^\d{0,3}$/;
const PROFILE_FIELDS: readonly ProfileField[] = [
  "displayName",
  "birthDate",
  "heightCm",
];

export function isProfileText(field: ProfileField, text: string): boolean {
  if (field === "heightCm") {
    return WHOLE_UP_TO_999.test(text);
  }
  return field !== "displayName" || text.length <= DISPLAY_NAME_MAX_LENGTH;
}

export function draftOfProfile(profile: ProfileResponse): ProfileDraft {
  return {
    displayName: profile.displayName,
    birthDate: profile.birthDate ?? "",
    heightCm: profile.heightCm === null ? "" : String(profile.heightCm),
  };
}

export function toProfileInput(draft: ProfileDraft): ProfileInput {
  return {
    displayName: draft.displayName.trim(),
    birthDate: draft.birthDate === "" ? null : draft.birthDate,
    heightCm: draft.heightCm === "" ? null : Number(draft.heightCm),
  };
}

function birthDateError(
  birthDate: string,
  today: CalendarDateText,
): string | undefined {
  if (birthDate === "") {
    return undefined;
  }
  if (birthDate > today) {
    return BIRTH_DATE_IN_FUTURE;
  }
  return birthDate < BIRTH_DATE_EARLIEST ? BIRTH_DATE_TOO_EARLY : undefined;
}

function heightError(heightCm: string): string | undefined {
  if (heightCm === "") {
    return undefined;
  }
  const height = Number(heightCm);
  return height < HEIGHT_CM_MIN || height > HEIGHT_CM_MAX
    ? HEIGHT_OUT_OF_RANGE
    : undefined;
}

export function heldBackErrors(
  draft: ProfileDraft,
  today: CalendarDateText,
): ProfileErrors {
  const errors: Partial<Record<ProfileField, string>> = {};
  if (draft.displayName.trim() === "") {
    errors.displayName = NAME_MISSING;
  }
  const birthDate = birthDateError(draft.birthDate, today);
  if (birthDate !== undefined) {
    errors.birthDate = birthDate;
  }
  const height = heightError(draft.heightCm);
  if (height !== undefined) {
    errors.heightCm = height;
  }
  return errors;
}

function isProfileField(path: string): path is ProfileField {
  return PROFILE_FIELDS.some((field) => field === path);
}

export function toProfileErrors(
  issues: readonly ApiErrorIssue[],
): ProfileErrors {
  const errors: Partial<Record<ProfileField | "profile", string>> = {};
  for (const issue of issues) {
    const field = isProfileField(issue.path) ? issue.path : "profile";
    errors[field] ??= issue.message;
  }
  return errors;
}

export function ageText(age: number | null): string | null {
  if (age === null) {
    return null;
  }
  return age === 1 ? "1 year old" : `${String(age)} years old`;
}
