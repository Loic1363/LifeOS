import { describe, expect, it, vi } from "vitest";
import {
  FIRST_LANGUAGE_STORAGE_KEY,
  FIRST_PAINT_STORAGE_KEY,
  FIRST_STYLE_STORAGE_KEY,
  browserFirstPaintStorage,
  defaultTheme,
  firstPaintOf,
  readFirstLanguage,
  readFirstPaint,
  readFirstStyle,
  themeRegistry,
  writeFirstLanguage,
  writeFirstPaint,
  writeFirstStyle,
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

describe("the local copy of the style for the first paint", () => {
  it("is kept under its own key, written and read back", () => {
    const storage = memoryStorage();

    expect(FIRST_STYLE_STORAGE_KEY).toBe("lifeos.first-style");
    expect(readFirstStyle(storage)).toBeNull();
    writeFirstStyle(storage, "source");

    expect(storage.value).toBe("source");
    expect(readFirstStyle(storage)).toBe("source");
  });

  it.each([
    ["an id that is not a slug", "Source"],
    ["an empty text", ""],
    ["a text longer than an id", "a".repeat(41)],
  ])("is ignored when it holds %s", (_, stored) => {
    expect(readFirstStyle(memoryStorage(stored))).toBeNull();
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

    expect(readFirstStyle(refusing)).toBeNull();
    expect(() => {
      writeFirstStyle(refusing, "source");
    }).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe("the local copy of the language for the first paint", () => {
  it("is kept under its own key, written and read back", () => {
    const storage = memoryStorage();

    expect(FIRST_LANGUAGE_STORAGE_KEY).toBe("lifeos.first-language");
    expect(readFirstLanguage(storage)).toBeNull();
    writeFirstLanguage(storage, "fr");

    expect(readFirstLanguage(storage)).toBe("fr");
  });

  it.each(["de", "", "FR"])("is ignored when it holds %j", (stored) => {
    expect(readFirstLanguage(memoryStorage(stored))).toBeNull();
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

    expect(readFirstLanguage(refusing)).toBeNull();
    expect(() => {
      writeFirstLanguage(refusing, "fr");
    }).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
