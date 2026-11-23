import type { FilesEntry } from "@lifeos/contracts";
import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowUpIcon } from "@solar-icons/react/linear/alt-arrow-up";
import type { ReactElement } from "react";
import { Checkbox, Icon, PaneSplitter } from "../../ui";
import { type EntriesViewProps, useEntriesView } from "./entries-view";
import type { EntryOrder, SortColumn } from "./entry-order";
import { SORT_LABELS } from "./entry-menus";
import { kindGlyphs, modifiedText, sizeText } from "./file-kinds";
import { placeOf } from "./files-location";
import styles from "./files.module.css";
import { InlineNameField } from "./InlineNameField";
import { allSelected, isAllSelected, withoutPaths } from "./selection";
import { typeLabel } from "./type-labels";
import type { ColumnId, ColumnWidths, ViewBounds } from "./view-preferences";

export interface FileTableProps extends EntriesViewProps {
  columns: ColumnWidths;
  bounds: ViewBounds["columns"];
  onResizeColumn: (column: ColumnId, width: number) => void;
  onColumnResized: (column: ColumnId, width: number) => void;
}

interface Column {
  readonly id: ColumnId;
  readonly label: string;
  readonly sortedBy: SortColumn | null;
}

export const PLACE_COLUMN_LABEL = "Folder";
export const NEW_FOLDER_FIELD = "Folder name";
export const RENAME_FIELD = "New name";

const COLUMNS: readonly Column[] = [
  { id: "name", label: SORT_LABELS.name, sortedBy: "name" },
  { id: "modified", label: SORT_LABELS.modified, sortedBy: "modified" },
  { id: "kind", label: SORT_LABELS.kind, sortedBy: "kind" },
  { id: "size", label: SORT_LABELS.size, sortedBy: "size" },
  { id: "place", label: PLACE_COLUMN_LABEL, sortedBy: null },
];

function ariaSortOf(
  order: EntryOrder,
  column: SortColumn | null,
): "ascending" | "descending" | "none" | undefined {
  if (column === null) {
    return undefined;
  }
  return order.column === column ? order.direction : "none";
}

function cellText(entry: FilesEntry, column: ColumnId): string {
  switch (column) {
    case "modified":
      return modifiedText(entry);
    case "kind":
      return typeLabel(entry);
    case "size":
      return sizeText(entry);
    case "place":
      return placeOf(entry.path);
    default:
      return entry.name;
  }
}

export function FileTable(props: FileTableProps): ReactElement {
  const {
    label,
    entries,
    selection,
    order,
    showPlace,
    nameEdit,
    columns,
    bounds,
    onOrder,
    onSelect,
    onResizeColumn,
    onColumnResized,
    onSubmitName,
    onCancelName,
  } = props;
  const view = useEntriesView(props);
  const shownColumns = COLUMNS.filter(
    (column) => column.id !== "place" || showPlace,
  );
  const everySelected = isAllSelected(selection, view.paths);
  const nameField = (
    fieldLabel: string,
    initialName: string,
  ): ReactElement | null =>
    nameEdit === null ? null : (
      <InlineNameField
        label={fieldLabel}
        initialName={initialName}
        error={nameEdit.error}
        busy={nameEdit.busy}
        onSubmit={onSubmitName}
        onCancel={onCancelName}
      />
    );

  return (
    <table
      className={styles["table"]}
      role="grid"
      aria-label={label}
      aria-multiselectable="true"
      data-entries="true"
      data-selecting={view.selecting}
      onKeyDown={view.onKeyDown}
    >
      <colgroup>
        <col className={styles["checkColumn"]} />
        {shownColumns.map((column) => (
          <col key={column.id} style={{ width: columns[column.id] }} />
        ))}
        <col />
      </colgroup>
      <thead>
        <tr>
          <th scope="col" className={styles["checkCell"]}>
            <Checkbox
              label="Select all"
              checked={everySelected}
              indeterminate={view.selecting}
              onChange={() => {
                onSelect(
                  everySelected
                    ? withoutPaths(selection)
                    : { ...allSelected(view.paths), focus: selection.focus },
                );
              }}
            />
          </th>
          {shownColumns.map((column) => (
            <th
              key={column.id}
              scope="col"
              className={styles["headCell"]}
              data-column={column.id}
              aria-label={column.label}
              aria-sort={ariaSortOf(order, column.sortedBy)}
            >
              {column.sortedBy === null ? (
                <span className={styles["headLabel"]}>{column.label}</span>
              ) : (
                <button
                  type="button"
                  className={styles["sortButton"]}
                  onClick={() => {
                    if (column.sortedBy !== null) {
                      onOrder(column.sortedBy);
                    }
                  }}
                >
                  <span className={styles["headLabel"]}>{column.label}</span>
                  {order.column === column.sortedBy && (
                    <Icon
                      glyph={
                        order.direction === "ascending"
                          ? AltArrowUpIcon
                          : AltArrowDownIcon
                      }
                      size="sm"
                    />
                  )}
                </button>
              )}
              <span className={styles["columnGrip"]}>
                <PaneSplitter
                  label={`Resize the ${column.label} column`}
                  value={columns[column.id]}
                  min={bounds[column.id].min}
                  max={bounds[column.id].max}
                  side="start"
                  onChange={(width) => {
                    onResizeColumn(column.id, width);
                  }}
                  onCommit={(width) => {
                    onColumnResized(column.id, width);
                  }}
                />
              </span>
            </th>
          ))}
          <th className={styles["fillerCell"]} aria-hidden="true" />
        </tr>
      </thead>
      <tbody>
        {nameEdit?.path === null && (
          <tr className={styles["row"]} data-new="true">
            <td className={styles["checkCell"]} />
            <td className={styles["nameCell"]}>
              <span className={styles["nameLine"]}>
                <span className={styles["kindIcon"]}>
                  <Icon glyph={kindGlyphs.folder} />
                </span>
                {nameField(NEW_FOLDER_FIELD, "")}
              </span>
            </td>
            <td colSpan={shownColumns.length} />
          </tr>
        )}
        {entries.map((entry) => (
          <tr
            key={entry.path}
            className={styles["row"]}
            {...view.itemProps(entry)}
          >
            <td
              className={styles["checkCell"]}
              onClick={(event) => {
                event.stopPropagation();
              }}
            >
              <span className={styles["rowCheck"]}>
                <Checkbox
                  label={`Select ${entry.name}`}
                  checked={selection.paths.has(entry.path)}
                  tabIndex={-1}
                  onChange={(_, modifiers) => {
                    view.check(entry, modifiers.shiftKey);
                  }}
                />
              </span>
            </td>
            <td className={styles["nameCell"]}>
              <span className={styles["nameLine"]}>
                <span className={styles["kindIcon"]}>
                  <Icon glyph={kindGlyphs[entry.kind]} />
                </span>
                {nameEdit?.path === entry.path ? (
                  nameField(RENAME_FIELD, entry.name)
                ) : (
                  <span className={styles["entryName"]} title={entry.name}>
                    {entry.name}
                  </span>
                )}
              </span>
            </td>
            {shownColumns.slice(1).map((column) => (
              <td
                key={column.id}
                className={styles["quietCell"]}
                data-column={column.id}
              >
                {cellText(entry, column.id)}
              </td>
            ))}
            <td className={styles["fillerCell"]} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}
