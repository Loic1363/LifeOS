import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../test/fake-api";
import { createDataClient } from "../data";
import { queryKeys } from "../data/queries/query-keys";
import {
  defaultTheme,
  themeRegistry,
  writeFirstPaint,
  type FirstPaintStorage,
} from "../style";
import { FIRST_SETTINGS_WAIT_MILLISECONDS, firstThemeId } from "./first-theme";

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

describe("firstThemeId", () => {
  it("is the theme of the local copy, without waiting for the API", async () => {
    const storage = memoryStorage();
    writeFirstPaint(storage, themeRegistry.resolve("default-dark"));
    api.settings = { themeId: "default" };
    api.holdAnswers();

    await expect(
      firstThemeId({ storage, client: createDataClient({ retries: 0 }) }),
    ).resolves.toBe("default-dark");
    expect(settingsRequests()).toBe(0);
  });

  it("waits for the stored theme when the browser holds no local copy, and keeps the answer for the page", async () => {
    api.settings = { themeId: "default-dark" };
    const client = createDataClient({ retries: 0 });

    await expect(
      firstThemeId({ storage: memoryStorage(), client }),
    ).resolves.toBe("default-dark");
    expect(settingsRequests()).toBe(1);
    expect(client.getQueryData(queryKeys.settings)).toEqual({
      themeId: "default-dark",
    });
  });

  it("gives up after a second and a half and starts on the default theme", async () => {
    vi.useFakeTimers();
    api.settings = { themeId: "default-dark" };
    api.holdAnswers();
    const answer = firstThemeId({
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
    await expect(answer).resolves.toBe(defaultTheme.id);
    expect(FIRST_SETTINGS_WAIT_MILLISECONDS).toBe(1500);
    api.releaseAnswers();
  });

  it("starts on the default theme when the API cannot be reached", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    api.offline = true;

    await expect(
      firstThemeId({
        storage: memoryStorage(),
        client: createDataClient({ retries: 0 }),
      }),
    ).resolves.toBe(defaultTheme.id);
  });
});
