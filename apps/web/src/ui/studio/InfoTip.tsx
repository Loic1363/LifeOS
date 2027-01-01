import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { studioTabsSizesPx } from "../../style";
import {
  AT_REST,
  boundsOf,
  infoTipPlaceOf,
  type Box,
  type InfoTipPlace,
} from "./info-tip-place";
import styles from "./InfoTip.module.css";

export interface InfoTipProps {
  label: string;
  children: ReactNode;
}

const PANEL = '[data-part="board"]';

function boxOf(element: Element): Box {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  return { left, top, right, bottom };
}

function placeFor(area: HTMLElement, box: HTMLElement): InfoTipPlace {
  const size = { width: box.offsetWidth, height: box.offsetHeight };
  if (size.width === 0 || window.innerWidth === 0) {
    return AT_REST;
  }
  const panel = area.closest(PANEL);
  const bounds = boundsOf(
    panel === null ? null : boxOf(panel),
    { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight },
    studioTabsSizesPx.infoMargin,
  );
  return infoTipPlaceOf(boxOf(area), size, bounds, studioTabsSizesPx.infoGap);
}

export function InfoGlyph(): ReactElement {
  return (
    <svg
      className={styles["glyph"]}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="8" cy="4.6" r="1.15" />
      <rect x="7.1" y="6.9" width="1.8" height="5.2" rx="0.9" />
    </svg>
  );
}

export function InfoTip({ label, children }: InfoTipProps): ReactElement {
  const boxId = useId();
  const area = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const byPointer = useRef(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [place, setPlace] = useState<InfoTipPlace>(AT_REST);
  const open = hovered || focused || pinned;

  useLayoutEffect(() => {
    if (!open) {
      setPlace(AT_REST);
      return undefined;
    }
    const measure = (): void => {
      if (area.current !== null && box.current !== null) {
        setPlace(placeFor(area.current, box.current));
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
    };
  }, [open]);

  useEffect(() => {
    if (!pinned) {
      return undefined;
    }
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target instanceof Node ? event.target : null;
      if (target === null || area.current?.contains(target) !== true) {
        setPinned(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [pinned]);

  const close = (): void => {
    setHovered(false);
    setFocused(false);
    setPinned(false);
  };

  return (
    <div
      ref={area}
      className={styles["area"]}
      data-part="info-tip"
      data-open={open}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          setHovered(true);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") {
          setHovered(false);
        }
      }}
    >
      <button
        type="button"
        className={styles["button"]}
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? boxId : undefined}
        data-part="info-button"
        onPointerDown={() => {
          byPointer.current = true;
        }}
        onFocus={() => {
          if (!byPointer.current) {
            setFocused(true);
          }
          byPointer.current = false;
        }}
        onBlur={() => {
          setFocused(false);
        }}
        onClick={() => {
          setPinned((before) => !before);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            close();
          }
        }}
      >
        <InfoGlyph />
      </button>
      {open && (
        <div
          ref={box}
          id={boxId}
          className={styles["box"]}
          role="note"
          aria-label={label}
          data-part="info-box"
          data-side={place.side}
          style={
            {
              "--shift": `${String(place.shift)}px`,
              ...(place.room === null
                ? {}
                : { "--room": `${String(place.room)}px` }),
            } as CSSProperties
          }
        >
          <div className={styles["body"]}>{children}</div>
        </div>
      )}
    </div>
  );
}
