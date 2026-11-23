import { AddFolderIcon } from "@solar-icons/react/linear/add-folder";
import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { EyeIcon } from "@solar-icons/react/linear/eye";
import { LockKeyholeIcon } from "@solar-icons/react/linear/lock-keyhole";
import { SortVerticalIcon } from "@solar-icons/react/linear/sort-vertical";
import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import { UploadMinimalisticIcon } from "@solar-icons/react/linear/upload-minimalistic";
import type { ReactElement } from "react";
import { BottomSheet, Icon, type IconGlyph } from "../../ui";
import type { AvailableActions } from "./available-actions";
import type { EntryOrder, SortColumn } from "./entry-order";
import { DIRECTION_LABELS, SORT_LABELS } from "./entry-menus";
import styles from "./files.module.css";

export type PhoneAction =
  "new-folder" | "upload" | "show-hidden" | "trash" | "empty-trash" | "lock";

export interface PhoneMoreSheetProps {
  open: boolean;
  actions: AvailableActions;
  order: EntryOrder;
  showHidden: boolean;
  inTrash: boolean;
  trashCount: number;
  onAction: (action: PhoneAction) => void;
  onOrder: (column: SortColumn) => void;
  onClose: () => void;
}

interface Row {
  readonly key: string;
  readonly label: string;
  readonly glyph: IconGlyph;
  readonly checked?: boolean;
  readonly tone?: "danger";
  readonly run: () => void;
}

const SORT_COLUMNS = Object.keys(SORT_LABELS) as SortColumn[];

export function PhoneMoreSheet({
  open,
  actions,
  order,
  showHidden,
  inTrash,
  trashCount,
  onAction,
  onOrder,
  onClose,
}: PhoneMoreSheetProps): ReactElement {
  const act = (action: PhoneAction) => (): void => {
    onAction(action);
  };
  const rows: readonly Row[] = [
    ...(actions.newFolder
      ? [
          {
            key: "new-folder",
            label: "New folder",
            glyph: AddFolderIcon,
            run: act("new-folder"),
          },
        ]
      : []),
    ...(actions.upload
      ? [
          {
            key: "upload",
            label: "Upload",
            glyph: UploadMinimalisticIcon,
            run: act("upload"),
          },
        ]
      : []),
    ...(inTrash
      ? []
      : SORT_COLUMNS.map((column) => ({
          key: `sort-${column}`,
          label:
            order.column === column
              ? `Sort by ${SORT_LABELS[column].toLowerCase()} · ${DIRECTION_LABELS[order.direction].toLowerCase()}`
              : `Sort by ${SORT_LABELS[column].toLowerCase()}`,
          glyph: order.column === column ? CheckCircleIcon : SortVerticalIcon,
          checked: order.column === column,
          run: () => {
            onOrder(column);
          },
        }))),
    ...(inTrash
      ? []
      : [
          {
            key: "show-hidden",
            label: showHidden ? "Hide hidden items" : "Show hidden items",
            glyph: EyeIcon,
            checked: showHidden,
            run: act("show-hidden"),
          },
          {
            key: "trash",
            label: "Trash",
            glyph: TrashBinTrashIcon,
            run: act("trash"),
          },
        ]),
    ...(inTrash && trashCount > 0
      ? [
          {
            key: "empty-trash",
            label: "Empty trash",
            glyph: TrashBinTrashIcon,
            tone: "danger" as const,
            run: act("empty-trash"),
          },
        ]
      : []),
    {
      key: "lock",
      label: "Lock now",
      glyph: LockKeyholeIcon,
      run: act("lock"),
    },
  ];
  return (
    <BottomSheet open={open} label="More actions" onClose={onClose}>
      {rows.map((row) => (
        <button
          key={row.key}
          type="button"
          className={styles["sheetAction"]}
          data-tone={row.tone ?? "plain"}
          aria-pressed={row.checked}
          onClick={row.run}
        >
          <Icon glyph={row.glyph} />
          {row.label}
        </button>
      ))}
    </BottomSheet>
  );
}
