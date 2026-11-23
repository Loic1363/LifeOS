import type { FilesEntry } from "@lifeos/contracts";
import { formatBytes, formatSelectedCount } from "../../style";
import { isFolder } from "./file-kinds";

export function selectionText(chosen: readonly FilesEntry[]): string | null {
  if (chosen.length === 0) {
    return null;
  }
  const count = formatSelectedCount(chosen.length);
  if (chosen.some((entry) => isFolder(entry) || entry.size === null)) {
    return count;
  }
  const bytes = chosen.reduce((total, entry) => total + (entry.size ?? 0), 0);
  return `${count} · ${formatBytes(bytes)}`;
}
