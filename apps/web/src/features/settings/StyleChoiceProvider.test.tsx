import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../../test/app-providers";
import { FakeApi } from "../../../test/fake-api";
import { createDataClient } from "../../data";
import { readFirstStyle, type FirstPaintStorage } from "../../style";
import { useInterfaceStyleId } from "../../ui";
import { useStyleChoice } from "./StyleChoiceProvider";
import { useThemeChoice } from "./ThemeChoiceProvider";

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

function Choice(): ReactElement {
  const { interfaceStyle, styles, missingStyleId, saving, error, choose } =
    useStyleChoice();
  const { theme } = useThemeChoice();
  return (
    <div>
      <p data-testid="style">{interfaceStyle.id}</p>
      <p data-testid="applied">{useInterfaceStyleId()}</p>
      <p data-testid="theme">{theme.id}</p>
      <p data-testid="saving">{String(saving)}</p>
      <p data-testid="missing">{missingStyleId ?? "none"}</p>
      <p data-testid="error">{error ?? "none"}</p>
      {styles.map((option) => (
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

function renderChoice(initialStyleId = "classic"): void {
  render(
    <AppProviders
      client={createDataClient({ retries: 0 })}
      initialStyleId={initialStyleId}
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

describe("StyleChoiceProvider", () => {
  it("starts on the style chosen before the first paint, then follows the stored one", async () => {
    api.settings = { themeId: "default", styleId: "source" };
    renderChoice("classic");

    await waitFor(() => {
      expect(shown("style")).toBe("source");
    });
    expect(shown("applied")).toBe("source");
    expect(readFirstStyle(storage)).toBe("source");
  });

  it("offers Atlas, Classic, Source and Studio, Atlas first", () => {
    renderChoice();

    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Atlas", "Classic", "Source", "Studio"]);
  });

  it("applies a choice at once, saves the style alone, keeps the theme and a local copy", async () => {
    api.settings = { themeId: "default-dark", styleId: "classic" };
    renderChoice();
    await waitFor(() => {
      expect(shown("theme")).toBe("default-dark");
    });

    fireEvent.click(screen.getByRole("button", { name: "Source" }));

    expect(shown("style")).toBe("source");
    expect(shown("applied")).toBe("source");
    await waitFor(() => {
      expect(api.settings).toEqual({
        themeId: "default-dark",
        styleId: "source",
      });
    });
    expect(settingsSaves()).toEqual([{ styleId: "source" }]);
    expect(readFirstStyle(storage)).toBe("source");
    expect(shown("theme")).toBe("default-dark");
    expect(shown("error")).toBe("none");
  });

  it("puts the earlier style back and says so when the save fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    renderChoice();
    await waitFor(() => {
      expect(readFirstStyle(storage)).toBe("classic");
    });
    api.settingsSaveFails = true;

    fireEvent.click(screen.getByRole("button", { name: "Source" }));
    expect(shown("style")).toBe("source");

    await waitFor(() => {
      expect({
        error: shown("error"),
        style: shown("style"),
        firstPaint: readFirstStyle(storage),
        stored: api.settings.styleId,
      }).toEqual({
        error: "Couldn't save the style. It was put back.",
        style: "classic",
        firstPaint: "classic",
        stored: "classic",
      });
    });
  });

  it("does not save the style that is already the current one", async () => {
    renderChoice();
    await waitFor(() => {
      expect(readFirstStyle(storage)).toBe("classic");
    });

    fireEvent.click(screen.getByRole("button", { name: "Classic" }));

    expect(settingsSaves()).toEqual([]);
    expect(shown("saving")).toBe("false");
  });

  it("shows Atlas and names the stored style when it is not installed", async () => {
    api.settings = { themeId: "default", styleId: "unknown-style" };
    renderChoice();

    await waitFor(() => {
      expect(shown("missing")).toBe("unknown-style");
    });
    expect(shown("style")).toBe("atlas");
    expect(shown("applied")).toBe("atlas");
  });

  it("is only available inside its provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => render(<Choice />)).toThrow(/only available inside/);
  });
});
