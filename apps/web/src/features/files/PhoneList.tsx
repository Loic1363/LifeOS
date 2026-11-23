import type { FilesEntry } from "@lifeos/contracts";
import { MenuDotsIcon } from "@solar-icons/react/linear/menu-dots";
import type { ReactElement } from "react";
import { Checkbox, Icon, IconButton } from "../../ui";
import { detailText, kindGlyphs } from "./file-kinds";
import { placeOf } from "./files-location";
import styles from "./files.module.css";
import { type Selection, toggled } from "./selection";

export interface PhoneListProps {
  label: string;
  entries: readonly FilesEntry[];
  selection: Selection;
  showPlace: boolean;
  onSelect: (selection: Selection) => void;
  onOpen: (entry: FilesEntry) => void;
  onMore: (entry: FilesEntry) => void;
}

export function PhoneList({
  label,
  entries,
  selection,
  showPlace,
  onSelect,
  onOpen,
  onMore,
}: PhoneListProps): ReactElement {
  return (
    <ul className={styles["narrowList"]} aria-label={label}>
      {entries.map((entry) => (
        <li
          key={entry.path}
          className={styles["narrowRow"]}
          data-selected={selection.paths.has(entry.path)}
        >
          <span className={styles["narrowCheck"]}>
            <Checkbox
              label={`Select ${entry.name}`}
              checked={selection.paths.has(entry.path)}
              onChange={() => {
                onSelect(toggled(selection, entry.path));
              }}
            />
          </span>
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
