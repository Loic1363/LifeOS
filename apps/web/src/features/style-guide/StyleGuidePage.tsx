import {
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactElement,
  type UIEvent,
} from "react";
import type { Theme } from "../../style";
import {
  PillMenu,
  Switch,
  ThemeScope,
  useTheme,
  useThemeRegistry,
} from "../../ui";
import { GUIDE_SECTIONS, type GuideSectionEntry } from "./guide-sections";
import { bringSectionToTop } from "./section-top";
import styles from "./style-guide.module.css";

export interface StyleGuideView {
  readonly themeId: string | null;
  readonly compareThemeId: string | null;
}

export interface StyleGuidePageProps {
  section: GuideSectionEntry;
  view: StyleGuideView;
  sectionHref: (slug: string) => string;
  onOpenSection: (slug: string) => void;
  onChangeView: (view: StyleGuideView) => void;
}

const PRIMARY_BUTTON = 0;

function isPlainClick(event: MouseEvent<HTMLElement>): boolean {
  return (
    event.button === PRIMARY_BUTTON &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

interface PaneProps {
  theme: Theme;
  section: GuideSectionEntry;
  compared: boolean;
  onScrollAcross?: (event: UIEvent<HTMLDivElement>) => void;
  paneRef?: (element: HTMLDivElement | null) => void;
}

function Pane({
  theme,
  section,
  compared,
  onScrollAcross,
  paneRef,
}: PaneProps): ReactElement {
  return (
    <div
      ref={paneRef}
      className={styles["pane"]}
      data-testid={`guide-pane-${theme.id}`}
      onScroll={onScrollAcross}
    >
      {compared && <p className={styles["paneLabel"]}>{theme.label}</p>}
      <ThemeScope theme={theme} className={styles["stage"]}>
        {section.render()}
      </ThemeScope>
    </div>
  );
}

export function StyleGuidePage({
  section,
  view,
  sectionHref,
  onOpenSection,
  onChangeView,
}: StyleGuidePageProps): ReactElement {
  const applicationTheme = useTheme();
  const registry = useThemeRegistry();
  const panes = useRef(new Map<string, HTMLDivElement>());
  const shownSection = useRef<HTMLDivElement>(null);
  const chosenFromTheList = useRef(false);

  useLayoutEffect(() => {
    if (chosenFromTheList.current) {
      chosenFromTheList.current = false;
      bringSectionToTop(shownSection.current);
    }
  }, [section.slug]);

  const openFromTheList = (slug: string): void => {
    if (slug === section.slug) {
      bringSectionToTop(shownSection.current);
    } else {
      chosenFromTheList.current = true;
    }
    onOpenSection(slug);
  };
  const shown =
    (view.themeId === null ? null : registry.find(view.themeId)) ??
    applicationTheme;
  const others = registry.themes.filter((theme) => theme.id !== shown.id);
  const compared =
    view.compareThemeId === null
      ? null
      : (others.find((theme) => theme.id === view.compareThemeId) ??
        others[0] ??
        null);
  const options = registry.themes.map((theme) => ({
    value: theme.id,
    label: theme.label,
  }));

  const keepPanesTogether = (event: UIEvent<HTMLDivElement>): void => {
    const { scrollLeft } = event.currentTarget;
    for (const pane of panes.current.values()) {
      if (pane !== event.currentTarget && pane.scrollLeft !== scrollLeft) {
        pane.scrollLeft = scrollLeft;
      }
    }
  };

  const keepPane =
    (themeId: string) =>
    (element: HTMLDivElement | null): void => {
      if (element === null) {
        panes.current.delete(themeId);
      } else {
        panes.current.set(themeId, element);
      }
    };

  return (
    <div className={styles["page"]}>
      <div className={styles["intro"]}>
        <h1 className={styles["title"]}>Style guide</h1>
        <p className={styles["lead"]}>
          Every token and component of the LifeOS design system, one section at
          a time, in any registered theme. The theme chosen here is a preview:
          it never changes the theme of the application.
        </p>
      </div>
      <div
        className={styles["viewBar"]}
        role="group"
        aria-label="Theme shown in the style guide"
      >
        <PillMenu
          label="Theme"
          value={shown.id}
          options={options}
          onChange={(themeId) => {
            onChangeView({
              themeId,
              compareThemeId:
                view.compareThemeId === themeId ? null : view.compareThemeId,
            });
          }}
        />
        {others.length > 0 && (
          <div className={styles["viewSwitch"]}>
            <Switch
              label="Compare"
              checked={compared !== null}
              onChange={(checked) => {
                onChangeView({
                  themeId: view.themeId,
                  compareThemeId: checked ? (others[0]?.id ?? null) : null,
                });
              }}
            />
          </div>
        )}
        {compared !== null && (
          <PillMenu
            label="Compared with"
            value={compared.id}
            options={others.map((theme) => ({
              value: theme.id,
              label: theme.label,
            }))}
            onChange={(compareThemeId) => {
              onChangeView({ themeId: view.themeId, compareThemeId });
            }}
          />
        )}
      </div>
      <div className={styles["layout"]}>
        <nav className={styles["menu"]} aria-label="Style guide sections">
          <ul className={styles["menuList"]}>
            {GUIDE_SECTIONS.map((entry) => (
              <li key={entry.slug}>
                <a
                  className={styles["menuLink"]}
                  href={sectionHref(entry.slug)}
                  aria-current={
                    entry.slug === section.slug ? "page" : undefined
                  }
                  onClick={(event) => {
                    if (isPlainClick(event)) {
                      event.preventDefault();
                      openFromTheList(entry.slug);
                    }
                  }}
                >
                  {entry.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div
          ref={shownSection}
          className={styles["panes"]}
          data-compared={compared !== null}
          data-testid="guide-panes"
        >
          <Pane
            key={shown.id}
            theme={shown}
            section={section}
            compared={compared !== null}
            onScrollAcross={keepPanesTogether}
            paneRef={keepPane(shown.id)}
          />
          {compared !== null && (
            <Pane
              key={compared.id}
              theme={compared}
              section={section}
              compared
              onScrollAcross={keepPanesTogether}
              paneRef={keepPane(compared.id)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
