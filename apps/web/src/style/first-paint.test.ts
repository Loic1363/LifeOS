import { describe, expect, it, vi } from "vitest";
import {
  FIRST_PAINT_STORAGE_KEY,
  browserFirstPaintStorage,
  defaultTheme,
  firstPaintOf,
  readFirstPaint,
  themeRegistry,
  writeFirstPaint,
  type FirstPaintStorage,
} from ".";

function memoryStorage(initial: string | null = null): FirstPaintStorage & {
  value: string | null;
} {
  const storage = {
    value: initial,
    getItem: (): string | null => storage.value,
    setItem: (_key: string, value: string): void => {
      storage.value = value;
    },
  };
  return storage;
}

const dark = themeRegistry.resolve("default-dark");

describe("the local copy of the theme for the first paint", () => {
  it("holds the id, the scheme and the page colour of a theme", () => {
    expect(firstPaintOf(dark)).toEqual({
      themeId: "default-dark",
      scheme: "dark",
      canvas: dark.color.surface.canvas,
    });
    expect(FIRST_PAINT_STORAGE_KEY).toBe("lifeos.first-paint");
  });

  it("is written and read back", () => {
    const storage = memoryStorage();

    expect(readFirstPaint(storage)).toBeNull();
    writeFirstPaint(storage, dark);

    expect(readFirstPaint(storage)).toEqual(firstPaintOf(dark));
    writeFirstPaint(storage, defaultTheme);
    expect(readFirstPaint(storage)?.themeId).toBe("default");
  });

  it.each([
    ["text that is not JSON", "{dark"],
    ["another shape", '{"theme":"default-dark"}'],
    ["an unknown scheme", '{"themeId":"x","scheme":"sepia","canvas":"c"}'],
    ["a list", "[]"],
  ])("is ignored when it holds %s", (_, stored) => {
    expect(readFirstPaint(memoryStorage(stored))).toBeNull();
  });

  it("survives a storage that refuses to read or to write", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const refusing: FirstPaintStorage = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("full");
      },
    };

    expect(readFirstPaint(refusing)).toBeNull();
    expect(() => {
      writeFirstPaint(refusing, dark);
    }).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("uses the storage of the browser", () => {
    expect(browserFirstPaintStorage()).toBe(window.localStorage);
  });
});
