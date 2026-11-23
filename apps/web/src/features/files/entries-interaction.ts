import {
  allSelected,
  extendedTo,
  focusedAt,
  focusMoved,
  type Selection,
  toggled,
  withoutPaths,
} from "./selection";

export const DRAGGED_ITEMS_TYPE = "application/x-lifeos-files";
export const DRAGGED_PIN_TYPE = "application/x-lifeos-pin";
export const DESKTOP_FILES_TYPE = "Files";

export interface PressedKey {
  readonly key: string;
  readonly shiftKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
}

export interface PointerModifiers {
  readonly shiftKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
}

export type EntryCommand =
  "open" | "delete" | "rename" | "cut" | "copy" | "paste" | "menu";

export type KeyOutcome =
  | { readonly kind: "selection"; readonly selection: Selection }
  | { readonly kind: "command"; readonly command: EntryCommand }
  | null;

export type ClickOutcome =
  | { readonly kind: "selection"; readonly selection: Selection }
  | { readonly kind: "open" };

const STEPS: Readonly<Record<string, number>> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

const COMMANDS_ON_ITEMS: Readonly<Record<string, EntryCommand>> = {
  Delete: "delete",
  F2: "rename",
};

const COMMANDS_WITH_CONTROL: Readonly<Record<string, EntryCommand>> = {
  x: "cut",
  c: "copy",
  v: "paste",
};

function selected(selection: Selection): KeyOutcome {
  return { kind: "selection", selection };
}

function command(wanted: EntryCommand): KeyOutcome {
  return { kind: "command", command: wanted };
}

function hasTarget(selection: Selection): boolean {
  return selection.paths.size > 0 || selection.focus !== null;
}

function outcomeWithControl(key: string, selection: Selection): KeyOutcome {
  const wanted = COMMANDS_WITH_CONTROL[key];
  if (wanted === undefined) {
    return null;
  }
  return wanted === "paste" || hasTarget(selection) ? command(wanted) : null;
}

export function outcomeOfKey(
  pressed: PressedKey,
  selection: Selection,
  order: readonly string[],
): KeyOutcome {
  const step = STEPS[pressed.key];
  if (step !== undefined) {
    return selected(focusMoved(selection, order, step, pressed.shiftKey));
  }
  if (pressed.key === "Home" || pressed.key === "End") {
    return selected(
      focusedAt(
        selection,
        order,
        pressed.key === "Home" ? "first" : "last",
        pressed.shiftKey,
      ),
    );
  }
  if (pressed.ctrlKey || pressed.metaKey) {
    const key = pressed.key.toLowerCase();
    return key === "a"
      ? selected(allSelected(order))
      : outcomeWithControl(key, selection);
  }
  if (pressed.key === "Escape") {
    return selection.paths.size === 0
      ? null
      : selected(withoutPaths(selection));
  }
  if (pressed.key === " ") {
    return selection.focus === null
      ? null
      : selected(toggled(selection, selection.focus));
  }
  if (pressed.key === "Enter") {
    return selection.focus === null ? null : command("open");
  }
  if (
    pressed.key === "ContextMenu" ||
    (pressed.key === "F10" && pressed.shiftKey)
  ) {
    return selection.focus === null ? null : command("menu");
  }
  const wanted = COMMANDS_ON_ITEMS[pressed.key];
  return wanted === undefined || !hasTarget(selection) ? null : command(wanted);
}

export type TreeCommand = "paste";

export function treeCommandOfKey(pressed: PressedKey): TreeCommand | null {
  const withControl = pressed.ctrlKey || pressed.metaKey;
  return withControl && !pressed.shiftKey && pressed.key.toLowerCase() === "v"
    ? "paste"
    : null;
}

export function outcomeOfClick(
  selection: Selection,
  order: readonly string[],
  path: string,
  modifiers: PointerModifiers,
): ClickOutcome {
  if (modifiers.shiftKey) {
    return {
      kind: "selection",
      selection: extendedTo(selection, order, path),
    };
  }
  return modifiers.ctrlKey || modifiers.metaKey
    ? { kind: "selection", selection: toggled(selection, path) }
    : { kind: "open" };
}

export function selectionAfterCheck(
  selection: Selection,
  order: readonly string[],
  path: string,
  shiftKey: boolean,
): Selection {
  return shiftKey
    ? extendedTo(selection, order, path)
    : toggled(selection, path);
}

export function targetsOf(
  selection: Selection,
  order: readonly string[],
): readonly string[] {
  const chosen = order.filter((path) => selection.paths.has(path));
  if (chosen.length > 0) {
    return chosen;
  }
  return selection.focus !== null && order.includes(selection.focus)
    ? [selection.focus]
    : [];
}

export function draggedPaths(
  selection: Selection,
  order: readonly string[],
  path: string,
): readonly string[] {
  return selection.paths.has(path)
    ? order.filter((candidate) => selection.paths.has(candidate))
    : [path];
}

export function writeDraggedPaths(
  transfer: Pick<DataTransfer, "setData">,
  paths: readonly string[],
): void {
  transfer.setData(DRAGGED_ITEMS_TYPE, JSON.stringify(paths));
}

export function readDraggedPaths(
  transfer: Pick<DataTransfer, "getData">,
): readonly string[] {
  try {
    const parsed: unknown = JSON.parse(transfer.getData(DRAGGED_ITEMS_TYPE));
    return Array.isArray(parsed)
      ? parsed.filter((path): path is string => typeof path === "string")
      : [];
  } catch {
    return [];
  }
}

export function carries(
  transfer: Pick<DataTransfer, "types"> | null,
  type: string,
): boolean {
  return transfer !== null && [...transfer.types].includes(type);
}
