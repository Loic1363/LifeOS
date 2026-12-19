import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { PanelLeftIcon } from "@solar-icons/react/linear/panel-left";
import { useState, type ReactElement, type ReactNode } from "react";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import { BottomSheet } from "../BottomSheet/BottomSheet";
import { useElementWidth } from "../GroupedList/use-element-width";
import { Icon } from "../Icon/Icon";
import { useModalFocus } from "../overlay/use-modal-focus";
import { useWording } from "../wording/WordingProvider";
import { PhoneBar, PhoneSiblings } from "./PhoneBar";
import {
  entriesOf,
  neighborsOf,
  siblingsOnPhone,
  type PhoneTab,
  type SourceEntry,
  type SourceSection,
} from "./source-entries";
import { SourceList } from "./SourceList";
import { StudioButton } from "./StudioButton";
import { StudioScope } from "./StudioScope";
import { listStaysOpenAt, studioSpanAt, type StudioSpan } from "./studio-span";
import styles from "./StudioWindow.module.css";

export interface StudioWindowProps {
  area: string;
  title: string;
  subtitle: string;
  current: string;
  sections: readonly SourceSection[];
  tabs: readonly PhoneTab[];
  foot?: ReactNode;
  actions?: ReactNode;
  onOpen: (key: string) => void;
  children: (span: StudioSpan) => ReactNode;
}

const DOTS = ["close", "fold", "grow"] as const;

function WindowDots(): ReactElement {
  return (
    <span className={styles["dots"]} data-part="window-dots" aria-hidden="true">
      {DOTS.map((dot) => (
        <span key={dot} className={styles["dot"]} data-dot={dot} />
      ))}
    </span>
  );
}

function Steps({
  entries,
  current,
  onOpen,
}: {
  entries: readonly SourceEntry[];
  current: string;
  onOpen: (key: string) => void;
}): ReactElement {
  const words = useWording().messages.studioWindow;
  const { previous, next } = neighborsOf(entries, current);
  return (
    <>
      <StudioButton
        glyph={AltArrowLeftIcon}
        label={
          previous === null ? words.noPrevious : words.previous(previous.label)
        }
        disabled={previous === null}
        onClick={() => {
          if (previous !== null) {
            onOpen(previous.key);
          }
        }}
      />
      <StudioButton
        glyph={AltArrowRightIcon}
        label={next === null ? words.noNext : words.next(next.label)}
        disabled={next === null}
        onClick={() => {
          if (next !== null) {
            onOpen(next.key);
          }
        }}
      />
    </>
  );
}

function FoldedList({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}): ReactElement {
  const { container, keepFocusInside } = useModalFocus(onClose);
  return (
    <>
      <div
        className={styles["scrim"]}
        data-testid="source-list-scrim"
        onClick={onClose}
      />
      <div
        ref={container}
        className={styles["drawer"]}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
      >
        {children}
      </div>
    </>
  );
}

function useFoldedSections(): [ReadonlySet<string>, (key: string) => void] {
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string): void => {
    setFolded((before) => {
      const after = new Set(before);
      if (!after.delete(key)) {
        after.add(key);
      }
      return after;
    });
  };
  return [folded, toggle];
}

export function StudioWindow({
  area,
  title,
  subtitle,
  current,
  sections,
  tabs,
  foot,
  actions,
  onOpen,
  children,
}: StudioWindowProps): ReactElement {
  const words = useWording().messages.studioWindow;
  const onPhone = useNarrowViewport();
  const [frame, width] = useElementWidth();
  const [folded, toggleFold] = useFoldedSections();
  const [listShown, setListShown] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const span = studioSpanAt(width, onPhone);
  const beside = listStaysOpenAt(span);
  const entries = entriesOf(sections);
  const siblings = siblingsOnPhone(tabs, entries, current);
  const currentLabel = entries.find((entry) => entry.key === current)?.label;
  const listLabel = words.pages(area);

  if (beside && drawerOpen) {
    setDrawerOpen(false);
  }

  const closeDrawer = (): void => {
    setDrawerOpen(false);
  };
  const openEntry = (key: string): void => {
    closeDrawer();
    onOpen(key);
  };
  const list = (
    <SourceList
      label={listLabel}
      sections={sections}
      current={current}
      folded={folded}
      foot={foot}
      onFold={toggleFold}
      onOpen={openEntry}
    />
  );
  const listVisible = beside ? listShown : drawerOpen;

  return (
    <StudioScope className={styles["ground"]}>
      <div
        ref={frame}
        className={styles["window"]}
        data-style="studio"
        data-span={span}
        data-list={beside && listShown ? "beside" : "away"}
      >
        <div className={styles["toolbar"]} role="group" aria-label={area}>
          <div className={styles["lead"]}>
            <WindowDots />
            <StudioButton
              glyph={PanelLeftIcon}
              label={listVisible ? words.hideList : words.showList}
              expanded={listVisible}
              onClick={() => {
                if (beside) {
                  setListShown(!listShown);
                } else {
                  setDrawerOpen(!drawerOpen);
                }
              }}
            />
          </div>
          {!onPhone && (
            <>
              <Steps entries={entries} current={current} onOpen={openEntry} />
              <p className={styles["path"]} data-part="path">
                {area}
                <Icon glyph={AltArrowRightIcon} size="sm" />
                <span className={styles["here"]}>{currentLabel}</span>
              </p>
            </>
          )}
          <div className={styles["actions"]}>{actions}</div>
        </div>
        <div className={styles["body"]}>
          {beside && listShown && (
            <div className={styles["source"]}>{list}</div>
          )}
          {!onPhone && drawerOpen && (
            <FoldedList label={listLabel} onClose={closeDrawer}>
              {list}
            </FoldedList>
          )}
          <div
            className={styles["scroller"]}
            data-testid="studio-scroller"
            key={current}
          >
            <div className={styles["page"]}>
              <header className={styles["header"]}>
                <h1 className={styles["title"]}>{title}</h1>
                <p className={styles["subtitle"]}>{subtitle}</p>
              </header>
              {onPhone && siblings.length > 0 && (
                <PhoneSiblings
                  entries={siblings}
                  current={current}
                  onOpen={openEntry}
                />
              )}
              {children(span)}
            </div>
          </div>
        </div>
        {onPhone && (
          <>
            <PhoneBar
              label={words.sections(area)}
              tabs={tabs}
              entries={entries}
              current={current}
              onOpen={openEntry}
            />
            <BottomSheet
              open={drawerOpen}
              label={listLabel}
              onClose={closeDrawer}
            >
              {list}
            </BottomSheet>
          </>
        )}
      </div>
    </StudioScope>
  );
}
