import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../../test/app-providers";
import { FakeApi } from "../../../test/fake-api";
import { createDataClient } from "../../data";
import {
  FIRST_PAINT_STORAGE_KEY,
  type FirstPaintStorage,
  readFirstPaint,
  themeRegistry,
} from "../../style";
import { useThemeChoice } from "./ThemeChoiceProvider";

let api: FakeApi;
let storage: FirstPaintStorage & { values: Map<string, string> };

function memoryStorage(): FirstPaintStorage & { values: Map<string, string> } {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

function Choice(): ReactElement {
  const { theme, themes, missingThemeId, saving, error, choose } =
    useThemeChoice();
  return (
    <div>
      <p data-testid="theme">{theme.id}</p>
      <p data-testid="saving">{String(saving)}</p>
      <p data-testid="missing">{missingThemeId ?? "none"}</p>
      <p data-testid="error">{error ?? "none"}</p>
      {themes.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => {
            choose(option.id);
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function renderChoice(initialThemeId = "default"): void {
  render(
    <AppProviders
      client={createDataClient({ retries: 0 })}
      initialThemeId={initialThemeId}
      storage={storage}
    >
      <Choice />
    </AppProviders>,
  );
}

const shown = (id: string): string | null => screen.getByTestId(id).textContent;

const settingsSaves = (): unknown[] =>
  api.requests
    .filter(
      (request) => request.method === "PUT" && request.path === "/api/settings",
    )
    .map((request) => request.body);

beforeEach(() => {
  api = new FakeApi("2026-11-18");
  api.install();
  storage = memoryStorage();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ThemeChoiceProvider", () => {
  it("starts on the theme it is given and keeps it when the API agrees", async () => {
    api.settings = { themeId: "default-dark", styleId: "classic" };
    renderChoice("default-dark");

    expect(shown("theme")).toBe("default-dark");
    expect(document.documentElement.dataset["theme"]).toBe("default-dark");
    await waitFor(() => {
      expect(
        api.requests.some((request) => request.path === "/api/settings"),
      ).toBe(true);
    });
    expect(shown("theme")).toBe("default-dark");
    expect(settingsSaves()).toEqual([]);
  });

  it("follows the API when it disagrees with the local copy, and corrects the local copy", async () => {
    api.settings = { themeId: "default-dark", styleId: "classic" };
    renderChoice("default");

    expect(shown("theme")).toBe("default");
    await waitFor(() => {
      expect(shown("theme")).toBe("default-dark");
    });
    expect(document.documentElement.dataset["theme"]).toBe("default-dark");
    expect(readFirstPaint(storage)?.themeId).toBe("default-dark");
    expect(settingsSaves()).toEqual([]);
  });

  it("applies a choice at once, saves it and keeps a local copy for the next first paint", async () => {
    renderChoice();
    await waitFor(() => {
      expect(readFirstPaint(storage)?.themeId).toBe("default");
    });
    api.holdAnswers();

    fireEvent.click(screen.getByRole("button", { name: "Default Dark" }));

    expect(shown("theme")).toBe("default-dark");
    expect(shown("saving")).toBe("true");
    expect(document.documentElement.dataset["theme"]).toBe("default-dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(readFirstPaint(storage)).toEqual({
      themeId: "default-dark",
      scheme: "dark",
      canvas: themeRegistry.resolve("default-dark").color.surface.canvas,
    });
    expect(storage.values.has(FIRST_PAINT_STORAGE_KEY)).toBe(true);

    await act(async () => {
      api.releaseAnswers();
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(shown("saving")).toBe("false");
    });
    expect(settingsSaves()).toEqual([{ themeId: "default-dark" }]);
    expect(api.settings).toEqual({
      themeId: "default-dark",
      styleId: "classic",
    });
    expect(shown("theme")).toBe("default-dark");
    expect(shown("error")).toBe("none");
  });

  it("puts the earlier theme back and says so when the save fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    renderChoice();
    await waitFor(() => {
      expect(readFirstPaint(storage)?.themeId).toBe("default");
    });
    api.settingsSaveFails = true;

    fireEvent.click(screen.getByRole("button", { name: "Default Dark" }));
    expect(shown("theme")).toBe("default-dark");

    await waitFor(() => {
      expect({
        error: shown("error"),
        theme: shown("theme"),
        applied: document.documentElement.dataset["theme"],
        firstPaint: readFirstPaint(storage)?.themeId,
        stored: api.settings,
      }).toEqual({
        error: "Couldn't save the theme. It was put back.",
        theme: "default",
        applied: "default",
        firstPaint: "default",
        stored: { themeId: "default", styleId: "classic" },
      });
    });

    api.settingsSaveFails = false;
    fireEvent.click(screen.getByRole("button", { name: "Default Dark" }));
    await waitFor(() => {
      expect(api.settings).toEqual({
        themeId: "default-dark",
        styleId: "classic",
      });
    });
    expect(shown("error")).toBe("none");
  });

  it("does not save the theme that is already the current one", async () => {
    renderChoice();
    await waitFor(() => {
      expect(readFirstPaint(storage)?.themeId).toBe("default");
    });

    fireEvent.click(screen.getByRole("button", { name: "Default" }));

    expect(settingsSaves()).toEqual([]);
    expect(shown("saving")).toBe("false");
  });

  it("shows the default theme and names the stored one when it is not installed", async () => {
    api.settings = { themeId: "pixel-art", styleId: "classic" };
    renderChoice();

    await waitFor(() => {
      expect(shown("missing")).toBe("pixel-art");
    });
    expect(shown("theme")).toBe("default");
    expect(document.documentElement.dataset["theme"]).toBe("default");
    expect(settingsSaves()).toEqual([]);
  });

  it("is only available inside its provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => render(<Choice />)).toThrow(/inside its provider/);
  });
});
