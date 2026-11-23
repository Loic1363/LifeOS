import type { FilesEntry } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { formatSelectedCount } from "../../style";
import { BottomSheet, Icon } from "../../ui";
import { detailText } from "./file-kinds";
import styles from "./files.module.css";
import { actionsFor, type ItemAction } from "./item-actions";

export interface ItemSheetProps {
  entries: readonly FilesEntry[] | null;
  pinnedPaths: ReadonlySet<string>;
  onAction: (entries: readonly FilesEntry[], action: ItemAction) => void;
  onClose: () => void;
}

export function ItemSheet({
  entries,
  pinnedPaths,
  onAction,
  onClose,
}: ItemSheetProps): ReactElement | null {
  const [first] = entries ?? [];
  if (entries === null || first === undefined) {
    return null;
  }
  const alone = entries.length === 1;
  return (
    <BottomSheet
      open
      label={
        alone
          ? `Actions for ${first.name}`
          : `Actions for ${formatSelectedCount(entries.length)}`
      }
      heading={
        alone ? (
          <>
            <span className={styles["entryName"]}>{first.name}</span>
            <span className={styles["entryDetail"]}>{detailText(first)}</span>
          </>
        ) : (
          <span className={styles["entryName"]}>
            {formatSelectedCount(entries.length)}
          </span>
        )
      }
      onClose={onClose}
    >
      {actionsFor(entries, pinnedPaths).map(({ action, label, glyph }) => (
        <button
          key={action}
          type="button"
          className={styles["sheetAction"]}
          data-tone={action === "delete" ? "danger" : "plain"}
          onClick={() => {
            onAction(entries, action);
          }}
        >
          <Icon glyph={glyph} />
          {label}
        </button>
      ))}
    </BottomSheet>
  );
}
