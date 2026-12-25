import { useRef, type CSSProperties, type ReactElement } from "react";
import {
  studioTabsMotionMs,
  studioTabsRadiiPx,
  studioTabsSizesPx,
} from "../../../style";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useChartStyle } from "../../charts/use-chart-style";
import { useChartWidth } from "../../charts/use-chart-width";
import type { MatrixMark } from "../chart-marks";
import marks from "../chart-marks.module.css";
import { slotCenters, slotWidth } from "../column-slots";
import styles from "./NightStrip.module.css";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";
import { useTouchablePoint } from "./use-touchable-point";

export interface StripBar {
  readonly key: string;
  readonly title: string;
  readonly mark: MatrixMark;
  readonly valueText: string;
}

export type StripTone = "green" | "coral" | "neutral";

export interface StripNote {
  readonly key: string;
  readonly figure: string;
  readonly words: string;
  readonly tone: StripTone;
}

export interface NightStripProps {
  line: string;
  bars: readonly StripBar[];
  foot: readonly StripNote[];
}

export function stripBarWidth(slot: number): number {
  return Math.max(
    studioTabsSizesPx.stripBarLeast,
    slot - studioTabsSizesPx.stripGap,
  );
}

export function NightStrip({
  line,
  bars,
  foot,
}: NightStripProps): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const [area, width] = useChartWidth();
  const field = useRef<HTMLDivElement>(null);
  const centers = slotCenters(bars.length, width, 0);
  const { index, reader } = useTouchablePoint(centers);
  const active = index === null ? undefined : bars[index];
  const read = active ?? bars.at(-1);
  useBarGrowth(field, {
    side: "bottom",
    step: studioTabsMotionMs.stripStep,
    corner: studioTabsRadiiPx.strip,
    replayKey: String(bars.length),
  });
  return (
    <div className={styles["strip"]} data-part="night-strip">
      <p className={styles["line"]} data-part="strip-line">
        {line}
      </p>
      <div ref={area} className={styles["plot"]}>
        <div
          ref={field}
          className={styles["bars"]}
          aria-hidden="true"
          style={
            {
              "--bar-width": `${String(
                stripBarWidth(slotWidth(bars.length, width, 0)),
              )}px`,
            } as CSSProperties
          }
        >
          {bars.map((bar, order) => (
            <span
              key={bar.key}
              className={styles["slot"]}
              data-part="strip-slot"
              data-active={bar === active}
            >
              <span
                className={`${marks["mark"] ?? ""} ${styles["bar"] ?? ""}`}
                data-mark={bar.mark}
                data-part="strip-bar"
                {...(bar.mark === "missing"
                  ? {}
                  : { [GROWN_ATTRIBUTE]: order })}
              />
            </span>
          ))}
        </div>
        <div
          className={styles["reader"]}
          aria-label={words.dayByDay(line)}
          aria-valuetext={
            read === undefined
              ? undefined
              : words.reading(read.title, read.valueText)
          }
          {...reader}
        />
        {active !== undefined && index !== null && (
          <ChartTooltip
            lead={active.title}
            value={active.valueText}
            wraps
            x={centers[index] ?? 0}
            y={0}
            plotWidth={width}
          />
        )}
      </div>
      <p className={styles["foot"]} data-part="strip-foot">
        {foot.map((note) => (
          <span
            key={note.key}
            className={styles["note"]}
            data-part="strip-note"
            data-tone={note.tone}
          >
            {note.figure !== "" && (
              <span className={styles["figure"]}>{note.figure}</span>
            )}
            {note.figure !== "" && " "}
            {note.words}
          </span>
        ))}
      </p>
    </div>
  );
}
