import {
  allSelected,
  extendedTo,
  focusedAt,
  focusMoved,
  NO_SELECTION,
  type Selection,
  selectOnly,
  toggled,
} from "./selection";

export const DRAGGED_ITEMS_TYPE = "application/x-lifeos-files";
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

export type EntryCommand = "open" | "delete" | "rename";

export type KeyOutcome =
  | { readonly kind: "selection"; readonly selection: Selection }
  | { readonly kind: "command"; readonly command: EntryCommand }
  | null;

const STEPS: Readonly<Record<string, number>> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

const COMMANDS: Readonly<Record<string, EntryCommand>> = {
  Enter: "open",
  Delete: "delete",
  F2: "rename",
};

function selected(selection: Selection): KeyOutcome {
  return { kind: "selection", selection };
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
  if (
    pressed.key.toLowerCase() === "a" &&
    (pressed.ctrlKey || pressed.metaKey)
  ) {
    return selected(allSelected(order));
  }
  if (pressed.key === "Escape") {
    return selection.paths.size === 0 ? null : selected(NO_SELECTION);
  }
  if (pressed.key === " ") {
    return selection.focus === null
      ? null
      : selected(toggled(selection, selection.focus));
  }
  const command = COMMANDS[pressed.key];
  return command === undefined || selection.paths.size === 0
    ? null
    : { kind: "command", command };
}

export function selectionAfterClick(
  selection: Selection,
  order: readonly string[],
  path: string,
  modifiers: PointerModifiers,
): Selection {
  if (modifiers.shiftKey) {
    return extendedTo(selection, order, path);
  }
  return modifiers.ctrlKey || modifiers.metaKey
    ? toggled(selection, path)
    : selectOnly(path);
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
