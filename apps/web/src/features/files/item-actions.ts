import type { FilesEntry } from "@lifeos/contracts";
import { CopyIcon } from "@solar-icons/react/linear/copy";
import { DownloadMinimalisticIcon } from "@solar-icons/react/linear/download-minimalistic";
import { MoveToFolderIcon } from "@solar-icons/react/linear/move-to-folder";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { PinIcon } from "@solar-icons/react/linear/pin";
import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import type { IconGlyph } from "../../ui";
import { PIN_LABEL, UNPIN_LABEL } from "./entry-menus";
import { isFolder } from "./file-kinds";

export type ItemAction =
  "download" | "rename" | "move" | "copy" | "pin" | "unpin" | "delete";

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
  { action: "pin", label: PIN_LABEL, glyph: PinIcon },
  { action: "unpin", label: UNPIN_LABEL, glyph: PinIcon },
  { action: "delete", label: "Delete", glyph: TrashBinTrashIcon },
];

export function actionsFor(
  chosen: readonly FilesEntry[],
  pinnedPaths: ReadonlySet<string> = new Set(),
): readonly ItemActionChoice[] {
  const single = chosen.length === 1 ? chosen[0] : undefined;
  const folder = single !== undefined && isFolder(single) ? single : undefined;
  const offered: Readonly<Record<ItemAction, boolean>> = {
    download: single !== undefined && folder === undefined,
    rename: single !== undefined,
    move: chosen.length > 0,
    copy: chosen.length > 0,
    pin: folder !== undefined && !pinnedPaths.has(folder.path),
    unpin: folder !== undefined && pinnedPaths.has(folder.path),
    delete: chosen.length > 0,
  };
  return CHOICES.filter(({ action }) => offered[action]);
}
