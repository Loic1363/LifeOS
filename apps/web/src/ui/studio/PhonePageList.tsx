import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { useId, type ReactElement } from "react";
import { Icon } from "../Icon/Icon";
import type { PageEntry, PageSection } from "../Sidebar/page-navigation";
import styles from "./PhonePageList.module.css";
import { StudioLink } from "./StudioLink";

export interface PhonePageListProps {
  label: string;
  sections: readonly PageSection[];
  current: string;
  folded: ReadonlySet<string>;
  onFold: (key: string) => void;
  onOpen: (key: string) => void;
}

type EntriesProps = Pick<PhonePageListProps, "current" | "onOpen"> & {
  entries: readonly PageEntry[];
  tree: boolean;
};

function Entries({
  entries,
  tree,
  current,
  onOpen,
}: EntriesProps): ReactElement {
  return (
    <ul className={styles["entries"]} data-tree={tree}>
      {entries.map((entry) => (
        <li key={entry.key} className={styles["item"]}>
          <StudioLink
            entry={entry}
            current={entry.key === current}
            className={styles["entry"]}
            onOpen={onOpen}
          >
            {entry.glyph !== undefined && <Icon glyph={entry.glyph} />}
            <span className={styles["name"]}>{entry.label}</span>
            {entry.value !== undefined && (
              <>
                {" "}
                <span className={styles["value"]}>{entry.value}</span>
              </>
            )}
          </StudioLink>
        </li>
      ))}
    </ul>
  );
}

function FoldingSection({
  section,
  label,
  folded,
  current,
  onFold,
  onOpen,
}: Pick<PhonePageListProps, "current" | "onFold" | "onOpen"> & {
  section: PageSection;
  label: string;
  folded: boolean;
}): ReactElement {
  const contentId = useId();
  return (
    <li className={styles["section"]}>
      <button
        type="button"
        className={styles["heading"]}
        aria-expanded={!folded}
        aria-controls={contentId}
        onClick={() => {
          onFold(section.key);
        }}
      >
        {label}
        <Icon glyph={AltArrowDownIcon} size="sm" />
      </button>
      <div id={contentId} hidden={folded}>
        <Entries
          entries={section.entries}
          tree
          current={current}
          onOpen={onOpen}
        />
      </div>
    </li>
  );
}

export function PhonePageList({
  label,
  sections,
  current,
  folded,
  onFold,
  onOpen,
}: PhonePageListProps): ReactElement {
  return (
    <div className={styles["list"]}>
      <nav aria-label={label}>
        <ul className={styles["sections"]}>
          {sections.map((section) =>
            section.label === null ? (
              <li key={section.key}>
                <Entries
                  entries={section.entries}
                  tree={false}
                  current={current}
                  onOpen={onOpen}
                />
              </li>
            ) : (
              <FoldingSection
                key={section.key}
                section={section}
                label={section.label}
                folded={folded.has(section.key)}
                current={current}
                onFold={onFold}
                onOpen={onOpen}
              />
            ),
          )}
        </ul>
      </nav>
    </div>
  );
}
