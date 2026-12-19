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
import type { Wording } from "../../style";

export interface ProfileDraft {
  readonly displayName: string;
  readonly birthDate: string;
  readonly heightCm: string;
}

export type ProfileField = keyof ProfileDraft;

export type ProfileErrors = Readonly<
  Partial<Record<ProfileField | "profile", string>>
>;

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
  { messages }: Wording,
): string | undefined {
  const { birthDateInFuture, birthDateTooEarly } = messages.profile;
  if (birthDate === "") {
    return undefined;
  }
  if (birthDate > today) {
    return birthDateInFuture;
  }
  return birthDate < BIRTH_DATE_EARLIEST ? birthDateTooEarly : undefined;
}

function heightError(
  heightCm: string,
  { messages }: Wording,
): string | undefined {
  if (heightCm === "") {
    return undefined;
  }
  const height = Number(heightCm);
  return height < HEIGHT_CM_MIN || height > HEIGHT_CM_MAX
    ? messages.profile.heightOutOfRange(HEIGHT_CM_MIN, HEIGHT_CM_MAX)
    : undefined;
}

export function heldBackErrors(
  draft: ProfileDraft,
  today: CalendarDateText,
  wording: Wording,
): ProfileErrors {
  const errors: Partial<Record<ProfileField, string>> = {};
  if (draft.displayName.trim() === "") {
    errors.displayName = wording.messages.profile.nameMissing;
  }
  const birthDate = birthDateError(draft.birthDate, today, wording);
  if (birthDate !== undefined) {
    errors.birthDate = birthDate;
  }
  const height = heightError(draft.heightCm, wording);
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
  { messages }: Wording,
): ProfileErrors {
  const errors: Partial<Record<ProfileField | "profile", string>> = {};
  for (const issue of issues) {
    const field = isProfileField(issue.path) ? issue.path : "profile";
    errors[field] ??= messages.common.refusedValue(issue.message);
  }
  return errors;
}

export function ageText(
  age: number | null,
  { messages }: Wording,
): string | null {
  return age === null ? null : messages.profile.yearsOld(age);
}
