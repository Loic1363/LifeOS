import { Fragment, type ReactElement, type ReactNode } from "react";
import styles from "./DayPanel.module.css";
import { DAY_VALUE_HEADING, WEEK_AVERAGE_HEADING } from "./day-readings";

export type PanelSide = "left" | "right" | "under";

export interface PanelReading {
  readonly key: string;
  readonly label: string;
  readonly swatch: ReactNode;
  readonly value: string;
  readonly average: string | null;
}

export interface PanelTotal {
  readonly label: string;
  readonly value: string;
}

export interface DayPanelProps {
  heading: string;
  readings: readonly PanelReading[];
  total?: PanelTotal | null;
  x: number;
  side: PanelSide;
}

export function DayPanel({
  heading,
  readings,
  total = null,
  x,
  side,
}: DayPanelProps): ReactElement {
  const averaged = readings.some(({ average }) => average !== null);
  return (
    <div
      className={styles["panel"]}
      data-part="panel"
      data-side={side}
      data-averaged={averaged}
      style={side === "under" ? undefined : { left: x }}
      aria-hidden="true"
    >
      <span className={styles["day"]}>{heading}</span>
      {averaged && (
        <>
          <span className={styles["heading"]}>{DAY_VALUE_HEADING}</span>
          <span className={styles["heading"]}>{WEEK_AVERAGE_HEADING}</span>
        </>
      )}
      {readings.map(({ key, label, swatch, value, average }) => (
        <Fragment key={key}>
          <span className={styles["name"]}>
            {swatch}
            {label}
          </span>
          <span className={styles["value"]}>{value}</span>
          {averaged && (
            <span className={styles["average"]}>{average ?? ""}</span>
          )}
        </Fragment>
      ))}
      {total !== null && (
        <>
          <span className={styles["name"]} data-part="total">
            {total.label}
          </span>
          <span className={styles["value"]} data-part="total">
            {total.value}
          </span>
        </>
      )}
    </div>
  );
}
