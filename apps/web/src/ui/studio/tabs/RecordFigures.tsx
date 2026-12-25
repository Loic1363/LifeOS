import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactElement,
} from "react";
import { studioTabsMotionMs, studioTabsSizesPx } from "../../../style";
import { ChartTooltip } from "../../charts/ChartFrame";
import styles from "./RecordFigures.module.css";
import type { CounterSlot } from "./CounterFigure";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";

export interface RecordRow {
  readonly key: string;
  readonly label: string;
  readonly date: string;
  readonly slots: readonly CounterSlot[];
  readonly share: number | null;
  readonly tone: "bright" | "deep";
}

export interface RecordFiguresProps {
  title: string;
  average: {
    readonly label: string;
    readonly note: string | undefined;
    readonly slots: readonly CounterSlot[];
  };
  records: readonly RecordRow[];
  averageShare: number | null;
  averageLead: string;
  averageValue: string;
}

function Slots({ slots }: { slots: readonly CounterSlot[] }): ReactElement {
  return (
    <p className={styles["figure"]}>
      {slots.map(({ value, unit }) => (
        <span key={unit} className={styles["slot"]}>
          {value}
          {unit !== "" && <span className={styles["unit"]}> {unit}</span>}
        </span>
      ))}
    </p>
  );
}

export function RecordFigures({
  title,
  average,
  records,
  averageShare,
  averageLead,
  averageValue,
}: RecordFiguresProps): ReactElement {
  const field = useRef<HTMLDListElement>(null);
  const [shown, setShown] = useState<string | null>(null);
  useBarGrowth(field, {
    side: "left",
    step: studioTabsMotionMs.recordGrowStep,
    corner: studioTabsSizesPx.recordBar / 2,
    replayKey: title,
  });
  const leave = ({ pointerType }: PointerEvent<HTMLElement>): void => {
    if (pointerType !== "touch") {
      setShown(null);
    }
  };
  return (
    <section className={styles["records"]} data-part="record-figures">
      <h2 className={styles["title"]}>{title}</h2>
      <dl ref={field} className={styles["list"]}>
        <div className={styles["average"]}>
          <dt className={styles["label"]}>
            {average.label}
            {average.note !== undefined && (
              <span className={styles["note"]}> {average.note}</span>
            )}
          </dt>
          <dd className={styles["value"]}>
            <Slots slots={average.slots} />
          </dd>
        </div>
        {records.map((record, order) => (
          <div
            key={record.key}
            className={styles["record"]}
            data-part="record"
            data-tone={record.tone}
          >
            <dt className={styles["head"]}>
              <span className={styles["label"]}>{record.label}</span>
              <span className={styles["date"]} data-part="record-date">
                {record.date}
              </span>
            </dt>
            <dd className={styles["value"]}>
              <Slots slots={record.slots} />
              {record.share !== null && (
                <span
                  className={styles["track"]}
                  data-part="record-track"
                  role="img"
                  tabIndex={0}
                  aria-label={`${averageLead} ${averageValue}`}
                  onPointerEnter={() => {
                    setShown(record.key);
                  }}
                  onPointerDown={() => {
                    setShown(record.key);
                  }}
                  onPointerLeave={leave}
                  onFocus={() => {
                    setShown(record.key);
                  }}
                  onBlur={() => {
                    setShown(null);
                  }}
                  style={
                    {
                      "--share": String(record.share),
                      "--average": String(averageShare ?? 0),
                    } as CSSProperties
                  }
                >
                  <span
                    className={styles["bar"]}
                    data-part="record-bar"
                    {...{ [GROWN_ATTRIBUTE]: order }}
                  />
                  {averageShare !== null && (
                    <span className={styles["tick"]} data-part="average-tick">
                      {shown === record.key && (
                        <ChartTooltip
                          lead={averageLead}
                          value={averageValue}
                          x={0}
                          y={0}
                          plotWidth={0}
                        />
                      )}
                    </span>
                  )}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
