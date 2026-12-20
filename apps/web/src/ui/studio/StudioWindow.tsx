import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { PanelLeftIcon } from "@solar-icons/react/linear/panel-left";
import { useState, type ReactElement, type ReactNode } from "react";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import { BottomSheet } from "../BottomSheet/BottomSheet";
import { useElementWidth } from "../GroupedList/use-element-width";
import { Icon } from "../Icon/Icon";
import {
  usePublishedNavigation,
  type PageEntry,
  type PageSection,
} from "../Sidebar/page-navigation";
import { useWording } from "../wording/WordingProvider";
import { PhoneBar, PhoneSiblings } from "./PhoneBar";
import { PhonePageList } from "./PhonePageList";
import { StudioButton } from "./StudioButton";
import { StudioScope } from "./StudioScope";
import { studioSpanAt, type StudioSpan } from "./studio-span";
import styles from "./StudioWindow.module.css";
import {
  entriesOf,
  neighborsOf,
  siblingsOnPhone,
  type PhoneTab,
} from "./window-entries";

export interface StudioWindowProps {
  area: string;
  title: string;
  subtitle: string;
  sentence?: ((span: StudioSpan) => ReactNode) | undefined;
  current: string;
  sections: readonly PageSection[];
  tabs: readonly PhoneTab[];
  actions?: ReactNode;
  onOpen: (key: string) => void;
  children: (span: StudioSpan) => ReactNode;
}

function Steps({
  entries,
  current,
  onOpen,
}: {
  entries: readonly PageEntry[];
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
  sentence,
  current,
  sections,
  tabs,
  actions,
  onOpen,
  children,
}: StudioWindowProps): ReactElement {
  const words = useWording().messages.studioWindow;
  const onPhone = useNarrowViewport();
  const [frame, width] = useElementWidth();
  const [folded, toggleFold] = useFoldedSections();
  const [sheetOpen, setSheetOpen] = useState(false);
  const span = studioSpanAt(width, onPhone);
  const entries = entriesOf(sections);
  const siblings = siblingsOnPhone(tabs, entries, current);
  const currentLabel = entries.find((entry) => entry.key === current)?.label;
  const listLabel = words.pages(area);
  usePublishedNavigation(
    onPhone
      ? null
      : { title: area, label: listLabel, current, sections, onOpen },
  );

  if (!onPhone && sheetOpen) {
    setSheetOpen(false);
  }

  const openFromSheet = (key: string): void => {
    setSheetOpen(false);
    onOpen(key);
  };

  return (
    <StudioScope className={styles["place"]}>
      <div
        ref={frame}
        className={styles["window"]}
        data-style="studio"
        data-span={span}
      >
        <div className={styles["toolbar"]} role="group" aria-label={area}>
          {onPhone ? (
            <StudioButton
              glyph={PanelLeftIcon}
              label={sheetOpen ? words.hideList : words.showList}
              expanded={sheetOpen}
              onClick={() => {
                setSheetOpen(!sheetOpen);
              }}
            />
          ) : (
            <>
              <Steps entries={entries} current={current} onOpen={onOpen} />
              <p className={styles["path"]} data-part="path">
                {area}
                <Icon glyph={AltArrowRightIcon} size="sm" />
                <span className={styles["here"]}>{currentLabel}</span>
              </p>
            </>
          )}
          <div className={styles["actions"]}>{actions}</div>
        </div>
        <div
          className={styles["scroller"]}
          data-testid="studio-scroller"
          key={current}
        >
          <div className={styles["page"]}>
            <header className={styles["header"]}>
              <h1 className={styles["title"]}>{title}</h1>
              <p className={styles["subtitle"]}>{subtitle}</p>
              {sentence !== undefined && (
                <div className={styles["sentence"]}>{sentence(span)}</div>
              )}
            </header>
            {onPhone && siblings.length > 0 && (
              <PhoneSiblings
                entries={siblings}
                current={current}
                onOpen={onOpen}
              />
            )}
            {children(span)}
          </div>
        </div>
        {onPhone && (
          <>
            <PhoneBar
              label={words.sections(area)}
              tabs={tabs}
              entries={entries}
              current={current}
              onOpen={onOpen}
            />
            <BottomSheet
              open={sheetOpen}
              label={listLabel}
              onClose={() => {
                setSheetOpen(false);
              }}
            >
              <PhonePageList
                label={listLabel}
                sections={sections}
                current={current}
                folded={folded}
                onFold={toggleFold}
                onOpen={openFromSheet}
              />
            </BottomSheet>
          </>
        )}
      </div>
    </StudioScope>
  );
}
