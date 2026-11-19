import type { FilesEntry } from "@lifeos/contracts";
import { CopyIcon } from "@solar-icons/react/linear/copy";
import { DownloadMinimalisticIcon } from "@solar-icons/react/linear/download-minimalistic";
import { MoveToFolderIcon } from "@solar-icons/react/linear/move-to-folder";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import type { ReactElement } from "react";
import { formatSelectedCount } from "../../style";
import { Button, Icon, type IconGlyph, LinkButton } from "../../ui";
import { isFolder } from "./file-kinds";
import styles from "./files.module.css";

export type ItemAction = "download" | "rename" | "move" | "copy" | "delete";

export interface ItemActionChoice {
  readonly action: ItemAction;
  readonly label: string;
  readonly glyph: IconGlyph;
}

const CHOICES: readonly ItemActionChoice[] = [
  { action: "download", label: "Download", glyph: DownloadMinimalisticIcon },
  { action: "rename", label: "Rename", glyph: PenIcon },
  { action: "move", label: "Move", glyph: MoveToFolderIcon },
  { action: "copy", label: "Copy", glyph: CopyIcon },
  { action: "delete", label: "Delete", glyph: TrashBinTrashIcon },
];

export function actionsFor(
  chosen: readonly FilesEntry[],
): readonly ItemActionChoice[] {
  const single = chosen.length === 1 ? chosen[0] : undefined;
  return CHOICES.filter(({ action }) => {
    if (action === "download") {
      return single !== undefined && !isFolder(single);
    }
    return action === "rename" ? single !== undefined : chosen.length > 0;
  });
}

export interface SelectionBarProps {
  chosen: readonly FilesEntry[];
  onAction: (action: ItemAction) => void;
  onClear: () => void;
}

export function SelectionBar({
  chosen,
  onAction,
  onClear,
}: SelectionBarProps): ReactElement {
  return (
    <div
      className={styles["selectionBar"]}
      role="toolbar"
      aria-label="Selection"
    >
      <span className={styles["selectionCount"]} aria-live="polite">
        {formatSelectedCount(chosen.length)}
      </span>
      {actionsFor(chosen).map(({ action, label, glyph }) => (
        <Button
          key={action}
          {...(action === "delete" ? { variant: "danger" as const } : {})}
          icon={<Icon glyph={glyph} />}
          onClick={() => {
            onAction(action);
          }}
        >
          {label}
        </Button>
      ))}
      <LinkButton onClick={onClear}>Clear</LinkButton>
    </div>
  );
}
