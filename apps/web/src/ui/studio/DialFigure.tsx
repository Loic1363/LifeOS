import { useState, type CSSProperties, type ReactElement } from "react";
import { studioTabsEasings, studioTabsMotionMs } from "../../style";
import { useCountUp, type CountTiming } from "../motion/use-count-up";
import {
  arcPath,
  dialArcOf,
  dialGeometry,
  pointAt,
  type DialSpan,
} from "./dial-geometry";
import styles from "./DialFigure.module.css";
import { FigureChips, type FigureChip } from "./tabs/FigureChips";

export type DialTone = "above" | "below" | "same";

export interface DialDuration {
  readonly minutes: number;
  readonly hoursUnit: string;
  readonly text: string;
}

export interface DialAside {
  readonly label: string;
  readonly value: number | null;
  readonly emptyText: string;
  readonly note: { readonly text: string; readonly tone: DialTone } | null;
  readonly chips: readonly FigureChip[];
}

export interface DialFigureProps {
  title: string;
  span: DialSpan | null;
  hourLabel: (hour: number) => string;
  duration: DialDuration | null;
  times: string | null;
  hover: string | null;
  empty: string;
  dialLabel: string;
  aside: DialAside | null;
}

const COUNT: CountTiming = {
  durationMs: studioTabsMotionMs.dialCount,
  easing: studioTabsEasings.countUp,
};

const MINUTES_PER_HOUR = 60;
const GEOMETRY = dialGeometry();
const PERCENT = 100;

const percent = (value: number): string =>
  `${String((value / GEOMETRY.size) * PERCENT)}%`;

function CountedDuration({
  duration,
}: {
  duration: DialDuration;
}): ReactElement {
  const minutes = useCountUp(duration.minutes, true, COUNT);
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = String(minutes % MINUTES_PER_HOUR).padStart(2, "0");
  return (
    <>
      <span className={styles["duration"]} aria-hidden="true">
        {hours}
        <span className={styles["unit"]}> {duration.hoursUnit} </span>
        {rest}
      </span>
      <span className={styles["hidden"]}>{duration.text}</span>
    </>
  );
}

function CountedValue({
  label,
  value,
}: {
  label: string;
  value: number;
}): ReactElement {
  const shown = useCountUp(value, true, COUNT);
  return (
    <>
      <span className={styles["label"]} aria-hidden="true">
        {label}
      </span>
      <span className={styles["score"]} aria-hidden="true">
        {shown}
      </span>
      <span className={styles["hidden"]}>{`${label} ${String(value)}`}</span>
    </>
  );
}

function Dial({
  span,
  hourLabel,
  hover,
  dialLabel,
  children,
}: Pick<DialFigureProps, "span" | "hourLabel" | "hover" | "dialLabel"> & {
  children: ReactElement;
}): ReactElement {
  const [hovered, setHovered] = useState(false);
  const { size, center, ring, ringWidth, ticks, labels, end } = GEOMETRY;
  const arc = span === null ? null : dialArcOf(span);
  const start = arc === null ? null : pointAt(center, ring, arc.startAngle);
  const finish =
    arc === null ? null : pointAt(center, ring, arc.startAngle + arc.sweep);
  const middle =
    arc === null ? null : pointAt(center, ring, arc.startAngle + arc.sweep / 2);
  return (
    <div className={styles["dial"]} data-part="dial">
      <svg
        className={styles["svg"]}
        viewBox={`0 0 ${String(size)} ${String(size)}`}
        role="img"
        aria-label={dialLabel}
      >
        <circle
          className={styles["track"]}
          cx={center}
          cy={center}
          r={ring}
          strokeWidth={ringWidth}
        />
        {ticks.map(({ hour, long, from, to }) => (
          <line
            key={hour}
            className={styles["tick"]}
            data-long={long}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
          />
        ))}
        {labels.map(({ hour, at }) => (
          <text
            key={hour}
            className={styles["hour"]}
            x={at.x}
            y={at.y}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {hourLabel(hour)}
          </text>
        ))}
        {arc !== null && start !== null && finish !== null && (
          <>
            <path
              className={styles["arc"]}
              data-part="dial-arc"
              data-start={String(Math.round(arc.startAngle * 100) / 100)}
              data-sweep={String(Math.round(arc.sweep * 100) / 100)}
              d={arcPath(center, ring, arc)}
              pathLength={1}
              strokeWidth={ringWidth}
              onPointerEnter={() => {
                setHovered(true);
              }}
              onPointerLeave={() => {
                setHovered(false);
              }}
            />
            <circle
              className={styles["end"]}
              data-part="dial-start"
              cx={start.x}
              cy={start.y}
              r={end}
            />
            <circle
              className={styles["end"]}
              data-part="dial-finish"
              data-end="finish"
              cx={finish.x}
              cy={finish.y}
              r={end}
            />
          </>
        )}
      </svg>
      <div className={styles["center"]}>{children}</div>
      {hovered && hover !== null && middle !== null && (
        <span
          className={styles["box"]}
          data-part="dial-box"
          role="tooltip"
          style={
            {
              "--at-x": percent(middle.x),
              "--at-y": percent(middle.y),
            } as CSSProperties
          }
        >
          {hover}
        </span>
      )}
    </div>
  );
}

export function DialFigure({
  title,
  span,
  hourLabel,
  duration,
  times,
  hover,
  empty,
  dialLabel,
  aside,
}: DialFigureProps): ReactElement {
  return (
    <section className={styles["figure"]} data-part="dial-figure">
      <h2 className={styles["title"]}>{title}</h2>
      <div className={styles["body"]}>
        <Dial
          span={span}
          hourLabel={hourLabel}
          hover={hover}
          dialLabel={dialLabel}
        >
          {duration === null ? (
            <span className={styles["empty"]}>{empty}</span>
          ) : (
            <>
              <CountedDuration duration={duration} />
              {times !== null && (
                <span className={styles["times"]}>{times}</span>
              )}
            </>
          )}
        </Dial>
        {aside !== null && (
          <div className={styles["aside"]} data-part="dial-aside">
            {aside.value === null ? (
              <>
                <span className={styles["label"]}>{aside.label}</span>
                <span className={styles["none"]}>{aside.emptyText}</span>
              </>
            ) : (
              <CountedValue label={aside.label} value={aside.value} />
            )}
            {aside.note !== null && (
              <span
                className={styles["note"]}
                data-tone={aside.note.tone}
                data-part="dial-note"
              >
                {aside.note.text}
              </span>
            )}
            <FigureChips chips={aside.chips} />
          </div>
        )}
      </div>
    </section>
  );
}
