import type { FilesEntry } from "@lifeos/contracts";
import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowUpIcon } from "@solar-icons/react/linear/alt-arrow-up";
import { MenuDotsIcon } from "@solar-icons/react/linear/menu-dots";
import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import { Icon, IconButton } from "../../ui";
import {
  carries,
  draggedPaths,
  DRAGGED_ITEMS_TYPE,
  type EntryCommand,
  outcomeOfKey,
  readDraggedPaths,
  selectionAfterClick,
  writeDraggedPaths,
} from "./entries-interaction";
import type { EntryOrder, SortColumn } from "./entry-order";
import {
  detailText,
  isFolder,
  kindGlyphs,
  kindLabels,
  modifiedText,
  sizeText,
} from "./file-kinds";
import { placeOf } from "./files-location";
import styles from "./files.module.css";
import {
  allSelected,
  NO_SELECTION,
  type Selection,
  toggled,
} from "./selection";

export interface EntriesViewProps {
  label: string;
  entries: readonly FilesEntry[];
  selection: Selection;
  order: EntryOrder;
  showPlace?: boolean;
  onOrder: (column: SortColumn) => void;
  onSelect: (selection: Selection) => void;
  onOpen: (entry: FilesEntry) => void;
  onCommand: (command: EntryCommand) => void;
  onDropOnFolder: (folder: FilesEntry, paths: readonly string[]) => void;
}

export interface FileTableProps extends EntriesViewProps {
  narrow: boolean;
  onMore: (entry: FilesEntry) => void;
}

const COLUMNS: readonly { column: SortColumn; label: string }[] = [
  { column: "name", label: "Name" },
  { column: "kind", label: "Kind" },
  { column: "size", label: "Size" },
  { column: "modified", label: "Modified" },
];

function ariaSortOf(
  order: EntryOrder,
  column: SortColumn,
): "ascending" | "descending" | "none" {
  return order.column === column ? order.direction : "none";
}

export function useFocusedEntry(
  focus: string | null,
): (path: string) => (element: HTMLElement | null) => void {
  const elements = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    const element = focus === null ? undefined : elements.current.get(focus);
    const holder = element?.closest<HTMLElement>("[data-entries]") ?? null;
    if (
      element !== undefined &&
      holder?.contains(document.activeElement) === true &&
      document.activeElement !== element &&
      !(document.activeElement instanceof HTMLInputElement)
    ) {
      element.focus();
    }
  }, [focus]);

  return (path) => (element) => {
    if (element === null) {
      elements.current.delete(path);
    } else {
      elements.current.set(path, element);
    }
  };
}

export function useFolderDrop(
  onDropOnFolder: EntriesViewProps["onDropOnFolder"],
): {
  target: string | null;
  handlersFor: (entry: FilesEntry) => {
    onDragOver?: (event: DragEvent<HTMLElement>) => void;
    onDragLeave?: () => void;
    onDrop?: (event: DragEvent<HTMLElement>) => void;
  };
} {
  const [target, setTarget] = useState<string | null>(null);
  return {
    target,
    handlersFor: (entry) =>
      isFolder(entry)
        ? {
            onDragOver: (event) => {
              if (carries(event.dataTransfer, DRAGGED_ITEMS_TYPE)) {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setTarget(entry.path);
              }
            },
            onDragLeave: () => {
              setTarget(null);
            },
            onDrop: (event) => {
              const paths = readDraggedPaths(event.dataTransfer).filter(
                (path) => path !== entry.path,
              );
              setTarget(null);
              if (paths.length > 0) {
                event.preventDefault();
                event.stopPropagation();
                onDropOnFolder(entry, paths);
              }
            },
          }
        : {},
  };
}

function NarrowList({
  label,
  entries,
  showPlace = false,
  onOpen,
  onMore,
}: FileTableProps): ReactElement {
  return (
    <ul className={styles["narrowList"]} aria-label={label}>
      {entries.map((entry) => (
        <li key={entry.path} className={styles["narrowRow"]}>
          <button
            type="button"
            className={styles["narrowOpen"]}
            onClick={() => {
              onOpen(entry);
            }}
          >
            <span className={styles["kindIcon"]}>
              <Icon glyph={kindGlyphs[entry.kind]} />
            </span>
            <span className={styles["narrowText"]}>
              <span className={styles["entryName"]}>{entry.name}</span>
              <span className={styles["entryDetail"]}>
                {showPlace
                  ? `${placeOf(entry.path)} · ${detailText(entry)}`
                  : detailText(entry)}
              </span>
            </span>
          </button>
          <IconButton
            icon={<Icon glyph={MenuDotsIcon} />}
            label={`Actions for ${entry.name}`}
            onClick={() => {
              onMore(entry);
            }}
          />
        </li>
      ))}
    </ul>
  );
}

function WideTable({
  label,
  entries,
  selection,
  order,
  showPlace = false,
  onOrder,
  onSelect,
  onOpen,
  onCommand,
  onDropOnFolder,
}: FileTableProps): ReactElement {
  const paths = entries.map((entry) => entry.path);
  const refFor = useFocusedEntry(selection.focus);
  const drop = useFolderDrop(onDropOnFolder);
  const everySelected =
    entries.length > 0 && selection.paths.size === entries.length;
  const tabStop = selection.focus ?? paths[0] ?? null;

  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>): void => {
    if (event.target instanceof HTMLInputElement && event.key === " ") {
      return;
    }
    const outcome = outcomeOfKey(event, selection, paths);
    if (outcome === null) {
      return;
    }
    event.preventDefault();
    if (outcome.kind === "selection") {
      onSelect(outcome.selection);
    } else {
      onCommand(outcome.command);
    }
  };

  return (
    <table
      className={styles["table"]}
      role="grid"
      aria-label={label}
      aria-multiselectable="true"
      data-entries="true"
      onKeyDown={onKeyDown}
    >
      <thead>
        <tr>
          <th scope="col" className={styles["checkCell"]}>
            <input
              type="checkbox"
              className={styles["check"]}
              aria-label="Select all"
              checked={everySelected}
              onChange={() => {
                onSelect(everySelected ? NO_SELECTION : allSelected(paths));
              }}
            />
          </th>
          {COLUMNS.map(({ column, label: heading }) => (
            <th
              key={column}
              scope="col"
              className={styles["headCell"]}
              data-column={column}
              aria-sort={ariaSortOf(order, column)}
            >
              <button
                type="button"
                className={styles["sortButton"]}
                onClick={() => {
                  onOrder(column);
                }}
              >
                {heading}
                {order.column === column && (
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
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => {
          const isSelected = selection.paths.has(entry.path);
          return (
            <tr
              key={entry.path}
              ref={refFor(entry.path)}
              className={styles["row"]}
              aria-selected={isSelected}
              data-drop-target={drop.target === entry.path}
              tabIndex={tabStop === entry.path ? 0 : -1}
              draggable
              onClick={(event) => {
                if (event.target instanceof HTMLInputElement) {
                  return;
                }
                onSelect(
                  selectionAfterClick(selection, paths, entry.path, event),
                );
              }}
              onDoubleClick={(event) => {
                if (!(event.target instanceof HTMLInputElement)) {
                  onOpen(entry);
                }
              }}
              onDragStart={(event) => {
                writeDraggedPaths(
                  event.dataTransfer,
                  draggedPaths(selection, paths, entry.path),
                );
                event.dataTransfer.effectAllowed = "move";
              }}
              {...drop.handlersFor(entry)}
            >
              <td className={styles["checkCell"]}>
                <input
                  type="checkbox"
                  className={styles["check"]}
                  aria-label={`Select ${entry.name}`}
                  checked={isSelected}
                  tabIndex={-1}
                  onChange={() => {
                    onSelect(toggled(selection, entry.path));
                  }}
                />
              </td>
              <td className={styles["nameCell"]}>
                <span className={styles["nameLine"]}>
                  <span className={styles["kindIcon"]}>
                    <Icon glyph={kindGlyphs[entry.kind]} />
                  </span>
                  <span className={styles["nameText"]}>
                    <span className={styles["entryName"]}>{entry.name}</span>
                    {showPlace && (
                      <span className={styles["entryDetail"]}>
                        {placeOf(entry.path)}
                      </span>
                    )}
                  </span>
                </span>
              </td>
              <td className={styles["quietCell"]}>{kindLabels[entry.kind]}</td>
              <td className={styles["quietCell"]} data-align="end">
                {sizeText(entry)}
              </td>
              <td className={styles["quietCell"]}>{modifiedText(entry)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function FileTable(props: FileTableProps): ReactElement {
  return props.narrow ? <NarrowList {...props} /> : <WideTable {...props} />;
}
