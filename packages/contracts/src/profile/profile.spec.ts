import { describe, expect, it } from "vitest";
import {
  DISPLAY_NAME_MAX_LENGTH,
  HEIGHT_CM_MAX,
  HEIGHT_CM_MIN,
  PROFILE_PHOTO_MAX_BYTES,
  PROFILE_PHOTO_MEDIA_TYPES,
  PROFILE_PHOTO_SIDE_PX,
  profileInputSchema,
  profileResponseSchema,
} from "./profile.js";

const PROFILE = { displayName: "Loïc", birthDate: null, heightCm: null };

function issuePaths(value: unknown): readonly string[] {
  const result = profileInputSchema.safeParse(value);
  return result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join("."));
}

describe("profileInputSchema", () => {
  it("accepts a name alone, and a name with a birth date and a height", () => {
    expect(profileInputSchema.parse(PROFILE)).toEqual(PROFILE);
    const whole = {
      displayName: "Loïc",
      birthDate: "1990-04-12",
      heightCm: 183,
    };
    expect(profileInputSchema.parse(whole)).toEqual(whole);
  });

  it("trims the display name and refuses a blank or too long one", () => {
    expect(
      profileInputSchema.parse({ ...PROFILE, displayName: "  Loïc  " })
        .displayName,
    ).toBe("Loïc");
    expect(issuePaths({ ...PROFILE, displayName: "   " })).toEqual([
      "displayName",
    ]);
    expect(
      issuePaths({
        ...PROFILE,
        displayName: "a".repeat(DISPLAY_NAME_MAX_LENGTH + 1),
      }),
    ).toEqual(["displayName"]);
  });

  it("keeps the height a whole number of centimetres within its bounds", () => {
    expect(issuePaths({ ...PROFILE, heightCm: HEIGHT_CM_MIN })).toEqual([]);
    expect(issuePaths({ ...PROFILE, heightCm: HEIGHT_CM_MAX })).toEqual([]);
    expect(issuePaths({ ...PROFILE, heightCm: HEIGHT_CM_MIN - 1 })).toEqual([
      "heightCm",
    ]);
    expect(issuePaths({ ...PROFILE, heightCm: HEIGHT_CM_MAX + 1 })).toEqual([
      "heightCm",
    ]);
    expect(issuePaths({ ...PROFILE, heightCm: 180.5 })).toEqual(["heightCm"]);
  });

  it("refuses a birth date that is not a calendar date, a missing field and an unknown one", () => {
    expect(issuePaths({ ...PROFILE, birthDate: "12/04/1990" })).toEqual([
      "birthDate",
    ]);
    expect(issuePaths({ displayName: "Loïc" })).toEqual([
      "birthDate",
      "heightCm",
    ]);
    expect(profileInputSchema.safeParse({ ...PROFILE, age: 36 }).success).toBe(
      false,
    );
  });
});

describe("profileResponseSchema", () => {
  it("carries the age and the address of the photo, both possibly missing", () => {
    const without = { ...PROFILE, age: null, photoUrl: null };
    const withBoth = {
      displayName: "Loïc",
      birthDate: "1990-04-12",
      heightCm: 183,
      age: 36,
      photoUrl: "/api/profile/photos/3",
    };
    expect(profileResponseSchema.parse(without)).toEqual(without);
    expect(profileResponseSchema.parse(withBoth)).toEqual(withBoth);
    expect(
      profileResponseSchema.safeParse({ ...withBoth, age: -1 }).success,
    ).toBe(false);
  });
});

describe("the profile photo limits", () => {
  it("are a square of 512 pixels, 2 MB and three picture types", () => {
    expect(PROFILE_PHOTO_SIDE_PX).toBe(512);
    expect(PROFILE_PHOTO_MAX_BYTES).toBe(2_000_000);
    expect(PROFILE_PHOTO_MEDIA_TYPES).toEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);
  });
});
