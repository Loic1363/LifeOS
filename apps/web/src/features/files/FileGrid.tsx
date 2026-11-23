import type { FilesEntry } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { fileThumbnailUrl } from "../../data";
import { Checkbox, Icon } from "../../ui";
import { type EntriesViewProps, useEntriesView } from "./entries-view";
import { detailText, kindGlyphs } from "./file-kinds";
import { placeOf } from "./files-location";
import styles from "./files.module.css";
import { NEW_FOLDER_FIELD, RENAME_FIELD } from "./FileTable";
import { InlineNameField } from "./InlineNameField";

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

export function FileGrid(props: EntriesViewProps): ReactElement {
  const {
    label,
    entries,
    selection,
    showPlace,
    nameEdit,
    onSubmitName,
    onCancelName,
  } = props;
  const view = useEntriesView(props);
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
    <ul
      className={styles["grid"]}
      role="listbox"
      aria-label={label}
      aria-multiselectable="true"
      data-entries="true"
      data-selecting={view.selecting}
      onKeyDown={view.onKeyDown}
    >
      {nameEdit?.path === null && (
        <li className={styles["tile"]} data-new="true">
          <span className={styles["tilePicture"]}>
            <span className={styles["tileGlyph"]}>
              <Icon glyph={kindGlyphs.folder} />
            </span>
          </span>
          {nameField(NEW_FOLDER_FIELD, "")}
        </li>
      )}
      {entries.map((entry) => (
        <li
          key={entry.path}
          className={styles["tile"]}
          role="option"
          aria-label={entry.name}
          title={entry.name}
          {...view.itemProps(entry)}
        >
          <span
            className={styles["tileCheck"]}
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <Checkbox
              label={`Select ${entry.name}`}
              checked={selection.paths.has(entry.path)}
              tabIndex={-1}
              onChange={(_, modifiers) => {
                view.check(entry, modifiers.shiftKey);
              }}
            />
          </span>
          <span className={styles["tilePicture"]}>
            <Thumbnail entry={entry} />
          </span>
          {nameEdit?.path === entry.path ? (
            nameField(RENAME_FIELD, entry.name)
          ) : (
            <span className={styles["tileName"]}>{entry.name}</span>
          )}
          <span className={styles["entryDetail"]}>
            {showPlace ? placeOf(entry.path) : detailText(entry)}
          </span>
        </li>
      ))}
    </ul>
  );
}
