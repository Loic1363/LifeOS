import type { FilesEntry } from "@lifeos/contracts";
import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import type { MenuPoint } from "../../ui";
import {
  carries,
  draggedPaths,
  DRAGGED_ITEMS_TYPE,
  type EntryCommand,
  outcomeOfClick,
  outcomeOfKey,
  readDraggedPaths,
  selectionAfterCheck,
  writeDraggedPaths,
} from "./entries-interaction";
import type { EntryOrder, SortColumn } from "./entry-order";
import { isFolder } from "./file-kinds";
import { focusedOn, type Selection } from "./selection";

export interface NameEdit {
  readonly path: string | null;
  readonly error: string | null;
  readonly busy: boolean;
}

export interface EntriesViewProps {
  label: string;
  entries: readonly FilesEntry[];
  selection: Selection;
  order: EntryOrder;
  showPlace: boolean;
  openedPath: string | null;
  cutPaths: ReadonlySet<string>;
  nameEdit: NameEdit | null;
  onOrder: (column: SortColumn) => void;
  onSelect: (selection: Selection) => void;
  onOpen: (entry: FilesEntry) => void;
  onCommand: (command: EntryCommand) => void;
  onMenu: (entry: FilesEntry, position: MenuPoint) => void;
  onDropOnFolder: (folder: string, paths: readonly string[]) => void;
  onSubmitName: (name: string) => void;
  onCancelName: () => void;
}

export const ENTRY_PATH_ATTRIBUTE = "data-entry-path";

export interface PathDropHandlers {
  onDragOver: (event: DragEvent<HTMLElement>) => void;
  onDragLeave: () => void;
  onDrop: (event: DragEvent<HTMLElement>) => void;
}

export interface PathDrop {
  readonly target: string | null;
  readonly handlersFor: (path: string) => PathDropHandlers;
}

export function usePathDrop(
  onDrop: (folder: string, paths: readonly string[]) => void,
): PathDrop {
  const [target, setTarget] = useState<string | null>(null);
  return {
    target,
    handlersFor: (path) => ({
      onDragOver: (event) => {
        if (carries(event.dataTransfer, DRAGGED_ITEMS_TYPE)) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setTarget(path);
        }
      },
      onDragLeave: () => {
        setTarget(null);
      },
      onDrop: (event) => {
        const paths = readDraggedPaths(event.dataTransfer).filter(
          (dragged) => dragged !== path,
        );
        setTarget(null);
        if (paths.length > 0) {
          event.preventDefault();
          event.stopPropagation();
          onDrop(path, paths);
        }
      },
    }),
  };
}

const CHECK_BOX = "checkbox";

function isCheckBox(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.type === CHECK_BOX;
}

function isTypedIn(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.type !== CHECK_BOX;
}

function togglesItsOwnBox(event: KeyboardEvent<HTMLElement>): boolean {
  return event.key === " " && isCheckBox(event.target);
}

function useFocusedEntry(
  focus: string | null,
): (path: string) => (element: HTMLElement | null) => void {
  const elements = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    const element = focus === null ? undefined : elements.current.get(focus);
    const holder = element?.closest<HTMLElement>("[data-entries]") ?? null;
    if (
      element !== undefined &&
      holder?.contains(document.activeElement) === true &&
      document.activeElement !== element &&
      !isTypedIn(document.activeElement)
    ) {
      element.focus();
    }
  }, [focus]);

  return (path) => (element) => {
    if (element === null) {
      elements.current.delete(path);
    } else {
      elements.current.set(path, element);
    }
  };
}

function belowOf(element: Element | undefined): MenuPoint {
  const box = element?.getBoundingClientRect();
  return { x: box?.left ?? 0, y: box?.bottom ?? 0 };
}

export interface EntryItemProps {
  ref: (element: HTMLElement | null) => void;
  tabIndex: number;
  draggable: boolean;
  "aria-selected": boolean;
  "data-entry-path": string;
  "data-opened": boolean;
  "data-cut": boolean;
  "data-drop-target": boolean;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  onContextMenu: (event: MouseEvent<HTMLElement>) => void;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onDragOver?: (event: DragEvent<HTMLElement>) => void;
  onDragLeave?: () => void;
  onDrop?: (event: DragEvent<HTMLElement>) => void;
}

export interface EntriesView {
  readonly paths: readonly string[];
  readonly selecting: boolean;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  readonly itemProps: (entry: FilesEntry) => EntryItemProps;
  readonly check: (entry: FilesEntry, shiftKey: boolean) => void;
}

export function useEntriesView({
  entries,
  selection,
  openedPath,
  cutPaths,
  nameEdit,
  onSelect,
  onOpen,
  onCommand,
  onMenu,
  onDropOnFolder,
}: EntriesViewProps): EntriesView {
  const paths = entries.map((entry) => entry.path);
  const refFor = useFocusedEntry(selection.focus);
  const drop = usePathDrop(onDropOnFolder);
  const tabStop = selection.focus ?? paths[0] ?? null;
  const elements = useRef(new Map<string, HTMLElement>());

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (isTypedIn(event.target) || togglesItsOwnBox(event)) {
      return;
    }
    const outcome = outcomeOfKey(event, selection, paths);
    if (outcome === null) {
      return;
    }
    event.preventDefault();
    if (outcome.kind === "selection") {
      onSelect(outcome.selection);
      return;
    }
    const focused = entries.find((entry) => entry.path === selection.focus);
    if (outcome.command === "menu" && focused !== undefined) {
      onMenu(focused, belowOf(elements.current.get(focused.path)));
    } else if (outcome.command !== "menu") {
      onCommand(outcome.command);
    }
  };

  return {
    paths,
    selecting: selection.paths.size > 0,
    onKeyDown,
    check: (entry, shiftKey) => {
      onSelect(selectionAfterCheck(selection, paths, entry.path, shiftKey));
    },
    itemProps: (entry) => ({
      ref: (element) => {
        refFor(entry.path)(element);
        if (element === null) {
          elements.current.delete(entry.path);
        } else {
          elements.current.set(entry.path, element);
        }
      },
      tabIndex: tabStop === entry.path ? 0 : -1,
      draggable: nameEdit?.path !== entry.path,
      "aria-selected": selection.paths.has(entry.path),
      "data-entry-path": entry.path,
      "data-opened": openedPath === entry.path,
      "data-cut": cutPaths.has(entry.path),
      "data-drop-target": drop.target === entry.path,
      onClick: (event) => {
        const outcome = outcomeOfClick(selection, paths, entry.path, event);
        if (outcome.kind === "selection") {
          onSelect(outcome.selection);
        } else {
          onSelect(focusedOn(selection, entry.path));
          onOpen(entry);
        }
      },
      onContextMenu: (event) => {
        event.preventDefault();
        event.stopPropagation();
        onMenu(entry, { x: event.clientX, y: event.clientY });
      },
      onDragStart: (event) => {
        writeDraggedPaths(
          event.dataTransfer,
          draggedPaths(selection, paths, entry.path),
        );
        event.dataTransfer.effectAllowed = "move";
      },
      ...(isFolder(entry) ? drop.handlersFor(entry.path) : {}),
    }),
  };
}
