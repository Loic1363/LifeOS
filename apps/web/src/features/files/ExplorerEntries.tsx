import type { FilesSearchResponse } from "@lifeos/contracts";
import type { ReactElement, ReactNode } from "react";
import { formatItemCount, formatSearchDuration } from "../../style";
import { Button, EmptySurface } from "../../ui";
import { FileGrid } from "./FileGrid";
import { FileTable } from "./FileTable";
import type { SearchScope } from "./files-location";
import { messageOfFilesError } from "./files-messages";
import styles from "./files.module.css";
import { FilesProblem, LOADING, Problem } from "./FilesProblem";
import { PhoneList } from "./PhoneList";
import { TrashView } from "./TrashView";
import type { Explorer } from "./use-explorer";

export interface ExplorerPartProps {
  explorer: Explorer;
}

export const EMPTY_FOLDER =
  "This folder is empty. Drop files here or use Upload.";

const SCOPE_WORDS: Readonly<Record<SearchScope, string>> = {
  drive: "on the drive",
  folder: "in this folder or below",
};

function searchSummary(answer: FilesSearchResponse): string {
  const found = `${formatItemCount(answer.results.length)} found in ${formatSearchDuration(answer.elapsedMs)}`;
  if (answer.cut === "time") {
    return `${found}. The search stopped at its time limit: search one folder or type more to narrow it.`;
  }
  return answer.cut === "count"
    ? `${found}. Only the first results are shown: type more to narrow it.`
    : found;
}

function padded(content: ReactNode): ReactElement {
  return <div className={styles["padded"]}>{content}</div>;
}

export function ExplorerNotices({ explorer }: ExplorerPartProps): ReactElement {
  return (
    <>
      {explorer.notice !== null && (
        <p className={styles["notice"]} role="alert">
          {explorer.notice}
        </p>
      )}
      {explorer.searchAnswer !== null && (
        <p className={styles["searchNote"]} aria-live="polite">
          {searchSummary(explorer.searchAnswer)}
        </p>
      )}
    </>
  );
}

function TrashArea({ explorer }: ExplorerPartProps): ReactElement {
  const { trash } = explorer;
  if (trash.isError) {
    return padded(
      <Problem
        title="The trash can't be shown"
        message={messageOfFilesError(trash.error)}
      />,
    );
  }
  if (trash.data === undefined) {
    return padded(<p className={styles["quietNote"]}>{LOADING}</p>);
  }
  const listed = (
    <TrashView
      items={trash.data.items}
      narrow={explorer.narrow}
      onRestore={explorer.restore}
      onDeletePermanently={explorer.deletePermanently}
    />
  );
  return trash.data.items.length === 0 ? padded(listed) : listed;
}

function ListedEntries({ explorer }: ExplorerPartProps): ReactElement {
  const { preferences, searching, shown, selection } = explorer;
  const label = searching ? "Search results" : "Files";
  if (explorer.narrow) {
    return (
      <PhoneList
        label={label}
        entries={shown}
        selection={selection}
        showPlace={searching}
        onSelect={explorer.select}
        onOpen={explorer.open}
        onMore={(entry) => {
          explorer.openSheet([entry]);
        }}
      />
    );
  }
  const { clipboard } = explorer;
  const shared = {
    label,
    entries: shown,
    selection,
    order: explorer.order,
    showPlace: searching,
    openedPath: explorer.paneEntry?.path ?? null,
    cutPaths: new Set(clipboard?.mode === "move" ? clipboard.paths : []),
    nameEdit: explorer.nameEdit,
    onOrder: explorer.sortBy,
    onSelect: explorer.select,
    onOpen: explorer.open,
    onCommand: explorer.command,
    onMenu: explorer.openItemMenu,
    onDropOnFolder: explorer.moveInto,
    onSubmitName: explorer.naming.submit,
    onCancelName: explorer.naming.cancel,
  };
  return preferences.layout === "icons" ? (
    <FileGrid {...shared} />
  ) : (
    <FileTable
      {...shared}
      columns={preferences.columns}
      bounds={explorer.bounds.columns}
      onResizeColumn={explorer.showColumn}
      onColumnResized={explorer.keepColumn}
    />
  );
}

function EntriesArea({ explorer }: ExplorerPartProps): ReactElement {
  const { source, ordered, shown, location } = explorer;
  if (source.isError) {
    return padded(
      <FilesProblem
        error={source.error}
        pinned={explorer.pinnedPaths.has(location.path)}
        onRetry={explorer.retry}
        onBackToRoot={explorer.backToRoot}
        onUnpin={explorer.unpinCurrentFolder}
      />,
    );
  }
  if (source.data === undefined) {
    return padded(<p className={styles["quietNote"]}>{LOADING}</p>);
  }
  if (ordered.length === 0 && explorer.nameEdit?.path !== null) {
    return padded(
      <EmptySurface
        message={
          explorer.searching
            ? `Nothing named like “${location.query}” ${SCOPE_WORDS[location.scope]}`
            : EMPTY_FOLDER
        }
        size="lg"
      />,
    );
  }
  return (
    <>
      <ListedEntries explorer={explorer} />
      {ordered.length > shown.length && (
        <div className={styles["more"]}>
          <Button onClick={explorer.showMore}>
            {`Show more (${String(ordered.length - shown.length)} left)`}
          </Button>
        </div>
      )}
    </>
  );
}

export function ExplorerEntries({ explorer }: ExplorerPartProps): ReactElement {
  return explorer.inTrash ? (
    <TrashArea explorer={explorer} />
  ) : (
    <EntriesArea explorer={explorer} />
  );
}
