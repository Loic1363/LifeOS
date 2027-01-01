import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";
import { studioTabsSizesPx } from "../../../style";
import { InfoGlyph } from "../InfoTip";
import {
  AT_REST,
  boundsOf,
  infoTipPlaceOf,
  type Box,
  type InfoTipPlace,
} from "../info-tip-place";
import styles from "./MeasureNotes.module.css";

export interface MeasureNotesProps {
  label: string;
  lines: readonly string[];
}

const PANEL = '[role="tabpanel"]';

function boxOf(element: Element): Box {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  return { left, top, right, bottom };
}

function placeFor(anchor: HTMLElement, box: HTMLElement): InfoTipPlace {
  const size = { width: box.offsetWidth, height: box.offsetHeight };
  if (size.width === 0 || window.innerWidth === 0) {
    return AT_REST;
  }
  const panel = anchor.closest(PANEL);
  const bounds = boundsOf(
    panel === null ? null : boxOf(panel),
    { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight },
    studioTabsSizesPx.infoMargin,
  );
  return infoTipPlaceOf(boxOf(anchor), size, bounds, studioTabsSizesPx.infoGap);
}

function focusIsLost(area: HTMLElement | null): boolean {
  const active = document.activeElement;
  return (
    active === null ||
    active === document.body ||
    area?.contains(active) === true
  );
}

export function MeasureNotes({
  label,
  lines,
}: MeasureNotesProps): ReactElement {
  const boxId = useId();
  const area = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<InfoTipPlace>(AT_REST);

  const close = (bringFocusBack: boolean): void => {
    setOpen(false);
    if (bringFocusBack) {
      button.current?.focus();
    }
  };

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
    box.current?.focus();
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const onClick = (event: MouseEvent): void => {
      const target = event.target instanceof Node ? event.target : null;
      if (target !== null && area.current?.contains(target) === true) {
        return;
      }
      setOpen(false);
      if (focusIsLost(area.current)) {
        button.current?.focus();
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <span
      ref={area}
      className={styles["area"]}
      data-part="measure-notes"
      data-open={open}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (
          open &&
          next instanceof Node &&
          area.current?.contains(next) !== true
        ) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={button}
        type="button"
        className={styles["button"]}
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? boxId : undefined}
        data-part="measure-notes-button"
        onClick={() => {
          if (open) {
            close(true);
          } else {
            setOpen(true);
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
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          data-part="measure-notes-box"
          onKeyDown={(event) => {
            if (event.key === "Tab") {
              setOpen(false);
            }
          }}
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
          <div className={styles["body"]}>
            {lines.map((line) => (
              <p key={line} className={styles["line"]}>
                {line}
              </p>
            ))}
          </div>
        </div>
      )}
    </span>
  );
}
