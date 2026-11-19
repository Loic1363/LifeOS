import type { FilesEntry, FilesSearchResponse } from "@lifeos/contracts";
import {
  useState,
  type DragEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  apiErrorCodeOf,
  fileContentUrl,
  useFileActions,
  useFileEntries,
  useFileSearch,
  useFilesLockActions,
  useFilesTrash,
} from "../../data";
import { formatItemCount, formatSearchDuration } from "../../style";
import { Button, EmptySurface, useNarrowViewport } from "../../ui";
import { DestinationPanel, type TransferMode } from "./DestinationPanel";
import { droppedFilesOf, FOLDERS_SKIPPED } from "./dropped-files";
import {
  carries,
  DESKTOP_FILES_TYPE,
  type EntryCommand,
} from "./entries-interaction";
import {
  DEFAULT_ORDER,
  type EntryOrder,
  orderAfterChoosing,
  orderedEntries,
} from "./entry-order";
import { isFolder } from "./file-kinds";
import { FileGrid } from "./FileGrid";
import { FileTable } from "./FileTable";
import { FileViewer } from "./FileViewer";
import {
  type FilesLocation,
  folderLocation,
  parentOf,
  ROOT_LOCATION,
} from "./files-location";
import {
  DRIVE_UNREACHABLE,
  FILES_NOT_SET_UP,
  messageOfFilesError,
} from "./files-messages";
import styles from "./files.module.css";
import { FilesToolbar } from "./FilesToolbar";
import { ItemSheet } from "./ItemSheet";
import { NameForm } from "./NameForm";
import { NO_SELECTION, type Selection, withinOrder } from "./selection";
import { type ItemAction, SelectionBar } from "./SelectionBar";
import { startDownload } from "./start-download";
import { TrashView } from "./TrashView";
import { UploadPanel } from "./UploadPanel";
import { useUploads } from "./use-uploads";
import {
  readViewPreferences,
  type ViewPreferences,
  writeViewPreferences,
} from "./view-preferences";

export interface NavigateOptions {
  readonly replace?: boolean;
}

export interface FilesBrowserProps {
  location: FilesLocation;
  hrefOf: (location: FilesLocation) => string;
  onNavigate: (location: FilesLocation, options?: NavigateOptions) => void;
}

export const ENTRIES_SHOWN_AT_ONCE = 500;
export const EMPTY_FOLDER =
  "This folder is empty. Drop files here or use Upload.";
const LOADING = "Loading…";

type NameEdit =
  | { readonly kind: "new-folder" }
  | { readonly kind: "rename"; readonly entry: FilesEntry };

interface Transfer {
  readonly mode: TransferMode;
  readonly paths: readonly string[];
}

interface ProblemProps {
  title: string;
  message: string;
  action?: ReactNode;
}

function Problem({ title, message, action }: ProblemProps): ReactElement {
  return (
    <div className={styles["problem"]} role="alert">
      <h2 className={styles["problemTitle"]}>{title}</h2>
      <p className={styles["quietNote"]}>{message}</p>
      {action}
    </div>
  );
}

function searchSummary(answer: FilesSearchResponse): string {
  const found = `${formatItemCount(answer.results.length)} found in ${formatSearchDuration(answer.elapsedMs)}`;
  if (answer.cut === "time") {
    return `${found}. The search stopped at its time limit: open a subfolder to narrow it.`;
  }
  return answer.cut === "count"
    ? `${found}. Only the first results are shown: type more to narrow it.`
    : found;
}

export function FilesBrowser({
  location,
  hrefOf,
  onNavigate,
}: FilesBrowserProps): ReactElement {
  const narrow = useNarrowViewport();
  const actions = useFileActions();
  const lock = useFilesLockActions();
  const uploads = useUploads(actions);
  const [preferences, setPreferences] = useState(readViewPreferences);
  const [order, setOrder] = useState<EntryOrder>(DEFAULT_ORDER);
  const [selection, setSelection] = useState<Selection>(NO_SELECTION);
  const [shownCount, setShownCount] = useState(ENTRIES_SHOWN_AT_ONCE);
  const [nameEdit, setNameEdit] = useState<NameEdit | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sheetEntry, setSheetEntry] = useState<FilesEntry | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);

  const inTrash = location.view === "trash";
  const searching = !inTrash && location.query !== "";
  const folder = { path: location.path, showHidden: preferences.showHidden };
  const listing = useFileEntries(inTrash ? null : folder);
  const search = useFileSearch(searching ? folder : null, location.query);
  const trash = useFilesTrash(inTrash);
  const layout = narrow ? "list" : preferences.layout;

  const source = searching ? search : listing;
  const ordered = orderedEntries(
    (searching ? search.data?.results : listing.data?.entries) ?? [],
    order,
  );
  const shown = ordered.slice(0, shownCount);
  const paths = shown.map((entry) => entry.path);
  const current = withinOrder(selection, paths);
  const chosen = shown.filter((entry) => current.paths.has(entry.path));

  const folderEntries = listing.data?.entries ?? [];
  const previewed =
    location.preview === null
      ? undefined
      : folderEntries.find(
          (entry) => entry.name === location.preview && !isFolder(entry),
        );
  const images = orderedEntries(folderEntries, order).filter(
    (entry) => entry.kind === "image",
  );
  const imageIndex =
    previewed === undefined
      ? -1
      : images.findIndex((entry) => entry.path === previewed.path);

  const changePreferences = (next: ViewPreferences): void => {
    setPreferences(next);
    writeViewPreferences(next);
  };

  const preview = (name: string | null): void => {
    onNavigate({ ...location, preview: name }, { replace: true });
  };

  const stepTo = (index: number): (() => void) | undefined => {
    const image = imageIndex === -1 ? undefined : images[index];
    return image === undefined
      ? undefined
      : () => {
          preview(image.name);
        };
  };

  const open = (entry: FilesEntry): void => {
    setSelection(NO_SELECTION);
    setShownCount(ENTRIES_SHOWN_AT_ONCE);
    if (isFolder(entry)) {
      onNavigate(folderLocation(entry.path));
      return;
    }
    onNavigate({
      path: searching ? parentOf(entry.path) : location.path,
      view: "folder",
      query: "",
      preview: entry.name,
    });
  };

  const run = (change: () => Promise<unknown>): void => {
    setNotice(null);
    setBusy(true);
    change()
      .then(() => {
        setSelection(NO_SELECTION);
      })
      .catch((error: unknown) => {
        setNotice(messageOfFilesError(error));
      })
      .finally(() => {
        setBusy(false);
      });
  };

  const act = (entries: readonly FilesEntry[], action: ItemAction): void => {
    const [first] = entries;
    if (first === undefined) {
      return;
    }
    const chosenPaths = entries.map((entry) => entry.path);
    switch (action) {
      case "download":
        startDownload(fileContentUrl(first.path, true));
        return;
      case "rename":
        setNameError(null);
        setNameEdit({ kind: "rename", entry: first });
        return;
      case "move":
      case "copy":
        setTransferError(null);
        setTransfer({ mode: action, paths: chosenPaths });
        return;
      case "delete":
        run(() => actions.trash(chosenPaths));
    }
  };

  const command = (wanted: EntryCommand): void => {
    const focused =
      shown.find((entry) => entry.path === current.focus) ?? chosen[0];
    if (wanted === "open" && focused !== undefined) {
      open(focused);
    }
    if (wanted === "delete") {
      act(chosen, "delete");
    }
    if (wanted === "rename" && chosen.length === 1) {
      act(chosen, "rename");
    }
  };

  const submitName = (name: string): void => {
    if (nameEdit === null) {
      return;
    }
    setBusy(true);
    const saving =
      nameEdit.kind === "new-folder"
        ? actions.createFolder(location.path, name)
        : actions.rename(nameEdit.entry.path, name);
    saving
      .then(() => {
        setNameEdit(null);
        setSelection(NO_SELECTION);
      })
      .catch((error: unknown) => {
        setNameError(messageOfFilesError(error));
      })
      .finally(() => {
        setBusy(false);
      });
  };

  const confirmTransfer = (destination: string): void => {
    if (transfer === null) {
      return;
    }
    setBusy(true);
    const moving =
      transfer.mode === "move"
        ? actions.move(transfer.paths, destination)
        : actions.copy(transfer.paths, destination);
    moving
      .then(() => {
        setTransfer(null);
        setSelection(NO_SELECTION);
      })
      .catch((error: unknown) => {
        setTransferError(messageOfFilesError(error));
      })
      .finally(() => {
        setBusy(false);
      });
  };

  const acceptsDesktopFiles = (event: DragEvent<HTMLElement>): boolean =>
    !inTrash && carries(event.dataTransfer, DESKTOP_FILES_TYPE);

  const dropDesktopFiles = (event: DragEvent<HTMLElement>): void => {
    if (!acceptsDesktopFiles(event)) {
      return;
    }
    event.preventDefault();
    setDropping(false);
    const dropped = droppedFilesOf(event.dataTransfer);
    setNotice(dropped.skippedFolders > 0 ? FOLDERS_SKIPPED : null);
    uploads.add(location.path, dropped.files);
  };

  const problem = (): ReactElement | null => {
    if (!source.isError) {
      return null;
    }
    const code = apiErrorCodeOf(source.error);
    if (code === "files_locked") {
      return <p className={styles["quietNote"]}>{LOADING}</p>;
    }
    if (code === "files_unreachable") {
      return (
        <Problem
          title={DRIVE_UNREACHABLE}
          message="The drive did not answer. Check that it is switched on and connected, then try again."
          action={
            <Button
              onClick={() => {
                void actions.reload();
              }}
            >
              Try again
            </Button>
          }
        />
      );
    }
    if (code === "files_not_set_up") {
      return (
        <Problem
          title={FILES_NOT_SET_UP}
          message="FILES_ROOT is not set on the server."
        />
      );
    }
    if (code === "not_found") {
      return (
        <Problem
          title="This folder doesn't exist"
          message="It may have been moved, renamed or deleted."
          action={
            <Button
              onClick={() => {
                onNavigate(ROOT_LOCATION);
              }}
            >
              Back to Files
            </Button>
          }
        />
      );
    }
    return (
      <Problem
        title="Files can't be shown"
        message={messageOfFilesError(source.error)}
      />
    );
  };

  const entriesView = (): ReactElement => {
    const shownProblem = problem();
    if (shownProblem !== null) {
      return shownProblem;
    }
    if (source.data === undefined) {
      return <p className={styles["quietNote"]}>{LOADING}</p>;
    }
    if (ordered.length === 0) {
      return (
        <EmptySurface
          message={
            searching
              ? `Nothing named like “${location.query}” in this folder or below`
              : EMPTY_FOLDER
          }
          size="lg"
        />
      );
    }
    const view = {
      label: searching ? "Search results" : "Files",
      entries: shown,
      selection: current,
      order,
      showPlace: searching,
      onOrder: (column: EntryOrder["column"]) => {
        setOrder(orderAfterChoosing(order, column));
      },
      onSelect: setSelection,
      onOpen: open,
      onCommand: command,
      onDropOnFolder: (target: FilesEntry, dragged: readonly string[]) => {
        run(() => actions.move(dragged, target.path));
      },
    };
    return (
      <>
        {layout === "grid" ? (
          <FileGrid {...view} />
        ) : (
          <FileTable {...view} narrow={narrow} onMore={setSheetEntry} />
        )}
        {ordered.length > shown.length && (
          <div className={styles["more"]}>
            <Button
              onClick={() => {
                setShownCount(shownCount + ENTRIES_SHOWN_AT_ONCE);
              }}
            >
              {`Show more (${String(ordered.length - shown.length)} left)`}
            </Button>
          </div>
        )}
      </>
    );
  };

  const trashView = (): ReactElement => {
    if (trash.isError) {
      return (
        <Problem
          title="The trash can't be shown"
          message={messageOfFilesError(trash.error)}
        />
      );
    }
    if (trash.data === undefined) {
      return <p className={styles["quietNote"]}>{LOADING}</p>;
    }
    return (
      <TrashView
        items={trash.data.items}
        narrow={narrow}
        onRestore={(item) => {
          run(() => actions.restore([item.id]));
        }}
        onDeletePermanently={(item) => {
          run(() => actions.deletePermanently(item.id));
        }}
      />
    );
  };

  return (
    <section
      className={styles["browser"]}
      aria-label="Files"
      data-dropping={dropping}
      onDragOver={(event) => {
        if (acceptsDesktopFiles(event)) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
          setDropping(true);
        }
      }}
      onDragLeave={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setDropping(false);
        }
      }}
      onDrop={dropDesktopFiles}
    >
      <FilesToolbar
        location={location}
        space={listing.data?.space ?? null}
        narrow={narrow}
        preferences={preferences}
        trashCount={trash.data?.items.length ?? 0}
        hrefOf={hrefOf}
        onNavigate={(next) => {
          setSelection(NO_SELECTION);
          setShownCount(ENTRIES_SHOWN_AT_ONCE);
          setNotice(null);
          onNavigate(next);
        }}
        onSearch={(text) => {
          setShownCount(ENTRIES_SHOWN_AT_ONCE);
          onNavigate(
            { ...location, query: text, preview: null },
            { replace: true },
          );
        }}
        onPreferences={changePreferences}
        onNewFolder={() => {
          setNameError(null);
          setNameEdit({ kind: "new-folder" });
        }}
        onUpload={(files) => {
          uploads.add(location.path, files);
        }}
        onEmptyTrash={() => {
          run(() => actions.emptyTrash());
        }}
        onLock={() => {
          void lock.lock();
        }}
      />
      {notice !== null && (
        <p className={styles["notice"]} role="alert">
          {notice}
        </p>
      )}
      {nameEdit !== null && (
        <NameForm
          key={nameEdit.kind === "rename" ? nameEdit.entry.path : "new-folder"}
          label={
            nameEdit.kind === "rename"
              ? `Rename ${nameEdit.entry.name}`
              : "New folder"
          }
          fieldLabel={nameEdit.kind === "rename" ? "New name" : "Folder name"}
          initialName={nameEdit.kind === "rename" ? nameEdit.entry.name : ""}
          submitLabel={nameEdit.kind === "rename" ? "Rename" : "Create"}
          error={nameError}
          busy={busy}
          onSubmit={submitName}
          onCancel={() => {
            setNameEdit(null);
          }}
        />
      )}
      {!inTrash && searching && search.data !== undefined && (
        <p className={styles["quietNote"]} aria-live="polite">
          {searchSummary(search.data)}
        </p>
      )}
      {!inTrash && !narrow && chosen.length > 0 && (
        <SelectionBar
          chosen={chosen}
          onAction={(action) => {
            act(chosen, action);
          }}
          onClear={() => {
            setSelection(NO_SELECTION);
          }}
        />
      )}
      <div className={styles["entries"]}>
        {inTrash ? trashView() : entriesView()}
      </div>
      {dropping && (
        <p className={styles["dropHint"]} aria-live="polite">
          Drop to upload here
        </p>
      )}
      <ItemSheet
        entry={sheetEntry}
        onAction={(entry, action) => {
          setSheetEntry(null);
          act([entry], action);
        }}
        onClose={() => {
          setSheetEntry(null);
        }}
      />
      {transfer !== null && (
        <DestinationPanel
          mode={transfer.mode}
          paths={transfer.paths}
          startAt={location.path}
          showHidden={preferences.showHidden}
          busy={busy}
          error={transferError}
          hrefOfFolder={(path) => hrefOf(folderLocation(path))}
          onConfirm={confirmTransfer}
          onClose={() => {
            setTransfer(null);
          }}
        />
      )}
      {previewed !== undefined && (
        <FileViewer
          entry={previewed}
          onDownload={(entry) => {
            startDownload(fileContentUrl(entry.path, true));
          }}
          onPrevious={stepTo(imageIndex - 1)}
          onNext={stepTo(imageIndex + 1)}
          onClose={() => {
            preview(null);
          }}
        />
      )}
      <UploadPanel
        items={uploads.items}
        onCancel={uploads.cancel}
        onClose={uploads.clearEnded}
      />
    </section>
  );
}
