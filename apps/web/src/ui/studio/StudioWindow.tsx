import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { PanelLeftIcon } from "@solar-icons/react/linear/panel-left";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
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
import { useHoverReveal, type HoverReveal } from "./use-hover-reveal";

export interface StudioWindowProps {
  area: string;
  title: string;
  subtitle: string;
  current: string;
  sections: readonly SourceSection[];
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

interface ListButtonProps {
  label: string;
  expanded: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
  onClick: () => void;
}

function ListButton({
  label,
  expanded,
  buttonRef,
  onClick,
}: ListButtonProps): ReactElement {
  return (
    <StudioButton
      glyph={PanelLeftIcon}
      label={label}
      expanded={expanded}
      ref={buttonRef}
      onClick={onClick}
    />
  );
}

function RevealedList({
  reveal,
  onEscape,
  children,
}: {
  reveal: HoverReveal;
  onEscape: () => void;
  children: ReactNode;
}): ReactElement {
  return (
    <div
      ref={reveal.panel}
      className={styles["revealed"]}
      data-part="revealed-list"
      data-revealed={reveal.revealed}
      onBlur={reveal.onPanelBlur}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          onEscape();
        }
      }}
    >
      {children}
    </div>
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
  const listBeside = beside && listShown;
  const reveal = useHoverReveal(!onPhone && !listBeside && !drawerOpen);
  const listButton = useRef<HTMLButtonElement>(null);
  const focusListButton = useRef(false);

  useLayoutEffect(() => {
    if (focusListButton.current) {
      focusListButton.current = false;
      listButton.current?.focus();
    }
  }, [listShown]);

  if (beside && drawerOpen) {
    setDrawerOpen(false);
  }

  const closeDrawer = (): void => {
    setDrawerOpen(false);
  };
  const showListBeside = (shown: boolean): void => {
    focusListButton.current = true;
    setListShown(shown);
  };
  const closeRevealed = (): void => {
    if (reveal.panel.current?.contains(document.activeElement) === true) {
      listButton.current?.focus();
    }
    reveal.close();
  };
  const openEntry = (key: string): void => {
    closeDrawer();
    closeRevealed();
    onOpen(key);
  };
  const listWith = (toggle?: ReactNode): ReactElement => (
    <SourceList
      label={listLabel}
      sections={sections}
      current={current}
      folded={folded}
      toggle={toggle}
      onFold={toggleFold}
      onOpen={openEntry}
    />
  );

  return (
    <StudioScope className={styles["place"]}>
      <div
        ref={frame}
        className={styles["window"]}
        data-style="studio"
        data-span={span}
        data-list={listBeside ? "beside" : "away"}
        {...reveal.windowEvents}
      >
        {listBeside && (
          <div className={styles["source"]}>
            {listWith(
              <ListButton
                label={words.hideList}
                expanded
                buttonRef={listButton}
                onClick={() => {
                  showListBeside(false);
                }}
              />,
            )}
          </div>
        )}
        <div className={styles["content"]}>
          <div className={styles["toolbar"]} role="group" aria-label={area}>
            {!listBeside && (
              <div className={styles["lead"]}>
                <ListButton
                  label={
                    onPhone && drawerOpen ? words.hideList : words.showList
                  }
                  expanded={drawerOpen}
                  buttonRef={listButton}
                  onClick={() => {
                    if (beside) {
                      showListBeside(true);
                    } else {
                      setDrawerOpen(!drawerOpen);
                    }
                  }}
                />
              </div>
            )}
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
        </div>
        {!onPhone && !listBeside && !drawerOpen && (
          <RevealedList reveal={reveal} onEscape={closeRevealed}>
            {listWith(
              <ListButton
                label={beside ? words.keepList : words.hideList}
                expanded
                onClick={() => {
                  if (beside) {
                    showListBeside(true);
                  } else {
                    closeRevealed();
                  }
                }}
              />,
            )}
          </RevealedList>
        )}
        {!onPhone && drawerOpen && (
          <FoldedList label={listLabel} onClose={closeDrawer}>
            {listWith(
              <ListButton
                label={words.hideList}
                expanded
                onClick={closeDrawer}
              />,
            )}
          </FoldedList>
        )}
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
              {listWith()}
            </BottomSheet>
          </>
        )}
      </div>
    </StudioScope>
  );
}
