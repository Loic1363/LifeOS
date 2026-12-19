import { describe, expect, it } from "vitest";
import { DEFAULT_LANGUAGE, LANGUAGES, languageNamed } from "./language.js";

describe("the languages of the interface", () => {
  it("are English, the default, and French", () => {
    expect(LANGUAGES).toEqual(["en", "fr"]);
    expect(DEFAULT_LANGUAGE).toBe("en");
  });

  it("are found by their code, and nothing else is", () => {
    expect(languageNamed("fr")).toBe("fr");
    expect(["FR", "de", "", "français"].map(languageNamed)).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
});
