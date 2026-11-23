export type FilesLayout = "details" | "icons";

export const COLUMN_IDS = [
  "name",
  "modified",
  "kind",
  "size",
  "place",
] as const;

export type ColumnId = (typeof COLUMN_IDS)[number];

export type ColumnWidths = Readonly<Record<ColumnId, number>>;

export interface PaneState {
  readonly shown: boolean;
  readonly width: number;
}

export interface ViewPreferences {
  readonly layout: FilesLayout;
  readonly showHidden: boolean;
  readonly navigation: PaneState;
  readonly preview: PaneState;
  readonly columns: ColumnWidths;
}

export interface SizeBounds {
  readonly initial: number;
  readonly min: number;
  readonly max: number;
}

export interface ViewBounds {
  readonly navigation: SizeBounds;
  readonly preview: SizeBounds;
  readonly columns: Readonly<Record<ColumnId, SizeBounds>>;
}

export interface ExplorerSizes {
  readonly fileNavigation: number;
  readonly fileNavigationMin: number;
  readonly fileNavigationMax: number;
  readonly filePreview: number;
  readonly filePreviewMin: number;
  readonly filePreviewMax: number;
  readonly fileColumnName: number;
  readonly fileColumnDate: number;
  readonly fileColumnType: number;
  readonly fileColumnSize: number;
  readonly fileColumnFolder: number;
  readonly fileColumnMin: number;
  readonly contentMax: number;
}

export const VIEW_PREFERENCES_KEY = "lifeos.files.view";

export type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;

const LAYOUTS_ONCE_STORED: Readonly<Record<string, FilesLayout>> = {
  details: "details",
  icons: "icons",
  list: "details",
  grid: "icons",
};

export function viewBoundsOf(sizes: ExplorerSizes): ViewBounds {
  const column = (initial: number): SizeBounds => ({
    initial,
    min: sizes.fileColumnMin,
    max: sizes.contentMax,
  });
  return {
    navigation: {
      initial: sizes.fileNavigation,
      min: sizes.fileNavigationMin,
      max: sizes.fileNavigationMax,
    },
    preview: {
      initial: sizes.filePreview,
      min: sizes.filePreviewMin,
      max: sizes.filePreviewMax,
    },
    columns: {
      name: column(sizes.fileColumnName),
      modified: column(sizes.fileColumnDate),
      kind: column(sizes.fileColumnType),
      size: column(sizes.fileColumnSize),
      place: column(sizes.fileColumnFolder),
    },
  };
}

function initialColumns(bounds: ViewBounds): ColumnWidths {
  return {
    name: bounds.columns.name.initial,
    modified: bounds.columns.modified.initial,
    kind: bounds.columns.kind.initial,
    size: bounds.columns.size.initial,
    place: bounds.columns.place.initial,
  };
}

export function defaultViewPreferences(bounds: ViewBounds): ViewPreferences {
  return {
    layout: "details",
    showHidden: false,
    navigation: { shown: true, width: bounds.navigation.initial },
    preview: { shown: false, width: bounds.preview.initial },
    columns: initialColumns(bounds),
  };
}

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

function sizeOf(stored: unknown, bounds: SizeBounds): number {
  return typeof stored === "number" && Number.isFinite(stored)
    ? Math.round(Math.min(bounds.max, Math.max(bounds.min, stored)))
    : bounds.initial;
}

function paneOf(
  stored: unknown,
  bounds: SizeBounds,
  shownAtFirst: boolean,
): PaneState {
  const pane = isRecord(stored) ? stored : {};
  return {
    shown: typeof pane["shown"] === "boolean" ? pane["shown"] : shownAtFirst,
    width: sizeOf(pane["width"], bounds),
  };
}

function columnsOf(stored: unknown, bounds: ViewBounds): ColumnWidths {
  const columns = isRecord(stored) ? stored : {};
  return {
    name: sizeOf(columns["name"], bounds.columns.name),
    modified: sizeOf(columns["modified"], bounds.columns.modified),
    kind: sizeOf(columns["kind"], bounds.columns.kind),
    size: sizeOf(columns["size"], bounds.columns.size),
    place: sizeOf(columns["place"], bounds.columns.place),
  };
}

export function readViewPreferences(
  bounds: ViewBounds,
  storage: PreferenceStorage | null = browserStorage(),
): ViewPreferences {
  const initial = defaultViewPreferences(bounds);
  try {
    const stored: unknown = JSON.parse(
      storage?.getItem(VIEW_PREFERENCES_KEY) ?? "null",
    );
    if (!isRecord(stored)) {
      return initial;
    }
    return {
      layout: LAYOUTS_ONCE_STORED[String(stored["layout"])] ?? initial.layout,
      showHidden: stored["showHidden"] === true,
      navigation: paneOf(
        stored["navigation"],
        bounds.navigation,
        initial.navigation.shown,
      ),
      preview: paneOf(stored["preview"], bounds.preview, initial.preview.shown),
      columns: columnsOf(stored["columns"], bounds),
    };
  } catch {
    return initial;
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
