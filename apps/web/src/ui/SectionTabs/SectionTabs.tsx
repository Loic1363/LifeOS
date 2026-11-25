import type { MouseEvent, ReactElement } from "react";
import styles from "./SectionTabs.module.css";

export interface SectionTab {
  readonly key: string;
  readonly label: string;
  readonly href: string;
}

export interface SectionTabsProps {
  label: string;
  tabs: readonly SectionTab[];
  current: string;
  onFollow: (key: string) => void;
}

function isPlainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function SectionTabs({
  label,
  tabs,
  current,
  onFollow,
}: SectionTabsProps): ReactElement {
  return (
    <nav className={styles["tabs"]} aria-label={label}>
      {tabs.map((tab) => (
        <a
          key={tab.key}
          className={styles["tab"]}
          href={tab.href}
          aria-current={tab.key === current ? "page" : undefined}
          onClick={(event) => {
            if (isPlainClick(event)) {
              event.preventDefault();
              onFollow(tab.key);
            }
          }}
        >
          {tab.label}
        </a>
      ))}
    </nav>
  );
}
