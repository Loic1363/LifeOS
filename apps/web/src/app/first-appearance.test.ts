import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../test/fake-api";
import { createDataClient } from "../data";
import { queryKeys } from "../data/queries/query-keys";
import {
  defaultTheme,
  themeRegistry,
  writeFirstLanguage,
  writeFirstPaint,
  writeFirstStyle,
  type FirstPaintStorage,
} from "../style";
import {
  FIRST_SETTINGS_WAIT_MILLISECONDS,
  firstAppearance,
} from "./first-appearance";

let api: FakeApi;

function memoryStorage(): FirstPaintStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

const settingsRequests = (): number =>
  api.requests.filter((request) => request.path === "/api/settings").length;

beforeEach(() => {
  api = new FakeApi("2026-11-18");
  api.install();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("firstAppearance", () => {
  it("is the theme, the style and the language of the local copies, without waiting for the API", async () => {
    const storage = memoryStorage();
    writeFirstPaint(storage, themeRegistry.resolve("default-dark"));
    writeFirstStyle(storage, "source");
    writeFirstLanguage(storage, "fr");
    api.settings = { themeId: "default", styleId: "classic" };
    api.holdAnswers();

    await expect(
      firstAppearance({ storage, client: createDataClient({ retries: 0 }) }),
    ).resolves.toEqual({
      themeId: "default-dark",
      styleId: "source",
      language: "fr",
    });
    expect(settingsRequests()).toBe(0);
  });

  it("waits for the stored settings when the browser holds no local copy, and keeps the answer for the page", async () => {
    api.settings = { themeId: "default-dark", styleId: "source" };
    const client = createDataClient({ retries: 0 });

    await expect(
      firstAppearance({ storage: memoryStorage(), client }),
    ).resolves.toEqual({
      themeId: "default-dark",
      styleId: "source",
      language: "en",
    });
    expect(settingsRequests()).toBe(1);
    expect(client.getQueryData(queryKeys.settings)).toEqual({
      themeId: "default-dark",
      styleId: "source",
      language: "en",
      drinksLayout: "tabs",
    });
  });

  it("asks for the style when only the theme was kept, as after an update from a version without styles, and keeps the local theme", async () => {
    const storage = memoryStorage();
    writeFirstPaint(storage, themeRegistry.resolve("default-dark"));
    api.settings = { themeId: "default", styleId: "source" };

    await expect(
      firstAppearance({ storage, client: createDataClient({ retries: 0 }) }),
    ).resolves.toEqual({
      themeId: "default-dark",
      styleId: "source",
      language: "en",
    });
    expect(settingsRequests()).toBe(1);
  });

  it("asks for the language when only the theme and the style were kept, as after an update from a version in English only", async () => {
    const storage = memoryStorage();
    writeFirstPaint(storage, themeRegistry.resolve("default-dark"));
    writeFirstStyle(storage, "source");
    api.language = "fr";

    await expect(
      firstAppearance({ storage, client: createDataClient({ retries: 0 }) }),
    ).resolves.toEqual({
      themeId: "default-dark",
      styleId: "source",
      language: "fr",
    });
    expect(settingsRequests()).toBe(1);
  });

  it("gives up after a second and a half and starts on the default theme and Atlas", async () => {
    vi.useFakeTimers();
    api.settings = { themeId: "default-dark", styleId: "source" };
    api.holdAnswers();
    const answer = firstAppearance({
      storage: memoryStorage(),
      client: createDataClient({ retries: 0 }),
    });

    await vi.advanceTimersByTimeAsync(FIRST_SETTINGS_WAIT_MILLISECONDS - 1);
    let settled = false;
    void answer.then(() => {
      settled = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await expect(answer).resolves.toEqual({
      themeId: defaultTheme.id,
      styleId: "atlas",
      language: "en",
    });
    expect(FIRST_SETTINGS_WAIT_MILLISECONDS).toBe(1500);
    api.releaseAnswers();
  });

  it("starts on the default theme and Atlas when the API cannot be reached", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    api.offline = true;

    await expect(
      firstAppearance({
        storage: memoryStorage(),
        client: createDataClient({ retries: 0 }),
      }),
    ).resolves.toEqual({
      themeId: defaultTheme.id,
      styleId: "atlas",
      language: "en",
    });
  });
});
