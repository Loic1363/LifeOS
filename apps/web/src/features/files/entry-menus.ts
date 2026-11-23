import type { FilesEntry, FilesPin } from "@lifeos/contracts";
import { AddFolderIcon } from "@solar-icons/react/linear/add-folder";
import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowUpIcon } from "@solar-icons/react/linear/alt-arrow-up";
import { ClipboardIcon } from "@solar-icons/react/linear/clipboard";
import { CopyIcon } from "@solar-icons/react/linear/copy";
import { DownloadMinimalisticIcon } from "@solar-icons/react/linear/download-minimalistic";
import { FolderIcon } from "@solar-icons/react/linear/folder";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { PinIcon } from "@solar-icons/react/linear/pin";
import { ScissorsIcon } from "@solar-icons/react/linear/scissors";
import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import { UploadMinimalisticIcon } from "@solar-icons/react/linear/upload-minimalistic";
import type { MenuAction, MenuEntry } from "../../ui";
import type { AvailableActions } from "./available-actions";
import { canPasteInto, type FilesClipboard } from "./clipboard";
import type { EntryOrder, SortColumn, SortDirection } from "./entry-order";
import { isFolder } from "./file-kinds";
import type { FilesLayout } from "./view-preferences";

export const SORT_LABELS: Readonly<Record<SortColumn, string>> = {
  name: "Name",
  modified: "Date modified",
  kind: "Type",
  size: "Size",
};

export const DIRECTION_LABELS: Readonly<Record<SortDirection, string>> = {
  ascending: "Ascending",
  descending: "Descending",
};

export const LAYOUT_LABELS: Readonly<Record<FilesLayout, string>> = {
  details: "Details",
  icons: "Large icons",
};

export const PIN_LABEL = "Pin to Quick access";
export const UNPIN_LABEL = "Unpin from Quick access";

const SORT_PREFIX = "sort:";
const DIRECTION_PREFIX = "direction:";
const LAYOUT_PREFIX = "view:";
export const NAVIGATION_PANE_ID = "pane:navigation";

function action(
  id: string,
  label: string,
  rest: Partial<Omit<MenuAction, "kind" | "id" | "label">> = {},
): MenuAction {
  return { kind: "action", id, label, ...rest };
}

function separator(id: string): MenuEntry {
  return { kind: "separator", id };
}

export function sortEntries(order: EntryOrder): readonly MenuEntry[] {
  const columns = Object.keys(SORT_LABELS) as SortColumn[];
  const directions = Object.keys(DIRECTION_LABELS) as SortDirection[];
  return [
    ...columns.map((column) =>
      action(`${SORT_PREFIX}${column}`, SORT_LABELS[column], {
        checked: order.column === column,
      }),
    ),
    separator("before-direction"),
    ...directions.map((direction) =>
      action(`${DIRECTION_PREFIX}${direction}`, DIRECTION_LABELS[direction], {
        checked: order.direction === direction,
      }),
    ),
  ];
}

export function orderAfterMenu(order: EntryOrder, id: string): EntryOrder {
  if (id.startsWith(SORT_PREFIX)) {
    return { ...order, column: id.slice(SORT_PREFIX.length) as SortColumn };
  }
  return id.startsWith(DIRECTION_PREFIX)
    ? {
        ...order,
        direction: id.slice(DIRECTION_PREFIX.length) as SortDirection,
      }
    : order;
}

export function layoutEntries(layout: FilesLayout): readonly MenuEntry[] {
  const layouts = Object.keys(LAYOUT_LABELS) as FilesLayout[];
  return layouts.map((each) =>
    action(`${LAYOUT_PREFIX}${each}`, LAYOUT_LABELS[each], {
      checked: layout === each,
    }),
  );
}

export function viewEntries(
  layout: FilesLayout,
  navigationShown: boolean,
): readonly MenuEntry[] {
  return [
    ...layoutEntries(layout),
    separator("before-panes"),
    action(NAVIGATION_PANE_ID, "Navigation pane", {
      checked: navigationShown,
    }),
  ];
}

export function layoutOfMenu(id: string): FilesLayout | null {
  const wanted = id.slice(LAYOUT_PREFIX.length);
  return id.startsWith(LAYOUT_PREFIX) && wanted in LAYOUT_LABELS
    ? (wanted as FilesLayout)
    : null;
}

export interface ItemMenuContext {
  readonly clicked: FilesEntry;
  readonly targets: readonly FilesEntry[];
  readonly searching: boolean;
  readonly pinned: boolean;
  readonly clipboard: FilesClipboard | null;
}

export function itemMenu(context: ItemMenuContext): readonly MenuEntry[] {
  const { clicked, targets } = context;
  const alone = targets.length === 1;
  const folder = alone && isFolder(clicked);
  return [
    ...(alone
      ? [action("open", "Open", folder ? { glyph: FolderIcon } : {})]
      : []),
    ...(alone && context.searching
      ? [action("open-folder", "Open folder")]
      : []),
    ...(alone && !isFolder(clicked)
      ? [action("download", "Download", { glyph: DownloadMinimalisticIcon })]
      : []),
    ...(alone ? [separator("before-clipboard")] : []),
    action("cut", "Cut", { glyph: ScissorsIcon, hint: "Ctrl+X" }),
    action("copy", "Copy", { glyph: CopyIcon, hint: "Ctrl+C" }),
    ...(folder
      ? [
          action("paste", "Paste", {
            glyph: ClipboardIcon,
            hint: "Ctrl+V",
            disabled: !canPasteInto(context.clipboard, clicked.path),
          }),
        ]
      : []),
    ...(alone
      ? [action("rename", "Rename", { glyph: PenIcon, hint: "F2" })]
      : []),
    action("delete", "Delete", {
      glyph: TrashBinTrashIcon,
      hint: "Del",
      tone: "danger",
    }),
    ...(folder
      ? [
          separator("before-pin"),
          context.pinned
            ? action("unpin", UNPIN_LABEL, { glyph: PinIcon })
            : action("pin", PIN_LABEL, { glyph: PinIcon }),
        ]
      : []),
  ];
}

export interface BlankMenuContext {
  readonly actions: AvailableActions;
  readonly order: EntryOrder;
  readonly layout: FilesLayout;
}

export function blankMenu(context: BlankMenuContext): readonly MenuEntry[] {
  return [
    action("new-folder", "New folder", {
      glyph: AddFolderIcon,
      disabled: !context.actions.newFolder,
    }),
    action("upload", "Upload", {
      glyph: UploadMinimalisticIcon,
      disabled: !context.actions.upload,
    }),
    action("paste", "Paste", {
      glyph: ClipboardIcon,
      hint: "Ctrl+V",
      disabled: !context.actions.paste,
    }),
    separator("before-sort"),
    ...sortEntries(context.order),
    separator("before-view"),
    ...layoutEntries(context.layout),
  ];
}

export interface FolderMenuContext {
  readonly path: string;
  readonly pinned: boolean;
  readonly clipboard: FilesClipboard | null;
}

export function treeMenu(context: FolderMenuContext): readonly MenuEntry[] {
  const paste = action("paste", "Paste", {
    glyph: ClipboardIcon,
    disabled: !canPasteInto(context.clipboard, context.path),
  });
  if (context.path === "") {
    return [action("open", "Open", { glyph: FolderIcon }), paste];
  }
  return [
    action("open", "Open", { glyph: FolderIcon }),
    separator("before-clipboard"),
    action("cut", "Cut", { glyph: ScissorsIcon }),
    action("copy", "Copy", { glyph: CopyIcon }),
    paste,
    action("delete", "Delete", { glyph: TrashBinTrashIcon, tone: "danger" }),
    separator("before-pin"),
    context.pinned
      ? action("unpin", UNPIN_LABEL, { glyph: PinIcon })
      : action("pin", PIN_LABEL, { glyph: PinIcon }),
  ];
}

export interface PinMenuContext {
  readonly pin: FilesPin;
  readonly pins: readonly FilesPin[];
  readonly clipboard: FilesClipboard | null;
}

export function pinMenu(context: PinMenuContext): readonly MenuEntry[] {
  const index = context.pins.findIndex((pin) => pin.id === context.pin.id);
  return [
    action("open", "Open", { glyph: FolderIcon }),
    action("paste", "Paste", {
      glyph: ClipboardIcon,
      disabled: !canPasteInto(context.clipboard, context.pin.path),
    }),
    separator("before-order"),
    action("move-up", "Move up", {
      glyph: AltArrowUpIcon,
      disabled: index <= 0,
    }),
    action("move-down", "Move down", {
      glyph: AltArrowDownIcon,
      disabled: index === -1 || index >= context.pins.length - 1,
    }),
    separator("before-unpin"),
    action("unpin", UNPIN_LABEL, { glyph: PinIcon }),
  ];
}

export function pinsAfterStep(
  pins: readonly FilesPin[],
  id: number,
  step: -1 | 1,
): readonly number[] {
  const ids = pins.map((pin) => pin.id);
  const from = ids.indexOf(id);
  const to = from + step;
  if (from === -1 || to < 0 || to >= ids.length) {
    return ids;
  }
  const moved = [...ids];
  moved.splice(from, 1);
  moved.splice(to, 0, id);
  return moved;
}

export function pinsAfterDrop(
  pins: readonly FilesPin[],
  draggedId: number,
  beforeId: number,
): readonly number[] {
  const ids = pins.map((pin) => pin.id);
  if (draggedId === beforeId || !ids.includes(draggedId)) {
    return ids;
  }
  const rest = ids.filter((id) => id !== draggedId);
  const at = rest.indexOf(beforeId);
  rest.splice(at === -1 ? rest.length : at, 0, draggedId);
  return rest;
}
