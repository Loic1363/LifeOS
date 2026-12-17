import {
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactElement,
} from "react";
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

export function centeredShift(
  bar: Pick<DOMRect, "left" | "width">,
  tab: Pick<DOMRect, "left" | "width">,
): number {
  return tab.left + tab.width / 2 - (bar.left + bar.width / 2);
}

export function SectionTabs({
  label,
  tabs,
  current,
  onFollow,
}: SectionTabsProps): ReactElement {
  const bar = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const scrolled = bar.current;
    const tab = scrolled?.querySelector('[aria-current="page"]');
    if (scrolled == null || tab == null) {
      return undefined;
    }
    const center = (): void => {
      scrolled.scrollLeft += centeredShift(
        scrolled.getBoundingClientRect(),
        tab.getBoundingClientRect(),
      );
    };
    center();
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(center);
    for (const each of scrolled.children) {
      observer.observe(each);
    }
    return () => {
      observer.disconnect();
    };
  }, [current]);

  return (
    <nav ref={bar} className={styles["tabs"]} aria-label={label}>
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
