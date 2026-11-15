import { describe, expect, it } from "vitest";
import {
  DEEPL_API_KEY_MAX_LENGTH,
  MYMEMORY_CONTACT_MAX_LENGTH,
  loadDictionaryConfiguration,
} from "./dictionary-configuration.js";

describe("loadDictionaryConfiguration", () => {
  it("has no key and no contact when the variables are missing or empty", () => {
    expect(loadDictionaryConfiguration({})).toEqual({
      deeplApiKey: null,
      myMemoryContact: null,
    });
    expect(
      loadDictionaryConfiguration({ DEEPL_API_KEY: " ", MYMEMORY_CONTACT: "" }),
    ).toEqual({ deeplApiKey: null, myMemoryContact: null });
  });

  it("reads and trims the key and the contact", () => {
    expect(
      loadDictionaryConfiguration({
        DEEPL_API_KEY: " key-of-the-owner:fx ",
        MYMEMORY_CONTACT: " owner@example.org ",
      }),
    ).toEqual({
      deeplApiKey: "key-of-the-owner:fx",
      myMemoryContact: "owner@example.org",
    });
  });

  it("refuses a key that could not travel in a header, without printing it", () => {
    const refusals = [
      "two words",
      "first\nsecond",
      "x".repeat(DEEPL_API_KEY_MAX_LENGTH + 1),
    ].map((value) => {
      try {
        loadDictionaryConfiguration({ DEEPL_API_KEY: value });
        return "";
      } catch (error) {
        return error instanceof Error ? error.message : "";
      }
    });

    for (const message of refusals) {
      expect(message).toContain("DEEPL_API_KEY");
      expect(message).not.toContain("two words");
      expect(message).not.toContain("xxxx");
    }
  });

  it("refuses a contact that is not an email address", () => {
    expect(() =>
      loadDictionaryConfiguration({ MYMEMORY_CONTACT: "the owner" }),
    ).toThrow(/MYMEMORY_CONTACT/);
    expect(() =>
      loadDictionaryConfiguration({ MYMEMORY_CONTACT: "owner.example.org" }),
    ).toThrow(/MYMEMORY_CONTACT/);
    expect(() =>
      loadDictionaryConfiguration({
        MYMEMORY_CONTACT: `${"x".repeat(MYMEMORY_CONTACT_MAX_LENGTH)}@example.org`,
      }),
    ).toThrow(/MYMEMORY_CONTACT/);
  });
});
