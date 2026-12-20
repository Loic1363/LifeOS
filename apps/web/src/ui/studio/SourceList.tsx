import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { useId, type ReactElement, type ReactNode } from "react";
import { Icon } from "../Icon/Icon";
import type { SourceEntry, SourceSection } from "./source-entries";
import styles from "./SourceList.module.css";
import { StudioLink } from "./StudioLink";

export interface SourceListProps {
  label: string;
  sections: readonly SourceSection[];
  current: string;
  folded: ReadonlySet<string>;
  toggle?: ReactNode;
  onFold: (key: string) => void;
  onOpen: (key: string) => void;
}

type EntriesProps = Pick<SourceListProps, "current" | "onOpen"> & {
  entries: readonly SourceEntry[];
  tree: boolean;
  toggle?: ReactNode;
};

function Entries({
  entries,
  tree,
  toggle,
  current,
  onOpen,
}: EntriesProps): ReactElement {
  return (
    <ul className={styles["entries"]} data-tree={tree}>
      {entries.map((entry, index) => (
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
          {index === 0 && toggle}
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
}: Pick<SourceListProps, "current" | "onFold" | "onOpen"> & {
  section: SourceSection;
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

export function SourceList({
  label,
  sections,
  current,
  folded,
  toggle,
  onFold,
  onOpen,
}: SourceListProps): ReactElement {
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
                  toggle={toggle}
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
