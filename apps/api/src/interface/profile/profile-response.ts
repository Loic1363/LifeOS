import {
  type ProfileInput,
  type ProfileResponse,
  profileResponseSchema,
} from "@lifeos/contracts";
import type { ProfileView } from "../../application/profile/profile-view.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import type { ProfileDraft } from "../../domain/profile/profile.js";
import { API_PREFIX } from "../api-prefix.js";

export function photoUrlOf(photoId: number | null): string | null {
  return photoId === null
    ? null
    : `/${API_PREFIX}/profile/photos/${String(photoId)}`;
}

export function toProfileDraft(input: ProfileInput): ProfileDraft {
  return {
    displayName: input.displayName,
    birthDate: input.birthDate,
    heightCm: input.heightCm,
  };
}

export function toProfileResponse(view: ProfileView): ProfileResponse {
  return profileResponseSchema.parse({
    displayName: view.displayName,
    birthDate:
      view.birthDate === null ? null : formatCalendarDate(view.birthDate),
    heightCm: view.heightCm,
    age: view.age,
    photoUrl: photoUrlOf(view.photoId),
  });
}
