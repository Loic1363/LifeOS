import { isLanguage, type Language } from "../language";
import {
  STYLE_ID_MAX_LENGTH,
  STYLE_ID_PATTERN,
} from "./interface-style-registry";
import { THEME_SCHEMES, type Theme, type ThemeScheme } from "./tokens/theme";

export const FIRST_PAINT_STORAGE_KEY = "lifeos.first-paint";

export interface FirstPaint {
  readonly themeId: string;
  readonly scheme: ThemeScheme;
  readonly canvas: string;
}

export type FirstPaintStorage = Pick<Storage, "getItem" | "setItem">;

export function firstPaintOf(theme: Theme): FirstPaint {
  return {
    themeId: theme.id,
    scheme: theme.scheme,
    canvas: theme.color.surface.canvas,
  };
}

function isFirstPaint(value: unknown): value is FirstPaint {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const { themeId, scheme, canvas } = value as Record<string, unknown>;
  return (
    typeof themeId === "string" &&
    typeof canvas === "string" &&
    THEME_SCHEMES.some((known) => known === scheme)
  );
}

export function readFirstPaint(storage: FirstPaintStorage): FirstPaint | null {
  try {
    const stored: unknown = JSON.parse(
      storage.getItem(FIRST_PAINT_STORAGE_KEY) ?? "null",
    );
    return isFirstPaint(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function writeFirstPaint(
  storage: FirstPaintStorage,
  theme: Theme,
): void {
  try {
    storage.setItem(
      FIRST_PAINT_STORAGE_KEY,
      JSON.stringify(firstPaintOf(theme)),
    );
  } catch (error) {
    console.warn("The theme could not be kept for the next first paint", error);
  }
}

export const FIRST_STYLE_STORAGE_KEY = "lifeos.first-style";

export function readFirstStyle(storage: FirstPaintStorage): string | null {
  try {
    const stored = storage.getItem(FIRST_STYLE_STORAGE_KEY);
    return stored !== null &&
      stored.length <= STYLE_ID_MAX_LENGTH &&
      STYLE_ID_PATTERN.test(stored)
      ? stored
      : null;
  } catch {
    return null;
  }
}

export function writeFirstStyle(
  storage: FirstPaintStorage,
  styleId: string,
): void {
  try {
    storage.setItem(FIRST_STYLE_STORAGE_KEY, styleId);
  } catch (error) {
    console.warn("The style could not be kept for the next first paint", error);
  }
}

export const FIRST_LANGUAGE_STORAGE_KEY = "lifeos.first-language";

export function readFirstLanguage(storage: FirstPaintStorage): Language | null {
  try {
    const stored = storage.getItem(FIRST_LANGUAGE_STORAGE_KEY);
    return stored !== null && isLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function writeFirstLanguage(
  storage: FirstPaintStorage,
  language: Language,
): void {
  try {
    storage.setItem(FIRST_LANGUAGE_STORAGE_KEY, language);
  } catch (error) {
    console.warn(
      "The language could not be kept for the next first paint",
      error,
    );
  }
}

const NO_STORAGE: FirstPaintStorage = {
  getItem: () => null,
  setItem: () => undefined,
};

export function browserFirstPaintStorage(): FirstPaintStorage {
  try {
    return window.localStorage;
  } catch {
    return NO_STORAGE;
  }
}
