import {
  DEFAULT_DRINKS_LAYOUT as CONTRACT_DEFAULT_DRINKS_LAYOUT,
  DEFAULT_LANGUAGE as CONTRACT_DEFAULT_LANGUAGE,
  DRINKS_LAYOUTS as CONTRACT_DRINKS_LAYOUTS,
  LANGUAGES as CONTRACT_LANGUAGES,
  BIRTH_DATE_EARLIEST as CONTRACT_BIRTH_DATE_EARLIEST,
  COVER_UPLOAD_MEDIA_TYPES,
  DEFAULT_STYLE_ID as CONTRACT_DEFAULT_STYLE_ID,
  DEFAULT_THEME_ID as CONTRACT_DEFAULT_THEME_ID,
  DISPLAY_NAME_MAX_LENGTH as CONTRACT_DISPLAY_NAME_MAX_LENGTH,
  HEIGHT_CM_MAX as CONTRACT_HEIGHT_CM_MAX,
  HEIGHT_CM_MIN as CONTRACT_HEIGHT_CM_MIN,
  PROFILE_PHOTO_MAX_BYTES as CONTRACT_PROFILE_PHOTO_MAX_BYTES,
  PROFILE_PHOTO_MEDIA_TYPES as CONTRACT_PROFILE_PHOTO_MEDIA_TYPES,
  THEME_ID_MAX_LENGTH as CONTRACT_THEME_ID_MAX_LENGTH,
  THEME_ID_PATTERN as CONTRACT_THEME_ID_PATTERN,
  profileInputSchema,
  STYLE_ID_MAX_LENGTH as CONTRACT_STYLE_ID_MAX_LENGTH,
  profileResponseSchema,
  styleIdSchema,
  themeIdSchema,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../domain/calendar/calendar-date.js";
import {
  PROFILE_PHOTO_MAX_BYTES,
  PROFILE_PHOTO_MEDIA_TYPES,
} from "../domain/profile/profile-photo.js";
import {
  BIRTH_DATE_EARLIEST,
  DISPLAY_NAME_MAX_LENGTH,
  HEIGHT_CM_MAX,
  HEIGHT_CM_MIN,
  INITIAL_PROFILE,
  createProfile,
} from "../domain/profile/profile.js";
import { DEFAULT_LANGUAGE, LANGUAGES } from "../domain/language/language.js";
import {
  DEFAULT_DRINKS_LAYOUT,
  DRINKS_LAYOUTS,
} from "../domain/settings/drinks-layout.js";
import {
  DEFAULT_STYLE_ID,
  DEFAULT_THEME_ID,
  STYLE_ID_MAX_LENGTH,
  THEME_ID_MAX_LENGTH,
  THEME_ID_PATTERN,
  isStyleId,
  isThemeId,
} from "../domain/settings/settings.js";
import { UPLOAD_BODY_MAX_BYTES } from "./configure-app.js";
import { toProfileResponse } from "./profile/profile-response.js";

const TODAY = unsafeCalendarDate(2026, 11, 18);

describe("settings contracts and the API", () => {
  it("start on the same theme", () => {
    expect(DEFAULT_THEME_ID).toBe(CONTRACT_DEFAULT_THEME_ID);
    expect(isThemeId(CONTRACT_DEFAULT_THEME_ID)).toBe(true);
  });

  it("know the same layouts of Drinks and start on the same one", () => {
    expect(DRINKS_LAYOUTS).toEqual(CONTRACT_DRINKS_LAYOUTS);
    expect(DEFAULT_DRINKS_LAYOUT).toBe(CONTRACT_DEFAULT_DRINKS_LAYOUT);
  });

  it("have the same rule for a theme identifier", () => {
    expect(THEME_ID_MAX_LENGTH).toBe(CONTRACT_THEME_ID_MAX_LENGTH);
    expect(THEME_ID_PATTERN.source).toBe(CONTRACT_THEME_ID_PATTERN.source);
    for (const candidate of [
      "default",
      "default-dark",
      "Default",
      "a--b",
      "",
      "a".repeat(40),
      "a".repeat(41),
    ]) {
      expect(isThemeId(candidate)).toBe(
        themeIdSchema.safeParse(candidate).success,
      );
    }
  });
});

describe("language contracts and the API", () => {
  it("know the same languages and start in the same one", () => {
    expect(LANGUAGES).toEqual(CONTRACT_LANGUAGES);
    expect(DEFAULT_LANGUAGE).toBe(CONTRACT_DEFAULT_LANGUAGE);
  });
});

describe("style contracts and the API", () => {
  it("start on Classic", () => {
    expect(DEFAULT_STYLE_ID).toBe(CONTRACT_DEFAULT_STYLE_ID);
    expect(isStyleId(CONTRACT_DEFAULT_STYLE_ID)).toBe(true);
  });

  it("have the same rule for a style identifier", () => {
    expect(STYLE_ID_MAX_LENGTH).toBe(CONTRACT_STYLE_ID_MAX_LENGTH);
    for (const candidate of [
      "classic",
      "source",
      "Source",
      "a--b",
      "",
      "a".repeat(40),
      "a".repeat(41),
    ]) {
      expect(isStyleId(candidate)).toBe(
        styleIdSchema.safeParse(candidate).success,
      );
    }
  });
});

describe("profile contracts and the API", () => {
  it("have the same bounds for the name, the birth date and the height", () => {
    expect(DISPLAY_NAME_MAX_LENGTH).toBe(CONTRACT_DISPLAY_NAME_MAX_LENGTH);
    expect(formatCalendarDate(BIRTH_DATE_EARLIEST)).toBe(
      CONTRACT_BIRTH_DATE_EARLIEST,
    );
    expect(HEIGHT_CM_MIN).toBe(CONTRACT_HEIGHT_CM_MIN);
    expect(HEIGHT_CM_MAX).toBe(CONTRACT_HEIGHT_CM_MAX);
  });

  it("accept the same profiles at the bounds", () => {
    for (const draft of [
      { displayName: "L", birthDate: "1900-01-01", heightCm: 50 },
      { displayName: "a".repeat(40), birthDate: null, heightCm: 260 },
      { displayName: "a".repeat(41), birthDate: null, heightCm: null },
      { displayName: " ", birthDate: null, heightCm: null },
      { displayName: "Loïc", birthDate: null, heightCm: 49 },
      { displayName: "Loïc", birthDate: null, heightCm: 261 },
      { displayName: "Loïc", birthDate: null, heightCm: 181.5 },
    ]) {
      expect(createProfile(draft, TODAY).ok).toBe(
        profileInputSchema.safeParse(draft).success,
      );
    }
  });

  it("answer the initial profile in the shape of the contract", () => {
    expect(
      profileResponseSchema.safeParse(
        toProfileResponse({ ...INITIAL_PROFILE, photoId: null, age: null }),
      ).success,
    ).toBe(true);
  });
});

describe("an uploaded profile photo", () => {
  it("has the same limit and kinds in the contracts and in the API", () => {
    expect(PROFILE_PHOTO_MAX_BYTES).toBe(CONTRACT_PROFILE_PHOTO_MAX_BYTES);
    expect(PROFILE_PHOTO_MEDIA_TYPES).toEqual(
      CONTRACT_PROFILE_PHOTO_MEDIA_TYPES,
    );
  });

  it("arrives through the raw body the API reads for covers", () => {
    expect(CONTRACT_PROFILE_PHOTO_MEDIA_TYPES).toEqual(
      COVER_UPLOAD_MEDIA_TYPES,
    );
    expect(UPLOAD_BODY_MAX_BYTES).toBeGreaterThan(PROFILE_PHOTO_MAX_BYTES);
  });
});
