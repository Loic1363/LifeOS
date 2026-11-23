import type { FilesEntry, FilesPin, FilesTrashItem } from "@lifeos/contracts";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type MouseEvent,
} from "react";
import {
  fileContentUrl,
  useFileActions,
  useFileEntries,
  useFileSearch,
  useFilesLockActions,
  useFilesTrash,
  useFolderProbe,
  useSubfolderLists,
} from "../../data";
import { type MenuPoint, useNarrowViewport } from "../../ui";
import { availableActions } from "./available-actions";
import {
  canPasteInto,
  clipboardAfterPaste,
  clipboardOf,
  type ClipboardMode,
  type FilesClipboard,
} from "./clipboard";
import { droppedFilesOf, FOLDERS_SKIPPED } from "./dropped-files";
import {
  carries,
  DESKTOP_FILES_TYPE,
  type EntryCommand,
  targetsOf,
} from "./entries-interaction";
import { ENTRY_PATH_ATTRIBUTE, type NameEdit } from "./entries-view";
import {
  layoutOfMenu,
  NAVIGATION_PANE_ID,
  orderAfterMenu,
} from "./entry-menus";
import {
  DEFAULT_ORDER,
  type EntryOrder,
  orderAfterChoosing,
  orderedEntries,
  type SortColumn,
} from "./entry-order";
import {
  blankMenuAt,
  itemMenuAt,
  type MenuCommands,
  type OpenMenu,
  pinMenuAt,
  treeMenuAt,
} from "./explorer-menu-actions";
import type { ToolbarAction } from "./ExplorerToolbar";
import { isFolder } from "./file-kinds";
import {
  type FilesLocation,
  folderLocation,
  isInside,
  isSearching,
  locationAbove,
  parentOf,
  ROOT_LOCATION,
  searchedFolder,
  type SearchScope,
  TRASH_LOCATION,
} from "./files-location";
import { messageOfFilesError } from "./files-messages";
import { treeOf } from "./folder-tree";
import type { ItemAction } from "./item-actions";
import {
  type HistoryMove,
  isSamePlace,
  locationOfPlace,
  placeOfLocation,
} from "./page-history";
import { namesAFile, pathOfEntry, pathRefusalText } from "./path-entry";
import type { PhoneAction } from "./PhoneMoreSheet";
import {
  NO_SELECTION,
  type Selection,
  selectOnly,
  withinOrder,
} from "./selection";
import { startDownload } from "./start-download";
import { useNameEditing } from "./use-name-editing";
import { usePageMoves } from "./use-page-moves";
import { usePins } from "./use-pins";
import { useTransfer } from "./use-transfer";
import { useUploads } from "./use-uploads";
import { useViewPreferences } from "./use-view-preferences";
import type { ColumnId, PaneState, ViewPreferences } from "./view-preferences";

export interface NavigateOptions {
  readonly replace?: boolean;
}

export interface FilesBrowserProps {
  location: FilesLocation;
  hrefOf: (location: FilesLocation) => string;
  onNavigate: (location: FilesLocation, options?: NavigateOptions) => void;
}

export const ENTRIES_SHOWN_AT_ONCE = 500;

export type PaneName = "navigation" | "preview";

export type Explorer = ReturnType<typeof useExplorer>;

export function useExplorer({
  location,
  hrefOf,
  onNavigate,
}: FilesBrowserProps) {
  const narrow = useNarrowViewport();
  const actions = useFileActions();
  const lock = useFilesLockActions();
  const probe = useFolderProbe();
  const uploads = useUploads(actions);
  const view = useViewPreferences();
  const moves = usePageMoves(location);
  const { preferences, bounds } = view;
  const uploadInput = useRef<HTMLInputElement>(null);
  const [order, setOrder] = useState<EntryOrder>(DEFAULT_ORDER);
  const [selection, setSelection] = useState<Selection>(NO_SELECTION);
  const [shownCount, setShownCount] = useState(ENTRIES_SHOWN_AT_ONCE);
  const [clipboard, setClipboard] = useState<FilesClipboard | null>(null);
  const [sheetEntries, setSheetEntries] = useState<
    readonly FilesEntry[] | null
  >(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const [pathEditing, setPathEditing] = useState(false);
  const [pathError, setPathError] = useState<string | null>(null);
  const [fullScreenPath, setFullScreenPath] = useState<string | null>(null);
  const [pendingReveal, setPendingReveal] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<string | null>(null);

  const clearSelection = (): void => {
    setSelection(NO_SELECTION);
  };
  const naming = useNameEditing(
    actions,
    location.path,
    clearSelection,
    setNotice,
  );
  const transfer = useTransfer(actions, clearSelection);
  const { pins, pinnedPaths, pinFolder, unpin, unpinFolder, reorder } =
    usePins(setNotice);

  const inTrash = location.view === "trash";
  const searching = isSearching(location);
  const { showHidden } = preferences;
  const listing = useFileEntries({ path: location.path, showHidden });
  const search = useFileSearch(
    searching ? { path: searchedFolder(location), showHidden } : null,
    location.query,
  );
  const trash = useFilesTrash(inTrash);
  const subfolders = useSubfolderLists(
    narrow ? [] : [...moves.expanded],
    showHidden,
  );

  const folderEntries = listing.data?.entries ?? [];
  const results = search.data?.results ?? [];
  const ordered = orderedEntries(searching ? results : folderEntries, order);
  const shown = ordered.slice(0, shownCount);
  const paths = shown.map((entry) => entry.path);
  const current = withinOrder(selection, paths);
  const chosen = shown.filter((entry) => current.paths.has(entry.path));

  if (
    pendingReveal !== null &&
    !searching &&
    !inTrash &&
    listing.data?.path === parentOf(pendingReveal)
  ) {
    const index = ordered.findIndex((entry) => entry.path === pendingReveal);
    setPendingReveal(null);
    if (index !== -1) {
      setShownCount(Math.max(shownCount, index + 1));
      setSelection(selectOnly(pendingReveal));
      setRevealed(pendingReveal);
    }
  }

  useEffect(() => {
    if (revealed !== null) {
      document
        .querySelector<HTMLElement>(
          `[${ENTRY_PATH_ATTRIBUTE}="${CSS.escape(revealed)}"]`,
        )
        ?.focus();
    }
  }, [revealed]);

  const previewed =
    location.preview === null
      ? undefined
      : searching
        ? results.find(
            (entry) => entry.path === location.preview && !isFolder(entry),
          )
        : folderEntries.find(
            (entry) => entry.name === location.preview && !isFolder(entry),
          );
  const [onlyChosen] = chosen;
  const paneShown = !narrow && !inTrash && preferences.preview.shown;
  const paneEntry =
    previewed ??
    (chosen.length === 1 && onlyChosen !== undefined && !isFolder(onlyChosen)
      ? onlyChosen
      : null);
  const viewerEntry = paneShown
    ? paneEntry !== null && paneEntry.path === fullScreenPath
      ? paneEntry
      : null
    : (previewed ?? null);
  const images = ordered.filter((entry) => entry.kind === "image");
  const imageIndex =
    viewerEntry === null
      ? -1
      : images.findIndex((entry) => entry.path === viewerEntry.path);

  const available = availableActions({
    inTrash,
    searching,
    folder: location.path,
    targets: chosen,
    clipboard,
  });

  const go = (
    next: FilesLocation,
    options?: NavigateOptions,
    move: HistoryMove = "open",
  ): void => {
    if (!isSamePlace(placeOfLocation(next), placeOfLocation(location))) {
      moves.announce(move);
      setSelection(NO_SELECTION);
      setShownCount(ENTRIES_SHOWN_AT_ONCE);
      setNotice(null);
      naming.cancel();
      setFullScreenPath(null);
    }
    onNavigate(next, options);
  };

  const openFolder = (path: string): void => {
    go(folderLocation(path));
  };

  const preview = (entry: FilesEntry | null): void => {
    const named = entry === null ? null : searching ? entry.path : entry.name;
    onNavigate({ ...location, preview: named }, { replace: true });
  };

  const open = (entry: FilesEntry): void => {
    if (isFolder(entry)) {
      openFolder(entry.path);
    } else {
      preview(entry);
    }
  };

  const reveal = (path: string): void => {
    openFolder(parentOf(path));
    setPendingReveal(path);
  };

  const stepTo = (index: number): (() => void) | undefined => {
    const image = imageIndex === -1 ? undefined : images[index];
    return image === undefined
      ? undefined
      : () => {
          if (fullScreenPath !== null) {
            setFullScreenPath(image.path);
          }
          preview(image);
        };
  };

  const run = (
    change: () => Promise<unknown>,
    afterwards?: () => void,
  ): void => {
    setNotice(null);
    change()
      .then(() => {
        setSelection(NO_SELECTION);
        afterwards?.();
      })
      .catch((error: unknown) => {
        setNotice(messageOfFilesError(error));
      });
  };

  const withPane = (name: PaneName, pane: PaneState): ViewPreferences => ({
    ...preferences,
    [name]: pane,
  });

  const withColumn = (column: ColumnId, width: number): ViewPreferences => ({
    ...preferences,
    columns: { ...preferences.columns, [column]: width },
  });

  const download = (entry: FilesEntry): void => {
    startDownload(fileContentUrl(entry.path, true));
  };

  const trashEntries = (entries: readonly FilesEntry[]): void => {
    if (entries.length > 0) {
      run(() => actions.trash(entries.map((entry) => entry.path)));
    }
  };

  const hold = (mode: ClipboardMode, held: readonly string[]): void => {
    setClipboard(clipboardOf(mode, held));
  };

  const pasteInto = (folder: string): void => {
    if (clipboard === null || !canPasteInto(clipboard, folder)) {
      return;
    }
    const pasted = clipboard;
    run(
      () =>
        pasted.mode === "move"
          ? actions.move(pasted.paths, folder)
          : actions.copy(pasted.paths, folder),
      () => {
        setClipboard(clipboardAfterPaste(pasted));
      },
    );
  };

  const moveInto = (folder: string, dragged: readonly string[]): void => {
    const moved = dragged.filter(
      (path) => parentOf(path) !== folder && !isInside(folder, path),
    );
    if (moved.length > 0) {
      run(() => actions.move(moved, folder));
    }
  };

  const pickUpload = (): void => {
    uploadInput.current?.click();
  };

  const chooseSort = (id: string): void => {
    setOrder(orderAfterMenu(order, id));
  };

  const chooseView = (id: string): void => {
    const layout = layoutOfMenu(id);
    if (layout !== null) {
      view.keep({ ...preferences, layout });
    } else if (id === NAVIGATION_PANE_ID) {
      view.keep(
        withPane("navigation", {
          ...preferences.navigation,
          shown: !preferences.navigation.shown,
        }),
      );
    }
  };

  const menuCommands: MenuCommands = {
    open,
    openFolder,
    reveal,
    download,
    hold,
    pasteInto,
    startRename: naming.startRename,
    startNewFolder: naming.startNewFolder,
    pickUpload,
    trashEntries,
    trashFolder: (path) => {
      run(
        () => actions.trash([path]),
        () => {
          if (isInside(location.path, path)) {
            openFolder(parentOf(path));
          }
        },
      );
    },
    pinFolder,
    unpinFolder,
    unpin,
    reorderPins: reorder,
    chooseSort,
    chooseView,
  };

  const act = (entries: readonly FilesEntry[], action: ItemAction): void => {
    const [first] = entries;
    if (first === undefined) {
      return;
    }
    switch (action) {
      case "download":
        download(first);
        return;
      case "rename":
        naming.startRename(first);
        return;
      case "move":
      case "copy":
        transfer.start(
          action,
          entries.map((entry) => entry.path),
        );
        return;
      case "pin":
        pinFolder(first.path);
        return;
      case "unpin":
        unpinFolder(first.path);
        return;
      case "delete":
        trashEntries(entries);
    }
  };

  const command = (wanted: EntryCommand): void => {
    const targetPaths = targetsOf(current, paths);
    const targets = shown.filter((entry) => targetPaths.includes(entry.path));
    const focused = shown.find((entry) => entry.path === current.focus);
    const [first] = targets;
    switch (wanted) {
      case "open":
        if (focused !== undefined) {
          open(focused);
        }
        return;
      case "delete":
        trashEntries(targets);
        return;
      case "rename":
        if (targets.length === 1 && first !== undefined) {
          naming.startRename(first);
        }
        return;
      case "cut":
        hold("move", targetPaths);
        return;
      case "copy":
        hold("copy", targetPaths);
        return;
      case "paste":
        if (!searching) {
          pasteInto(location.path);
        }
        return;
      case "menu":
    }
  };

  const toolbarAction = (action: ToolbarAction): void => {
    const [first] = chosen;
    const chosenPaths = chosen.map((entry) => entry.path);
    switch (action) {
      case "new-folder":
        naming.startNewFolder();
        return;
      case "upload":
        pickUpload();
        return;
      case "cut":
        hold("move", chosenPaths);
        return;
      case "copy":
        hold("copy", chosenPaths);
        return;
      case "paste":
        pasteInto(location.path);
        return;
      case "rename":
        if (first !== undefined) {
          naming.startRename(first);
        }
        return;
      case "delete":
        trashEntries(chosen);
        return;
      case "preview-pane":
        view.keep(
          withPane("preview", {
            ...preferences.preview,
            shown: !preferences.preview.shown,
          }),
        );
        return;
      case "show-hidden":
        view.keep({ ...preferences, showHidden: !showHidden });
        return;
      case "empty-trash":
        run(() => actions.emptyTrash());
        return;
      case "lock":
        void lock.lock();
    }
  };

  const closePath = (): void => {
    setPathEditing(false);
    setPathError(null);
  };

  const acceptsDesktopFiles = (event: DragEvent<HTMLElement>): boolean =>
    !inTrash && !searching && carries(event.dataTransfer, DESKTOP_FILES_TYPE);

  const editedOnThePhone = narrow ? naming.edited : null;
  const nameEdit: NameEdit | null =
    naming.edited === null || narrow
      ? null
      : {
          path:
            naming.edited.kind === "rename" ? naming.edited.entry.path : null,
          error: naming.error,
          busy: naming.saving,
        };
  const above = locationAbove(location);
  const trashCount = trash.data?.items.length ?? 0;

  return {
    narrow,
    location,
    hrefOf,
    preferences,
    bounds,
    order,
    inTrash,
    searching,
    source: searching ? search : listing,
    searchAnswer: searching ? (search.data ?? null) : null,
    trash,
    trashCount,
    ordered,
    shown,
    selection: current,
    chosen,
    pins,
    pinnedPaths,
    tree: treeOf(moves.expanded, subfolders),
    space: listing.data?.space ?? null,
    itemCount: inTrash ? trashCount : ordered.length,
    available,
    clipboard,
    notice,
    dropping,
    menu,
    nameEdit,
    editedOnThePhone,
    naming,
    transfer,
    sheetEntries,
    moreOpen,
    pathEditing,
    pathError,
    paneShown,
    paneEntry,
    viewerEntry,
    uploads,
    uploadInput,
    canGoBack: moves.back !== null,
    canGoForward: moves.forward !== null,
    canGoUp: above !== null,
    go,
    open,
    pasteInto,
    openFolder,
    download,
    moveInto,
    reorderPins: reorder,
    command,
    toolbarAction,
    chooseSort,
    chooseView,
    select: setSelection,
    clearSelection,
    toggleFolder: moves.toggleFolder,
    unpinCurrentFolder: () => {
      unpinFolder(location.path);
    },
    retry: () => {
      void actions.reload();
    },
    goBack: () => {
      if (moves.back !== null) {
        go(locationOfPlace(moves.back), undefined, "back");
      }
    },
    goForward: () => {
      if (moves.forward !== null) {
        go(locationOfPlace(moves.forward), undefined, "forward");
      }
    },
    goUp: () => {
      if (above !== null) {
        go(above);
      }
    },
    openTrash: () => {
      go(TRASH_LOCATION);
    },
    backToRoot: () => {
      go(ROOT_LOCATION);
    },
    sortBy: (column: SortColumn) => {
      setOrder(orderAfterChoosing(order, column));
    },
    showMore: () => {
      setShownCount(shownCount + ENTRIES_SHOWN_AT_ONCE);
    },
    showPane: (name: PaneName, width: number) => {
      view.show(withPane(name, { shown: true, width }));
    },
    keepPane: (name: PaneName, width: number) => {
      view.keep(withPane(name, { shown: true, width }));
    },
    showColumn: (column: ColumnId, width: number) => {
      view.show(withColumn(column, width));
    },
    keepColumn: (column: ColumnId, width: number) => {
      view.keep(withColumn(column, width));
    },
    openItemMenu: (clicked: FilesEntry, position: MenuPoint) => {
      setMenu(
        itemMenuAt(
          {
            position,
            clicked,
            targets: current.paths.has(clicked.path) ? chosen : [clicked],
            searching,
            pinned: pinnedPaths.has(clicked.path),
            clipboard,
          },
          menuCommands,
        ),
      );
    },
    openBlankMenu: (event: MouseEvent<HTMLElement>) => {
      if (inTrash || event.target instanceof HTMLInputElement) {
        return;
      }
      event.preventDefault();
      setMenu(
        blankMenuAt(
          {
            position: { x: event.clientX, y: event.clientY },
            folder: location.path,
            actions: available,
            order,
            layout: preferences.layout,
          },
          menuCommands,
        ),
      );
    },
    openTreeMenu: (path: string, position: MenuPoint) => {
      setMenu(
        treeMenuAt(
          { position, path, pinned: pinnedPaths.has(path), clipboard },
          menuCommands,
        ),
      );
    },
    openPinMenu: (pin: FilesPin, position: MenuPoint) => {
      setMenu(pinMenuAt({ position, pin, pins, clipboard }, menuCommands));
    },
    closeMenu: () => {
      setMenu(null);
    },
    clearClipboard: () => {
      setClipboard(null);
    },
    editPath: () => {
      setPathError(null);
      setPathEditing(true);
    },
    closePath,
    submitPath: (typed: string) => {
      const path = pathOfEntry(typed);
      probe({ path, showHidden })
        .then(() => {
          closePath();
          openFolder(path);
        })
        .catch((error: unknown) => {
          if (namesAFile(error)) {
            closePath();
            reveal(path);
          } else {
            setPathError(pathRefusalText(path, error));
          }
        });
    },
    searchFor: (text: string) => {
      go(
        {
          ...location,
          view: "folder",
          query: text,
          scope: text === "" ? "drive" : location.scope,
          preview: null,
        },
        { replace: true },
      );
    },
    searchIn: (scope: SearchScope) => {
      go({ ...location, scope, preview: null }, { replace: true });
    },
    openFullScreen: (entry: FilesEntry) => {
      setFullScreenPath(entry.path);
    },
    closeViewer: () => {
      if (paneShown) {
        setFullScreenPath(null);
      } else {
        preview(null);
      }
    },
    stepPrevious: stepTo(imageIndex - 1),
    stepNext: stepTo(imageIndex + 1),
    restore: (item: FilesTrashItem) => {
      run(() => actions.restore([item.id]));
    },
    deletePermanently: (item: FilesTrashItem) => {
      run(() => actions.deletePermanently(item.id));
    },
    openSheet: setSheetEntries,
    closeSheet: () => {
      setSheetEntries(null);
    },
    actFromSheet: (entries: readonly FilesEntry[], action: ItemAction) => {
      setSheetEntries(null);
      act(entries, action);
    },
    openMore: () => {
      setMoreOpen(true);
    },
    closeMore: () => {
      setMoreOpen(false);
    },
    phoneAction: (action: PhoneAction) => {
      setMoreOpen(false);
      if (action === "trash") {
        go(TRASH_LOCATION);
      } else {
        toolbarAction(action);
      }
    },
    sortFromThePhone: (column: SortColumn) => {
      setMoreOpen(false);
      setOrder(orderAfterChoosing(order, column));
    },
    picked: (event: ChangeEvent<HTMLInputElement>) => {
      uploads.add(location.path, [...(event.target.files ?? [])]);
      event.target.value = "";
    },
    dropHandlers: {
      "data-dropping": dropping,
      onDragOver: (event: DragEvent<HTMLElement>) => {
        if (acceptsDesktopFiles(event)) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
          setDropping(true);
        }
      },
      onDragLeave: (event: DragEvent<HTMLElement>) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setDropping(false);
        }
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        if (!acceptsDesktopFiles(event)) {
          return;
        }
        event.preventDefault();
        setDropping(false);
        const dropped = droppedFilesOf(event.dataTransfer);
        setNotice(dropped.skippedFolders > 0 ? FOLDERS_SKIPPED : null);
        uploads.add(location.path, dropped.files);
      },
    },
  };
}
