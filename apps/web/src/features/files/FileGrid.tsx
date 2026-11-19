import type { FilesEntry } from "@lifeos/contracts";
import { useState, type KeyboardEvent, type ReactElement } from "react";
import { fileThumbnailUrl } from "../../data";
import { Icon } from "../../ui";
import {
  draggedPaths,
  outcomeOfKey,
  selectionAfterClick,
  writeDraggedPaths,
} from "./entries-interaction";
import { detailText, kindGlyphs } from "./file-kinds";
import {
  type EntriesViewProps,
  useFocusedEntry,
  useFolderDrop,
} from "./FileTable";
import { placeOf } from "./files-location";
import styles from "./files.module.css";

function Thumbnail({ entry }: { entry: FilesEntry }): ReactElement {
  const [failed, setFailed] = useState(false);
  if (!entry.thumbnail || failed) {
    return (
      <span className={styles["tileGlyph"]}>
        <Icon glyph={kindGlyphs[entry.kind]} />
      </span>
    );
  }
  return (
    <img
      className={styles["tileImage"]}
      src={fileThumbnailUrl(entry)}
      alt=""
      loading="lazy"
      draggable={false}
      onError={() => {
        setFailed(true);
      }}
    />
  );
}

export function FileGrid({
  label,
  entries,
  selection,
  showPlace = false,
  onSelect,
  onOpen,
  onCommand,
  onDropOnFolder,
}: EntriesViewProps): ReactElement {
  const paths = entries.map((entry) => entry.path);
  const refFor = useFocusedEntry(selection.focus);
  const drop = useFolderDrop(onDropOnFolder);
  const tabStop = selection.focus ?? paths[0] ?? null;

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>): void => {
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
    <ul
      className={styles["grid"]}
      role="listbox"
      aria-label={label}
      aria-multiselectable="true"
      data-entries="true"
      onKeyDown={onKeyDown}
    >
      {entries.map((entry) => (
        <li
          key={entry.path}
          ref={refFor(entry.path)}
          className={styles["tile"]}
          role="option"
          aria-selected={selection.paths.has(entry.path)}
          data-drop-target={drop.target === entry.path}
          tabIndex={tabStop === entry.path ? 0 : -1}
          title={entry.name}
          draggable
          onClick={(event) => {
            onSelect(selectionAfterClick(selection, paths, entry.path, event));
          }}
          onDoubleClick={() => {
            onOpen(entry);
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
          <span className={styles["tilePicture"]}>
            <Thumbnail entry={entry} />
          </span>
          <span className={styles["tileName"]}>{entry.name}</span>
          <span className={styles["entryDetail"]}>
            {showPlace ? placeOf(entry.path) : detailText(entry)}
          </span>
        </li>
      ))}
    </ul>
  );
}
