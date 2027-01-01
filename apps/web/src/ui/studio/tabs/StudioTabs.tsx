import {
  useId,
  useRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { studioTabsSizesPx, type StudioTabsArea } from "../../../style";
import { useNarrowViewport } from "../../AppShell/use-narrow-viewport";
import { useWholeMainArea } from "../../AppShell/whole-main-area";
import { useElementWidth } from "../../GroupedList/use-element-width";
import { Icon, type IconGlyph } from "../../Icon/Icon";
import { isPlainClick } from "../../plain-click";
import { StudioScope } from "../StudioScope";
import { studioSpanAt, type StudioSpan } from "../studio-span";
import styles from "./StudioTabs.module.css";
import { useWordsGiveWay } from "./use-words-give-way";

export type StudioTabAccent = "coral" | "slate" | "social" | "neutral";

export interface StudioTab {
  readonly key: string;
  readonly label: string;
  readonly shortLabel?: string | undefined;
  readonly href: string;
  readonly glyph: IconGlyph;
  readonly value: string;
  readonly unit: string;
  readonly accent: StudioTabAccent;
  readonly chart: ReactNode;
}

export interface StudioTabsProps {
  title: string;
  subtitle: string;
  label: string;
  area?: StudioTabsArea | undefined;
  actions?: ReactNode;
  tabs: readonly StudioTab[];
  current: string;
  onOpen: (key: string) => void;
  children: (span: StudioSpan) => ReactNode;
}

function tabReachedBy(key: string, index: number, count: number): number {
  switch (key) {
    case "ArrowRight":
      return (index + 1) % count;
    case "ArrowLeft":
      return (index - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return index;
  }
}

function Tab({
  tab,
  open,
  id,
  panelId,
  onOpen,
  onKeyDown,
}: {
  tab: StudioTab;
  open: boolean;
  id: string;
  panelId: string;
  onOpen: (key: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLAnchorElement>) => void;
}): ReactElement {
  const [parts, quiet] = useWordsGiveWay(
    studioTabsSizesPx.tabChartLeast,
    `${tab.value} ${tab.unit}`,
  );
  return (
    <a
      ref={parts.tab}
      id={id}
      className={styles["tab"]}
      role="tab"
      href={tab.href}
      aria-selected={open}
      aria-controls={open ? panelId : undefined}
      data-accent={tab.accent}
      tabIndex={open ? 0 : -1}
      onClick={(event) => {
        if (isPlainClick(event)) {
          event.preventDefault();
          onOpen(tab.key);
        }
      }}
      onKeyDown={onKeyDown}
    >
      <span className={styles["words"]}>
        <span className={styles["name"]}>
          <span className={styles["glyph"]}>
            <Icon glyph={tab.glyph} />
          </span>
          {tab.shortLabel === undefined ? (
            tab.label
          ) : (
            <>
              <span className={styles["longName"]}>{tab.label}</span>
              <span className={styles["shortName"]} aria-hidden="true">
                {tab.shortLabel}
              </span>
            </>
          )}
        </span>{" "}
        <span ref={parts.reading} className={styles["reading"]}>
          <span ref={parts.value} className={styles["value"]}>
            {tab.value}
          </span>{" "}
          <span
            ref={parts.unit}
            className={styles["unit"]}
            data-quiet={quiet}
            data-part="tab-unit"
          >
            {tab.unit}
          </span>
        </span>
      </span>
      <span ref={parts.chart} className={styles["chart"]}>
        {tab.chart}
      </span>
    </a>
  );
}

function TabList({
  label,
  tabs,
  current,
  panelId,
  tabIdOf,
  onOpen,
}: Pick<StudioTabsProps, "label" | "tabs" | "current" | "onOpen"> & {
  panelId: string;
  tabIdOf: (key: string) => string;
}): ReactElement {
  const list = useRef<HTMLDivElement>(null);

  const onKeyDown = (
    event: KeyboardEvent<HTMLAnchorElement>,
    index: number,
  ): void => {
    const reached = tabReachedBy(event.key, index, tabs.length);
    const tab = tabs[index];
    if (reached !== index) {
      event.preventDefault();
      list.current
        ?.querySelectorAll<HTMLElement>('[role="tab"]')
        .item(reached)
        .focus();
    } else if (event.key === " " && tab !== undefined) {
      event.preventDefault();
      onOpen(tab.key);
    }
  };

  return (
    <div
      ref={list}
      className={styles["tabs"]}
      role="tablist"
      aria-label={label}
    >
      {tabs.map((tab, index) => (
        <Tab
          key={tab.key}
          tab={tab}
          open={tab.key === current}
          id={tabIdOf(tab.key)}
          panelId={panelId}
          onOpen={onOpen}
          onKeyDown={(event) => {
            onKeyDown(event, index);
          }}
        />
      ))}
    </div>
  );
}

export function StudioTabs({
  title,
  subtitle,
  label,
  area,
  actions,
  tabs,
  current,
  onOpen,
  children,
}: StudioTabsProps): ReactElement {
  useWholeMainArea();
  const onPhone = useNarrowViewport();
  const [frame, width] = useElementWidth();
  const span = studioSpanAt(width, onPhone);
  const id = useId();
  const panelId = `${id}panel`;
  const tabIdOf = (key: string): string => `${id}${key}`;
  const openIndex = tabs.findIndex((tab) => tab.key === current);
  return (
    <StudioScope className={styles["place"]} look="tabs" area={area}>
      <div
        ref={frame}
        className={styles["frame"]}
        data-style="studio"
        data-span={span}
        data-button-labels="kept"
        data-testid="studio-scroller"
      >
        <div className={styles["page"]}>
          <header className={styles["header"]}>
            <h1 className={styles["title"]}>{title}</h1>
            <p className={styles["subtitle"]}>{subtitle}</p>
            <div className={styles["actions"]}>{actions}</div>
          </header>
          <div className={styles["folder"]}>
            <TabList
              label={label}
              tabs={tabs}
              current={current}
              panelId={panelId}
              tabIdOf={tabIdOf}
              onOpen={onOpen}
            />
            <div
              key={current}
              id={panelId}
              className={styles["panel"]}
              role="tabpanel"
              aria-labelledby={tabIdOf(current)}
              data-first={openIndex === 0}
              data-last={openIndex === tabs.length - 1}
            >
              {children(span)}
            </div>
          </div>
        </div>
      </div>
    </StudioScope>
  );
}
