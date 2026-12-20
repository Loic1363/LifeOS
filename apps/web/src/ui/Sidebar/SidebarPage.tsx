import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { useId, useRef, useState, type ReactElement } from "react";
import type { MarkerArea } from "../AreaMarker/AreaMarker";
import { ContextMenu, type MenuPoint } from "../ContextMenu/ContextMenu";
import { Icon } from "../Icon/Icon";
import { isPlainClick } from "../plain-click";
import { useWording } from "../wording/WordingProvider";
import type { PageEntry, PageNavigation, PageSection } from "./page-navigation";
import { SidebarItem } from "./Sidebar";
import sidebarStyles from "./Sidebar.module.css";
import styles from "./SidebarPage.module.css";

export interface SidebarDestination {
  readonly key: string;
  readonly label: string;
  readonly area: MarkerArea;
}

interface PageTitleProps {
  title: string;
  others: readonly SidebarDestination[];
  onJump: (key: string) => void;
}

function PageTitle({ title, others, onJump }: PageTitleProps): ReactElement {
  const words = useWording().messages.frame.sidebar;
  const trigger = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<MenuPoint | null>(null);

  const toggle = (): void => {
    const box = trigger.current?.getBoundingClientRect();
    setAnchor(
      anchor !== null || box === undefined
        ? null
        : { x: box.left, y: box.bottom },
    );
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={styles["title"]}
        aria-label={words.otherAreasFrom(title)}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onPointerDown={(event) => {
          if (anchor !== null) {
            event.stopPropagation();
          }
        }}
        onClick={toggle}
      >
        <span className={styles["titleText"]}>{title}</span>
        <Icon glyph={AltArrowDownIcon} size="sm" />
      </button>
      {anchor !== null && (
        <ContextMenu
          label={words.otherAreas}
          position={anchor}
          entries={others.map(({ key, label, area }) => ({
            kind: "action",
            id: key,
            label,
            marker: area,
          }))}
          onChoose={onJump}
          onClose={() => {
            setAnchor(null);
          }}
        />
      )}
    </>
  );
}

type EntriesProps = Pick<PageNavigation, "current" | "onOpen"> & {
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
    <ul
      className={`${sidebarStyles["items"] ?? ""} ${styles["entries"] ?? ""}`}
      data-tree={tree}
    >
      {entries.map(({ key, label, href, glyph, value }) => (
        <SidebarItem
          key={key}
          label={label}
          href={href}
          active={key === current}
          {...(glyph === undefined ? {} : { icon: <Icon glyph={glyph} /> })}
          {...(value === undefined ? {} : { count: value })}
          onClick={(event) => {
            if (isPlainClick(event)) {
              event.preventDefault();
              onOpen(key);
            }
          }}
        />
      ))}
    </ul>
  );
}

function FoldingSection({
  section,
  label,
  current,
  onOpen,
}: Pick<PageNavigation, "current" | "onOpen"> & {
  section: PageSection;
  label: string;
}): ReactElement {
  const contentId = useId();
  const [folded, setFolded] = useState(false);
  return (
    <div>
      <button
        type="button"
        className={styles["heading"]}
        aria-expanded={!folded}
        aria-controls={contentId}
        onClick={() => {
          setFolded(!folded);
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
    </div>
  );
}

export interface SidebarPageProps {
  navigation: PageNavigation;
  others: readonly SidebarDestination[];
  onBack: () => void;
  onJump: (key: string) => void;
}

export function SidebarPage({
  navigation,
  others,
  onBack,
  onJump,
}: SidebarPageProps): ReactElement {
  const words = useWording().messages.frame.sidebar;
  const { title, label, sections, current, onOpen } = navigation;
  return (
    <>
      <div className={styles["top"]}>
        <button
          type="button"
          className={styles["back"]}
          aria-label={words.backToMainMenu}
          onClick={onBack}
        >
          <Icon glyph={AltArrowLeftIcon} />
          <span>{words.mainMenu}</span>
        </button>
        <PageTitle title={title} others={others} onJump={onJump} />
      </div>
      <nav key={title} className={styles["sections"]} aria-label={label}>
        {sections.map((section) =>
          section.label === null ? (
            <Entries
              key={section.key}
              entries={section.entries}
              tree={false}
              current={current}
              onOpen={onOpen}
            />
          ) : (
            <FoldingSection
              key={section.key}
              section={section}
              label={section.label}
              current={current}
              onOpen={onOpen}
            />
          ),
        )}
      </nav>
    </>
  );
}
