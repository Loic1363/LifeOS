import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import { studioDelaysMs, studioSizesPx } from "../../style";

export interface HoverReveal {
  readonly revealed: boolean;
  readonly panel: RefObject<HTMLDivElement | null>;
  readonly close: () => void;
  readonly windowEvents: {
    readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
    readonly onPointerLeave: () => void;
  };
  readonly onPanelBlur: (event: FocusEvent<HTMLElement>) => void;
}

type Plan = "reveal" | "hide";

interface Planned {
  readonly plan: Plan;
  readonly timer: number;
}

function forget(planned: RefObject<Planned | null>): void {
  if (planned.current !== null) {
    window.clearTimeout(planned.current.timer);
    planned.current = null;
  }
}

export function useHoverReveal(enabled: boolean): HoverReveal {
  const [revealed, setRevealed] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const pointerOver = useRef(false);
  const planned = useRef<Planned | null>(null);

  if (!enabled && revealed) {
    setRevealed(false);
  }

  useEffect(
    () => () => {
      forget(planned);
    },
    [enabled],
  );

  const schedule = (plan: Plan): void => {
    if (planned.current?.plan === plan) {
      return;
    }
    forget(planned);
    planned.current = {
      plan,
      timer: window.setTimeout(() => {
        planned.current = null;
        const holdsFocus =
          panel.current?.contains(document.activeElement) === true;
        if (plan === "reveal") {
          setRevealed(true);
        } else if (!holdsFocus) {
          setRevealed(false);
        }
      }, studioDelaysMs[plan]),
    };
  };

  const follow = (over: boolean): void => {
    pointerOver.current = over;
    if (over === revealed) {
      forget(planned);
    } else {
      schedule(over ? "reveal" : "hide");
    }
  };

  return {
    revealed: enabled && revealed,
    panel,
    close: () => {
      forget(planned);
      pointerOver.current = false;
      setRevealed(false);
    },
    windowEvents: {
      onPointerMove: ({ currentTarget, clientX, pointerType, buttons }) => {
        if (!enabled || pointerType !== "mouse" || buttons !== 0) {
          return;
        }
        const fromEdge = clientX - currentTarget.getBoundingClientRect().left;
        const reach = revealed
          ? Math.max(studioSizesPx.revealStrip, panel.current?.offsetWidth ?? 0)
          : studioSizesPx.revealStrip;
        follow(fromEdge < reach);
      },
      onPointerLeave: () => {
        if (enabled) {
          follow(false);
        }
      },
    },
    onPanelBlur: ({ currentTarget, relatedTarget }) => {
      if (
        revealed &&
        !pointerOver.current &&
        !currentTarget.contains(relatedTarget)
      ) {
        schedule("hide");
      }
    },
  };
}
