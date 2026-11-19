import { CloseIcon } from "@solar-icons/react/linear/close";
import type { ReactElement } from "react";
import { formatBytes, formatTransferProgress } from "../../style";
import { Icon, IconButton, ProgressTrack } from "../../ui";
import styles from "./files.module.css";
import {
  fractionOf,
  hasEnded,
  isUploading,
  type UploadItem,
  uploadsHeading,
} from "./upload-queue";

export interface UploadPanelProps {
  items: readonly UploadItem[];
  onCancel: (id: number) => void;
  onClose: () => void;
}

function stateText(item: UploadItem): string {
  switch (item.state) {
    case "waiting":
      return `Waiting · ${formatBytes(item.totalBytes)}`;
    case "sending":
      return formatTransferProgress(item.sentBytes, item.totalBytes);
    case "done":
      return `Uploaded · ${formatBytes(item.totalBytes)}`;
    case "cancelled":
      return "Cancelled";
    case "failed":
      return item.error ?? "Failed";
  }
}

export function UploadPanel({
  items,
  onCancel,
  onClose,
}: UploadPanelProps): ReactElement | null {
  if (items.length === 0) {
    return null;
  }
  return (
    <section className={styles["uploads"]} aria-label="Uploads">
      <header className={styles["uploadsHead"]}>
        <h2 className={styles["uploadsTitle"]} aria-live="polite">
          {uploadsHeading(items)}
        </h2>
        {!isUploading(items) && (
          <IconButton
            icon={<Icon glyph={CloseIcon} />}
            label="Close uploads"
            onClick={onClose}
          />
        )}
      </header>
      <ul className={styles["uploadList"]}>
        {items.map((item) => (
          <li
            key={item.id}
            className={styles["upload"]}
            data-state={item.state}
          >
            <span className={styles["uploadText"]}>
              <span className={styles["entryName"]}>{item.name}</span>
              <span className={styles["uploadState"]}>{stateText(item)}</span>
            </span>
            {!hasEnded(item) && (
              <IconButton
                icon={<Icon glyph={CloseIcon} />}
                label={`Cancel ${item.name}`}
                onClick={() => {
                  onCancel(item.id);
                }}
              />
            )}
            <span className={styles["uploadTrack"]}>
              <ProgressTrack
                fraction={fractionOf(item)}
                valueText={stateText(item)}
                label={`Upload of ${item.name}`}
                tone={item.state === "failed" ? "over" : "default"}
              />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
