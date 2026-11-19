import type { FilesEntry } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { BottomSheet, Icon } from "../../ui";
import { detailText } from "./file-kinds";
import styles from "./files.module.css";
import { actionsFor, type ItemAction } from "./SelectionBar";

export interface ItemSheetProps {
  entry: FilesEntry | null;
  onAction: (entry: FilesEntry, action: ItemAction) => void;
  onClose: () => void;
}

export function ItemSheet({
  entry,
  onAction,
  onClose,
}: ItemSheetProps): ReactElement | null {
  if (entry === null) {
    return null;
  }
  return (
    <BottomSheet
      open
      label={`Actions for ${entry.name}`}
      heading={
        <>
          <span className={styles["entryName"]}>{entry.name}</span>
          <span className={styles["entryDetail"]}>{detailText(entry)}</span>
        </>
      }
      onClose={onClose}
    >
      {actionsFor([entry]).map(({ action, label, glyph }) => (
        <button
          key={action}
          type="button"
          className={styles["sheetAction"]}
          data-tone={action === "delete" ? "danger" : "plain"}
          onClick={() => {
            onAction(entry, action);
          }}
        >
          <Icon glyph={glyph} />
          {label}
        </button>
      ))}
    </BottomSheet>
  );
}
