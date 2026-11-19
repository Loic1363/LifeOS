import { useState, type ReactElement } from "react";
import { useFileEntries } from "../../data";
import { Breadcrumb, Button, Icon, SidePanel } from "../../ui";
import { DEFAULT_ORDER, orderedEntries } from "./entry-order";
import { isFolder, kindGlyphs } from "./file-kinds";
import { isInside, trailOf } from "./files-location";
import { messageOfFilesError } from "./files-messages";
import styles from "./files.module.css";

export type TransferMode = "move" | "copy";

export interface DestinationPanelProps {
  mode: TransferMode;
  paths: readonly string[];
  startAt: string;
  showHidden: boolean;
  busy: boolean;
  error: string | null;
  hrefOfFolder: (path: string) => string;
  onConfirm: (destination: string) => void;
  onClose: () => void;
}

const TITLES: Readonly<Record<TransferMode, string>> = {
  move: "Move to",
  copy: "Copy to",
};

const CONFIRMS: Readonly<Record<TransferMode, string>> = {
  move: "Move here",
  copy: "Copy here",
};

export function DestinationPanel({
  mode,
  paths,
  startAt,
  showHidden,
  busy,
  error,
  hrefOfFolder,
  onConfirm,
  onClose,
}: DestinationPanelProps): ReactElement {
  const [destination, setDestination] = useState(startAt);
  const listing = useFileEntries({ path: destination, showHidden });
  const folders = orderedEntries(
    (listing.data?.entries ?? []).filter(isFolder),
    DEFAULT_ORDER,
  );
  const insideItself = paths.some((path) => isInside(destination, path));
  return (
    <SidePanel
      open
      label={TITLES[mode]}
      header={<h2 className={styles["panelTitle"]}>{TITLES[mode]}</h2>}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={busy || insideItself || listing.isError}
            onClick={() => {
              onConfirm(destination);
            }}
          >
            {CONFIRMS[mode]}
          </Button>
        </>
      }
      onClose={onClose}
    >
      <div className={styles["destination"]}>
        <Breadcrumb
          label="Destination"
          items={trailOf(destination).map((step) => ({
            label: step.label,
            href: hrefOfFolder(step.path),
          }))}
          onFollow={(_, index) => {
            setDestination(trailOf(destination)[index]?.path ?? "");
          }}
        />
        {insideItself && (
          <p className={styles["notice"]} role="alert">
            A folder can't go inside itself.
          </p>
        )}
        {error !== null && (
          <p className={styles["notice"]} role="alert">
            {error}
          </p>
        )}
        {listing.isError && (
          <p className={styles["notice"]} role="alert">
            {messageOfFilesError(listing.error)}
          </p>
        )}
        {listing.isSuccess && folders.length === 0 && (
          <p className={styles["quietNote"]}>No folder here</p>
        )}
        <ul className={styles["folderList"]} aria-label="Folders">
          {folders.map((folder) => (
            <li key={folder.path}>
              <button
                type="button"
                className={styles["folderRow"]}
                disabled={paths.includes(folder.path)}
                onClick={() => {
                  setDestination(folder.path);
                }}
              >
                <Icon glyph={kindGlyphs.folder} />
                <span className={styles["entryName"]}>{folder.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </SidePanel>
  );
}
