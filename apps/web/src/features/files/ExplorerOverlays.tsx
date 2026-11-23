import type { ReactElement } from "react";
import { ContextMenu } from "../../ui";
import { DestinationPanel } from "./DestinationPanel";
import type { ExplorerPartProps } from "./ExplorerEntries";
import { folderLocation } from "./files-location";
import styles from "./files.module.css";
import { FileViewer } from "./FileViewer";
import { UploadPanel } from "./UploadPanel";

export function ExplorerOverlays({
  explorer,
}: ExplorerPartProps): ReactElement {
  const { menu, transfer, viewerEntry, uploads, hrefOf } = explorer;
  return (
    <>
      <input
        ref={explorer.uploadInput}
        className={styles["visuallyHidden"]}
        type="file"
        multiple
        tabIndex={-1}
        aria-label="Files to upload"
        onChange={explorer.picked}
      />
      {menu !== null && (
        <ContextMenu
          label={menu.label}
          position={menu.position}
          entries={menu.entries}
          onChoose={menu.choose}
          onClose={explorer.closeMenu}
        />
      )}
      {transfer.transfer !== null && (
        <DestinationPanel
          mode={transfer.transfer.mode}
          paths={transfer.transfer.paths}
          startAt={explorer.location.path}
          showHidden={explorer.preferences.showHidden}
          busy={transfer.moving}
          error={transfer.error}
          hrefOfFolder={(path) => hrefOf(folderLocation(path))}
          onConfirm={transfer.confirm}
          onClose={transfer.close}
        />
      )}
      {viewerEntry !== null && (
        <FileViewer
          entry={viewerEntry}
          onDownload={explorer.download}
          onPrevious={explorer.stepPrevious}
          onNext={explorer.stepNext}
          onClose={explorer.closeViewer}
        />
      )}
      <UploadPanel
        items={uploads.items}
        onCancel={uploads.cancel}
        onClose={uploads.clearEnded}
      />
    </>
  );
}

export function DropHint({ explorer }: ExplorerPartProps): ReactElement | null {
  return explorer.dropping ? (
    <p className={styles["dropHint"]} aria-live="polite">
      Drop to upload here
    </p>
  ) : null;
}
