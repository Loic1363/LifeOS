import { CloseIcon } from "@solar-icons/react/linear/close";
import { HamburgerMenuIcon } from "@solar-icons/react/linear/hamburger-menu";
import {
  useEffect,
  useState,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { Icon } from "../Icon/Icon";
import { IconButton } from "../IconButton/IconButton";
import styles from "./AppShell.module.css";
import { useNarrowViewport } from "./use-narrow-viewport";
import { useWidthClass } from "./use-width-class";
import { WholeMainAreaContext, useMainAreaClaims } from "./whole-main-area";
import { useWording } from "../wording/WordingProvider";

export interface AppShellProps {
  sidebar: ReactNode;
  topBarStart?: ReactNode;
  topBarEnd?: ReactNode;
  bleed?: boolean;
  continuousTopBar?: boolean;
  hidesSidebarScrollbar?: boolean;
  children?: ReactNode;
}

export function AppShell({
  sidebar,
  topBarStart,
  topBarEnd,
  bleed = false,
  continuousTopBar = false,
  hidesSidebarScrollbar = false,
  children,
}: AppShellProps): ReactElement {
  const words = useWording().messages.frame;
  const narrow = useNarrowViewport();
  const width = useWidthClass();
  const [drawerRequested, setDrawerRequested] = useState(false);
  const [claimed, claim] = useMainAreaClaims();
  const drawerOpen = narrow && drawerRequested;

  if (!narrow && drawerRequested) {
    setDrawerRequested(false);
  }

  useEffect(() => {
    if (!drawerOpen) {
      return undefined;
    }
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setDrawerRequested(false);
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [drawerOpen]);

  const closeDrawer = (): void => {
    setDrawerRequested(false);
  };

  const closeDrawerOnNavigation = (event: MouseEvent<HTMLElement>): void => {
    if (event.target instanceof Element && event.target.closest("a")) {
      closeDrawer();
    }
  };

  return (
    <div
      className={styles["shell"]}
      data-layout={narrow ? "narrow" : "wide"}
      data-width={width}
      data-bleed={bleed || claimed}
      data-band={continuousTopBar && !narrow ? true : undefined}
      data-sidebar-scrollbar={hidesSidebarScrollbar ? "hidden" : undefined}
    >
      {!narrow && <div className={styles["rail"]}>{sidebar}</div>}
      {drawerOpen && (
        <>
          <div
            className={styles["scrim"]}
            data-testid="drawer-scrim"
            onClick={closeDrawer}
          />
          <div
            className={styles["drawer"]}
            role="dialog"
            aria-modal="true"
            aria-label={words.navigation}
            onClick={closeDrawerOnNavigation}
          >
            {sidebar}
            <div className={styles["drawerClose"]}>
              <IconButton
                icon={<Icon glyph={CloseIcon} />}
                label={words.closeNavigation}
                onClick={closeDrawer}
              />
            </div>
          </div>
        </>
      )}
      <div className={styles["main"]}>
        <header className={styles["topBar"]}>
          {narrow && (
            <IconButton
              icon={<Icon glyph={HamburgerMenuIcon} />}
              label={words.openNavigation}
              onClick={() => {
                setDrawerRequested(true);
              }}
            />
          )}
          <div className={styles["topBarStart"]}>{topBarStart}</div>
          <div className={styles["topBarEnd"]}>{topBarEnd}</div>
        </header>
        <main className={styles["content"]}>
          <div className={styles["frame"]} data-testid="content-frame">
            <WholeMainAreaContext.Provider value={claim}>
              {children}
            </WholeMainAreaContext.Provider>
          </div>
        </main>
      </div>
    </div>
  );
}
