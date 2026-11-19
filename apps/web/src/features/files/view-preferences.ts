export type FilesLayout = "list" | "grid";

export interface ViewPreferences {
  readonly layout: FilesLayout;
  readonly showHidden: boolean;
}

export const DEFAULT_VIEW_PREFERENCES: ViewPreferences = {
  layout: "list",
  showHidden: false,
};

export const VIEW_PREFERENCES_KEY = "lifeos.files.view";

export type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;

function browserStorage(): PreferenceStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function readViewPreferences(
  storage: PreferenceStorage | null = browserStorage(),
): ViewPreferences {
  try {
    const stored: unknown = JSON.parse(
      storage?.getItem(VIEW_PREFERENCES_KEY) ?? "null",
    );
    if (!isRecord(stored)) {
      return DEFAULT_VIEW_PREFERENCES;
    }
    return {
      layout: stored["layout"] === "grid" ? "grid" : "list",
      showHidden: stored["showHidden"] === true,
    };
  } catch {
    return DEFAULT_VIEW_PREFERENCES;
  }
}

export function writeViewPreferences(
  preferences: ViewPreferences,
  storage: PreferenceStorage | null = browserStorage(),
): void {
  try {
    storage?.setItem(VIEW_PREFERENCES_KEY, JSON.stringify(preferences));
  } catch {
    return;
  }
}
