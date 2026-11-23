import type { FilesEntry } from "@lifeos/contracts";
import { DownloadMinimalisticIcon } from "@solar-icons/react/linear/download-minimalistic";
import { FullScreenIcon } from "@solar-icons/react/linear/full-screen";
import type { ReactElement } from "react";
import { Button, Icon } from "../../ui";
import { detailText, kindLabels } from "./file-kinds";
import styles from "./files.module.css";
import { FilePreview } from "./FileViewer";

export interface PreviewPaneProps {
  entry: FilesEntry | null;
  onOpen: (entry: FilesEntry) => void;
  onDownload: (entry: FilesEntry) => void;
}

export const NOTHING_TO_PREVIEW = "Select a file to preview";

export function PreviewPane({
  entry,
  onOpen,
  onDownload,
}: PreviewPaneProps): ReactElement {
  return (
    <aside className={styles["previewPane"]} aria-label="Preview">
      {entry === null ? (
        <p className={styles["previewHint"]}>{NOTHING_TO_PREVIEW}</p>
      ) : (
        <>
          <header className={styles["previewHead"]}>
            <h2 className={styles["previewTitle"]} title={entry.name}>
              {entry.name}
            </h2>
            <p className={styles["entryDetail"]}>
              {`${kindLabels[entry.kind]} · ${detailText(entry)}`}
            </p>
            <span className={styles["previewActions"]}>
              <Button
                icon={<Icon glyph={FullScreenIcon} />}
                onClick={() => {
                  onOpen(entry);
                }}
              >
                Open
              </Button>
              <Button
                icon={<Icon glyph={DownloadMinimalisticIcon} />}
                onClick={() => {
                  onDownload(entry);
                }}
              >
                Download
              </Button>
            </span>
          </header>
          <div className={styles["previewBody"]}>
            <FilePreview
              key={entry.path}
              entry={entry}
              onDownload={onDownload}
            />
          </div>
        </>
      )}
    </aside>
  );
}
