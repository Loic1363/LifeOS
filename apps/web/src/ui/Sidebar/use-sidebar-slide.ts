import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type AnimationEvent,
  type RefObject,
} from "react";

export type SlideDirection = "forward" | "back";

export interface SidebarSlide {
  readonly direction: SlideDirection | undefined;
  readonly menu: RefObject<HTMLDivElement | null>;
  readonly page: RefObject<HTMLDivElement | null>;
  readonly onPageGone: (heldFocus: boolean) => void;
  readonly onAnimationEnd: (event: AnimationEvent<HTMLElement>) => void;
}

interface Shown {
  readonly drilled: boolean;
  readonly pageSeen: boolean;
  readonly direction: SlideDirection | undefined;
}

function focusFirstOf(
  panel: HTMLElement | null,
  selectors: readonly string[],
): void {
  for (const selector of selectors) {
    const target = panel?.querySelector<HTMLElement>(selector);
    if (target) {
      target.focus({ preventScroll: true });
      return;
    }
  }
}

export function useSidebarSlide(
  drilled: boolean,
  opensInPlace: boolean,
): SidebarSlide {
  const menu = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const pageTookFocusAway = useRef(false);
  const [shown, setShown] = useState<Shown>({
    drilled,
    pageSeen: drilled,
    direction: undefined,
  });

  if (shown.drilled !== drilled) {
    const entrance = opensInPlace && !shown.pageSeen ? undefined : "forward";
    setShown({
      drilled,
      pageSeen: true,
      direction: drilled ? entrance : "back",
    });
  }

  useLayoutEffect(() => {
    const left = drilled ? menu.current : page.current;
    const heldFocus =
      pageTookFocusAway.current ||
      left?.contains(document.activeElement) === true;
    pageTookFocusAway.current = false;
    if (!heldFocus) {
      return;
    }
    if (drilled) {
      focusFirstOf(page.current, ["button, a"]);
    } else {
      focusFirstOf(menu.current, ['[aria-current="page"]', "a"]);
    }
  }, [drilled]);

  const onPageGone = useCallback((heldFocus: boolean): void => {
    pageTookFocusAway.current = heldFocus;
  }, []);

  return {
    direction: shown.direction,
    menu,
    page,
    onPageGone,
    onAnimationEnd: ({ target, currentTarget }) => {
      if (target === currentTarget) {
        setShown((now) => ({ ...now, direction: undefined }));
      }
    },
  };
}
