import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../../test/app-providers";
import { FakeApi } from "../../../test/fake-api";
import { createDataClient } from "../../data";
import {
  FIRST_LANGUAGE_STORAGE_KEY,
  readFirstLanguage,
  type FirstPaintStorage,
} from "../../style";
import { useLanguageChoice } from "./LanguageChoiceProvider";
import { LanguageSection } from "./LanguageSection";

let api: FakeApi;
let storage: FirstPaintStorage;

function memoryStorage(): FirstPaintStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

function renderSection(initialLanguage: "en" | "fr" = "en"): void {
  render(
    <AppProviders
      client={createDataClient({ retries: 0 })}
      initialLanguage={initialLanguage}
      storage={storage}
    >
      <LanguageSection />
    </AppProviders>,
  );
}

function settingsSaves(): readonly unknown[] {
  return api.requests
    .filter(({ method, path }) => method === "PUT" && path === "/api/settings")
    .map(({ body }) => body);
}

beforeEach(() => {
  api = new FakeApi("2026-11-18");
  api.install();
  storage = memoryStorage();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the Language section", () => {
  it("offers English and Français, each written and marked in its own language", () => {
    renderSection();

    const options = screen.getAllByRole("radio");
    expect(options.map((option) => option.textContent)).toEqual([
      "English",
      "Français",
    ]);
    expect(options.map((option) => option.getAttribute("lang"))).toEqual([
      "en",
      "fr",
    ]);
    expect(screen.getByRole("heading", { name: "Language" })).toBeVisible();
  });

  it("applies French at once, saves the language alone, marks the page and keeps a local copy", async () => {
    renderSection();

    fireEvent.click(screen.getByRole("radio", { name: "Français" }));

    expect(screen.getByRole("heading", { name: "Langue" })).toBeVisible();
    expect(document.documentElement.lang).toBe("fr");
    await waitFor(() => {
      expect(api.language).toBe("fr");
    });
    expect(settingsSaves()).toEqual([{ language: "fr" }]);
    expect(storage.getItem(FIRST_LANGUAGE_STORAGE_KEY)).toBe("fr");

    fireEvent.click(await screen.findByRole("radio", { name: "English" }));

    expect(screen.getByRole("heading", { name: "Language" })).toBeVisible();
    expect(document.documentElement.lang).toBe("en");
  });

  it("follows the language stored on the server, as another device would after a reload", async () => {
    api.language = "fr";
    renderSection("en");

    expect(
      await screen.findByRole("heading", { name: "Langue" }),
    ).toBeVisible();
    expect(readFirstLanguage(storage)).toBe("fr");
  });

  it("puts the earlier language back and says so when the save fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    renderSection();
    await waitFor(() => {
      expect(readFirstLanguage(storage)).toBe("en");
    });
    api.settingsSaveFails = true;

    fireEvent.click(screen.getByRole("radio", { name: "Français" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't save the language. It was put back.",
    );
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("en");
    });
    expect(readFirstLanguage(storage)).toBe("en");
    expect(api.language).toBe("en");
  });

  it("is only available inside its provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    function Outside(): null {
      useLanguageChoice();
      return null;
    }

    expect(() => render(<Outside />)).toThrow(/only available inside/);
  });
});
