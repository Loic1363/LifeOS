import type { FilesEntry } from "@lifeos/contracts";
import { kindLabels } from "./file-kinds";

export const SORT_COLUMNS = ["name", "kind", "size", "modified"] as const;

export type SortColumn = (typeof SORT_COLUMNS)[number];

export type SortDirection = "ascending" | "descending";

export interface EntryOrder {
  readonly column: SortColumn;
  readonly direction: SortDirection;
}

export const DEFAULT_ORDER: EntryOrder = {
  column: "name",
  direction: "ascending",
};

const byName = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

const comparisons: Readonly<
  Record<SortColumn, (left: FilesEntry, right: FilesEntry) => number>
> = {
  name: (left, right) => byName.compare(left.name, right.name),
  kind: (left, right) =>
    byName.compare(kindLabels[left.kind], kindLabels[right.kind]),
  size: (left, right) => (left.size ?? 0) - (right.size ?? 0),
  modified: (left, right) =>
    Date.parse(left.modifiedAt) - Date.parse(right.modifiedAt),
};

function foldersFirst(left: FilesEntry, right: FilesEntry): number {
  return Number(right.kind === "folder") - Number(left.kind === "folder");
}

export function orderedEntries(
  entries: readonly FilesEntry[],
  order: EntryOrder,
): readonly FilesEntry[] {
  const compare = comparisons[order.column];
  const sign = order.direction === "ascending" ? 1 : -1;
  return [...entries].sort(
    (left, right) =>
      foldersFirst(left, right) ||
      sign * compare(left, right) ||
      byName.compare(left.name, right.name),
  );
}

export function orderAfterChoosing(
  order: EntryOrder,
  column: SortColumn,
): EntryOrder {
  if (order.column !== column) {
    return { column, direction: "ascending" };
  }
  return {
    column,
    direction: order.direction === "ascending" ? "descending" : "ascending",
  };
}
