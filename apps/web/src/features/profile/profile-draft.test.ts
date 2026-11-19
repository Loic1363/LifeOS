import { describe, expect, it } from "vitest";
import {
  BIRTH_DATE_IN_FUTURE,
  BIRTH_DATE_TOO_EARLY,
  HEIGHT_OUT_OF_RANGE,
  NAME_MISSING,
  ageText,
  draftOfProfile,
  heldBackErrors,
  isProfileText,
  toProfileErrors,
  toProfileInput,
} from "./profile-draft";

const TODAY = "2026-11-18";
const DRAFT = { displayName: "Loïc", birthDate: "", heightCm: "" };

describe("the profile draft", () => {
  it("is made of the texts of the profile, empty where nothing is set", () => {
    expect(
      draftOfProfile({
        displayName: "Loïc",
        birthDate: null,
        heightCm: null,
        age: null,
        photoUrl: null,
      }),
    ).toEqual(DRAFT);
    expect(
      draftOfProfile({
        displayName: "Loïc",
        birthDate: "1990-04-12",
        heightCm: 183,
        age: 36,
        photoUrl: "/api/profile/photos/2",
      }),
    ).toEqual({
      displayName: "Loïc",
      birthDate: "1990-04-12",
      heightCm: "183",
    });
  });

  it("becomes the request, the name trimmed and the empty fields missing", () => {
    expect(toProfileInput({ ...DRAFT, displayName: "  Loïc H. " })).toEqual({
      displayName: "Loïc H.",
      birthDate: null,
      heightCm: null,
    });
    expect(
      toProfileInput({
        displayName: "Loïc",
        birthDate: "1990-04-12",
        heightCm: "183",
      }),
    ).toEqual({ displayName: "Loïc", birthDate: "1990-04-12", heightCm: 183 });
  });

  it("accepts a height of up to three digits and a name of up to forty characters while typing", () => {
    expect(isProfileText("heightCm", "")).toBe(true);
    expect(isProfileText("heightCm", "183")).toBe(true);
    expect(isProfileText("heightCm", "1834")).toBe(false);
    expect(isProfileText("heightCm", "18.5")).toBe(false);
    expect(isProfileText("displayName", "a".repeat(40))).toBe(true);
    expect(isProfileText("displayName", "a".repeat(41))).toBe(false);
    expect(isProfileText("birthDate", "1990-04-12")).toBe(true);
  });
});

describe("heldBackErrors", () => {
  it("lets a name alone, and a whole profile, be saved", () => {
    expect(heldBackErrors(DRAFT, TODAY)).toEqual({});
    expect(
      heldBackErrors(
        { displayName: "Loïc", birthDate: "1990-04-12", heightCm: "183" },
        TODAY,
      ),
    ).toEqual({});
    expect(heldBackErrors({ ...DRAFT, birthDate: TODAY }, TODAY)).toEqual({});
  });

  it("holds back a blank name, a birth date in the future or before 1900 and a height out of range", () => {
    expect(heldBackErrors({ ...DRAFT, displayName: "  " }, TODAY)).toEqual({
      displayName: NAME_MISSING,
    });
    expect(
      heldBackErrors({ ...DRAFT, birthDate: "2026-11-19" }, TODAY),
    ).toEqual({ birthDate: BIRTH_DATE_IN_FUTURE });
    expect(
      heldBackErrors({ ...DRAFT, birthDate: "1899-12-31" }, TODAY),
    ).toEqual({ birthDate: BIRTH_DATE_TOO_EARLY });
    expect(heldBackErrors({ ...DRAFT, heightCm: "49" }, TODAY)).toEqual({
      heightCm: HEIGHT_OUT_OF_RANGE,
    });
    expect(heldBackErrors({ ...DRAFT, heightCm: "261" }, TODAY)).toEqual({
      heightCm: HEIGHT_OUT_OF_RANGE,
    });
    expect(heldBackErrors({ ...DRAFT, heightCm: "50" }, TODAY)).toEqual({});
    expect(HEIGHT_OUT_OF_RANGE).toBe("Between 50 and 260 cm");
  });
});

describe("toProfileErrors", () => {
  it("puts each refusal of the server on its field, the others on the form", () => {
    expect(
      toProfileErrors([
        { path: "birthDate", message: "must not be in the future" },
        { path: "birthDate", message: "second message" },
        { path: "photo", message: "must be at most 2 MB" },
      ]),
    ).toEqual({
      birthDate: "must not be in the future",
      profile: "must be at most 2 MB",
    });
  });
});

describe("ageText", () => {
  it("writes the age in years, and nothing without a birth date", () => {
    expect(ageText(null)).toBeNull();
    expect(ageText(0)).toBe("0 years old");
    expect(ageText(1)).toBe("1 year old");
    expect(ageText(36)).toBe("36 years old");
  });
});
