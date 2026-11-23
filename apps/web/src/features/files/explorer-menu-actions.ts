import type { FilesEntry, FilesPin } from "@lifeos/contracts";
import { formatSelectedCount } from "../../style";
import type { MenuEntry, MenuPoint } from "../../ui";
import type { AvailableActions } from "./available-actions";
import type { ClipboardMode, FilesClipboard } from "./clipboard";
import {
  blankMenu,
  itemMenu,
  pinMenu,
  pinsAfterStep,
  treeMenu,
} from "./entry-menus";
import type { EntryOrder } from "./entry-order";
import type { FilesLayout } from "./view-preferences";

export interface OpenMenu {
  readonly label: string;
  readonly position: MenuPoint;
  readonly entries: readonly MenuEntry[];
  readonly choose: (id: string) => void;
}

export interface MenuCommands {
  readonly open: (entry: FilesEntry) => void;
  readonly openFolder: (path: string) => void;
  readonly reveal: (path: string) => void;
  readonly download: (entry: FilesEntry) => void;
  readonly hold: (mode: ClipboardMode, paths: readonly string[]) => void;
  readonly pasteInto: (folder: string) => void;
  readonly startRename: (entry: FilesEntry) => void;
  readonly startNewFolder: () => void;
  readonly pickUpload: () => void;
  readonly trashEntries: (entries: readonly FilesEntry[]) => void;
  readonly trashFolder: (path: string) => void;
  readonly pinFolder: (path: string) => void;
  readonly unpinFolder: (path: string) => void;
  readonly unpin: (pin: FilesPin) => void;
  readonly reorderPins: (pinIds: readonly number[]) => void;
  readonly chooseSort: (id: string) => void;
  readonly chooseView: (id: string) => void;
}

type Choices = Readonly<Record<string, () => void>>;

function choosing(choices: Choices, otherwise?: (id: string) => void) {
  return (id: string): void => {
    const chosen = choices[id];
    if (chosen === undefined) {
      otherwise?.(id);
    } else {
      chosen();
    }
  };
}

export interface ItemMenuRequest {
  readonly position: MenuPoint;
  readonly clicked: FilesEntry;
  readonly targets: readonly FilesEntry[];
  readonly searching: boolean;
  readonly pinned: boolean;
  readonly clipboard: FilesClipboard | null;
}

export function itemMenuAt(
  request: ItemMenuRequest,
  commands: MenuCommands,
): OpenMenu {
  const { clicked, targets } = request;
  const paths = targets.map((entry) => entry.path);
  return {
    label:
      targets.length === 1
        ? `Actions for ${clicked.name}`
        : `Actions for ${formatSelectedCount(targets.length)}`,
    position: request.position,
    entries: itemMenu(request),
    choose: choosing({
      open: () => {
        commands.open(clicked);
      },
      "open-folder": () => {
        commands.reveal(clicked.path);
      },
      download: () => {
        commands.download(clicked);
      },
      cut: () => {
        commands.hold("move", paths);
      },
      copy: () => {
        commands.hold("copy", paths);
      },
      paste: () => {
        commands.pasteInto(clicked.path);
      },
      rename: () => {
        commands.startRename(clicked);
      },
      delete: () => {
        commands.trashEntries(targets);
      },
      pin: () => {
        commands.pinFolder(clicked.path);
      },
      unpin: () => {
        commands.unpinFolder(clicked.path);
      },
    }),
  };
}

export interface BlankMenuRequest {
  readonly position: MenuPoint;
  readonly folder: string;
  readonly actions: AvailableActions;
  readonly order: EntryOrder;
  readonly layout: FilesLayout;
}

export function blankMenuAt(
  request: BlankMenuRequest,
  commands: MenuCommands,
): OpenMenu {
  return {
    label: "Actions for this folder",
    position: request.position,
    entries: blankMenu(request),
    choose: choosing(
      {
        "new-folder": commands.startNewFolder,
        upload: commands.pickUpload,
        paste: () => {
          commands.pasteInto(request.folder);
        },
      },
      (id) => {
        commands.chooseSort(id);
        commands.chooseView(id);
      },
    ),
  };
}

export interface TreeMenuRequest {
  readonly position: MenuPoint;
  readonly path: string;
  readonly pinned: boolean;
  readonly clipboard: FilesClipboard | null;
}

export function treeMenuAt(
  request: TreeMenuRequest,
  commands: MenuCommands,
): OpenMenu {
  const { path } = request;
  return {
    label: path === "" ? "Actions for the drive" : `Actions for ${path}`,
    position: request.position,
    entries: treeMenu(request),
    choose: choosing({
      open: () => {
        commands.openFolder(path);
      },
      cut: () => {
        commands.hold("move", [path]);
      },
      copy: () => {
        commands.hold("copy", [path]);
      },
      paste: () => {
        commands.pasteInto(path);
      },
      delete: () => {
        commands.trashFolder(path);
      },
      pin: () => {
        commands.pinFolder(path);
      },
      unpin: () => {
        commands.unpinFolder(path);
      },
    }),
  };
}

export interface PinMenuRequest {
  readonly position: MenuPoint;
  readonly pin: FilesPin;
  readonly pins: readonly FilesPin[];
  readonly clipboard: FilesClipboard | null;
}

export function pinMenuAt(
  request: PinMenuRequest,
  commands: MenuCommands,
): OpenMenu {
  const { pin, pins } = request;
  return {
    label: `Actions for the pinned folder ${pin.name}`,
    position: request.position,
    entries: pinMenu(request),
    choose: choosing({
      open: () => {
        commands.openFolder(pin.path);
      },
      paste: () => {
        commands.pasteInto(pin.path);
      },
      "move-up": () => {
        commands.reorderPins(pinsAfterStep(pins, pin.id, -1));
      },
      "move-down": () => {
        commands.reorderPins(pinsAfterStep(pins, pin.id, 1));
      },
      unpin: () => {
        commands.unpin(pin);
      },
    }),
  };
}
