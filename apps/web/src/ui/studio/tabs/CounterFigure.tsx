import type { ReactElement, ReactNode } from "react";
import styles from "./CounterFigure.module.css";

export interface CounterSlot {
  readonly value: string;
  readonly unit: string;
}

export interface CounterFigureProps {
  title: string;
  slots: readonly CounterSlot[];
  small?: CounterSlot | undefined;
  timer?: string | undefined;
  children: ReactNode;
}

function Slot({ value, unit }: CounterSlot): ReactElement {
  return (
    <span className={styles["slot"]}>
      {value}
      {unit !== "" && <span className={styles["unit"]}> {unit}</span>}
    </span>
  );
}

export function CounterFigure({
  title,
  slots,
  small,
  timer,
  children,
}: CounterFigureProps): ReactElement {
  return (
    <section className={styles["counter"]} data-part="counter">
      <h2 className={styles["title"]}>{title}</h2>
      <p
        className={styles["figure"]}
        role={timer === undefined ? undefined : "timer"}
        aria-label={timer}
      >
        {slots.map((slot) => (
          <Slot key={slot.unit} {...slot} />
        ))}
        {small !== undefined && (
          <span className={styles["small"]}>
            {small.value} {small.unit}
          </span>
        )}
      </p>
      {children}
    </section>
  );
}
