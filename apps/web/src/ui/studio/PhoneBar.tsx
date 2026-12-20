import type { ReactElement } from "react";
import { Icon } from "../Icon/Icon";
import type { PageEntry } from "../Sidebar/page-navigation";
import { useWording } from "../wording/WordingProvider";
import styles from "./PhoneBar.module.css";
import type { PhoneTab } from "./window-entries";
import { StudioLink } from "./StudioLink";

export interface PhoneBarProps {
  label: string;
  tabs: readonly PhoneTab[];
  entries: readonly PageEntry[];
  current: string;
  onOpen: (key: string) => void;
}

export function PhoneBar({
  label,
  tabs,
  entries,
  current,
  onOpen,
}: PhoneBarProps): ReactElement {
  return (
    <nav className={styles["bar"]} aria-label={label}>
      {tabs.map((tab) => {
        const first = entries.find((entry) => entry.key === tab.entries[0]);
        return first === undefined ? null : (
          <StudioLink
            key={tab.key}
            entry={first}
            current={tab.entries.includes(current)}
            className={styles["tab"]}
            onOpen={onOpen}
          >
            <Icon glyph={tab.glyph} />
            <span>{tab.label}</span>
          </StudioLink>
        );
      })}
    </nav>
  );
}

export type PhoneSiblingsProps = Pick<
  PhoneBarProps,
  "entries" | "current" | "onOpen"
>;

export function PhoneSiblings({
  entries,
  current,
  onOpen,
}: PhoneSiblingsProps): ReactElement {
  const words = useWording().messages.studioWindow;
  return (
    <nav className={styles["siblings"]} aria-label={words.siblings}>
      {entries.map((entry) => (
        <StudioLink
          key={entry.key}
          entry={entry}
          current={entry.key === current}
          className={styles["sibling"]}
          onOpen={onOpen}
        >
          {entry.label}
        </StudioLink>
      ))}
    </nav>
  );
}
