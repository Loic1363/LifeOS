import { describe, expect, it } from "vitest";
import {
  OPEN_LIBRARY_CONTACT_MAX_LENGTH,
  loadCatalogConfiguration,
} from "./catalog-configuration.js";

describe("loadCatalogConfiguration", () => {
  it("has no contact when the variable is missing or empty", () => {
    expect(loadCatalogConfiguration({})).toEqual({ openLibraryContact: null });
    expect(loadCatalogConfiguration({ OPEN_LIBRARY_CONTACT: "   " })).toEqual({
      openLibraryContact: null,
    });
  });

  it("reads and trims the contact", () => {
    expect(
      loadCatalogConfiguration({ OPEN_LIBRARY_CONTACT: " the-owner-contact " }),
    ).toEqual({ openLibraryContact: "the-owner-contact" });
  });

  it("refuses a contact that could not travel in a header", () => {
    expect(() =>
      loadCatalogConfiguration({ OPEN_LIBRARY_CONTACT: "first\nsecond" }),
    ).toThrow(/OPEN_LIBRARY_CONTACT/);
    expect(() =>
      loadCatalogConfiguration({ OPEN_LIBRARY_CONTACT: "name (other)" }),
    ).toThrow(/OPEN_LIBRARY_CONTACT/);
    expect(() =>
      loadCatalogConfiguration({
        OPEN_LIBRARY_CONTACT: "x".repeat(OPEN_LIBRARY_CONTACT_MAX_LENGTH + 1),
      }),
    ).toThrow(/OPEN_LIBRARY_CONTACT/);
  });
});
