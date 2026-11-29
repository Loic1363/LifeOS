import { CloseIcon } from "@solar-icons/react/linear/close";
import {
  useEffect,
  useRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { defaultScale, type ThemeScale } from "../../style";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import { AreaMarker } from "../AreaMarker/AreaMarker";
import { Icon } from "../Icon/Icon";
import { type MarkedState, StateMark } from "../StateMark/StateMark";
import { useTheme } from "../theme/ThemeProvider";
import styles from "./calendar.module.css";
import type { CalendarTone } from "./calendar-types";

export interface AnchorBox {
  readonly top: number;
  readonly left: number;
  readonly right: number;
}

export interface EventDetailCardProps {
  anchor: AnchorBox;
  tone: CalendarTone;
  calendar: string;
  title: string;
  lines: readonly string[];
  state?: { readonly mark: MarkedState; readonly label: string };
  actions?: ReactNode;
  onClose: () => void;
}

export type DetailCardScale = Pick<
  ThemeScale,
  "calendarMetricsPx" | "spacingUnitPx"
>;

export function detailCardPosition(
  anchor: AnchorBox,
  viewportWidth: number,
  { calendarMetricsPx, spacingUnitPx }: DetailCardScale = defaultScale,
): { top: number; left: number } {
  const gap = 2 * spacingUnitPx;
  const width = calendarMetricsPx.detailCard;
  const beside = anchor.right + gap;
  const left =
    beside + width + gap <= viewportWidth
      ? beside
      : Math.max(gap, anchor.left - width - gap);
  return { top: Math.max(gap, anchor.top), left };
}

export function EventDetailCard({
  anchor,
  tone,
  calendar,
  title,
  lines,
  state,
  actions,
  onClose,
}: EventDetailCardProps): ReactElement {
  const narrow = useNarrowViewport();
  const { scale } = useTheme();
  const card = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    card.current?.focus();
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        close.current();
      }
    };
    const closeOnOutsidePress = (event: PointerEvent): void => {
      if (
        event.target instanceof Node &&
        !card.current?.contains(event.target)
      ) {
        close.current();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutsidePress);
    };
  }, []);

  const position: CSSProperties = narrow
    ? {}
    : detailCardPosition(anchor, window.innerWidth, scale);

  return (
    <div
      ref={card}
      className={`${styles["detail"] ?? ""} ${styles["toned"] ?? ""}`}
      data-tone={tone}
      data-layout={narrow ? "narrow" : "wide"}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      style={position}
    >
      <div className={styles["detailHead"]}>
        <span className={styles["detailCalendar"]}>
          <AreaMarker area={tone} />
          {calendar}
        </span>
        <button
          type="button"
          className={styles["detailClose"]}
          aria-label="Close the details"
          onClick={onClose}
        >
          <Icon glyph={CloseIcon} size="sm" />
        </button>
      </div>
      <h3 className={styles["detailTitle"]}>{title}</h3>
      {state !== undefined && (
        <p className={styles["detailState"]}>
          <StateMark state={state.mark} />
          {state.label}
        </p>
      )}
      {lines.map((line) => (
        <p key={line} className={styles["detailLine"]}>
          {line}
        </p>
      ))}
      {actions !== undefined && (
        <div className={styles["detailActions"]}>{actions}</div>
      )}
    </div>
  );
}
