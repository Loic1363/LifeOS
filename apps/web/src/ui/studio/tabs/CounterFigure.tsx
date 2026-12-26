import { useId, type ReactElement, type ReactNode } from "react";
import { RevealHeading } from "../RevealHeading";
import styles from "./CounterFigure.module.css";
import { Boxed, type FigureBox } from "./FigureBox";
import { FigureChips, type FigureChip } from "./FigureChips";
import type { TonedLine } from "./value-tone";

export interface CounterSlot {
  readonly value: string;
  readonly unit: string;
}

export interface CounterFigureProps {
  title: string;
  slots: readonly CounterSlot[];
  small?: CounterSlot | undefined;
  timer?: string | undefined;
  chips?: readonly FigureChip[] | undefined;
  line?: string | undefined;
  lines?: readonly string[] | undefined;
  box?: FigureBox | undefined;
  info?: { readonly label: string; readonly text: string } | undefined;
  toned?: TonedLine | null | undefined;
  children?: ReactNode;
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
  chips = [],
  line,
  lines = [],
  box,
  info,
  toned,
  children,
}: CounterFigureProps): ReactElement {
  const titleId = useId();
  return (
    <section className={styles["counter"]} data-part="counter">
      {info === undefined ? (
        <h2 className={styles["title"]}>{title}</h2>
      ) : (
        <RevealHeading
          title={title}
          titleId={titleId}
          level="h2"
          figures={[]}
          spoken={[]}
          infoLabel={info.label}
          info={info.text}
        />
      )}
      <p
        className={styles["figure"]}
        role={timer === undefined ? undefined : "timer"}
        aria-label={timer}
      >
        <Boxed box={box}>
          {slots.map((slot) => (
            <Slot key={slot.unit} {...slot} />
          ))}
          {small !== undefined && (
            <span className={styles["small"]}>
              {small.value} {small.unit}
            </span>
          )}
        </Boxed>
      </p>
      {children}
      <FigureChips chips={chips} />
      {line !== undefined && (
        <p className={styles["line"]} data-part="figure-line">
          {line}
        </p>
      )}
      {lines.map((text) => (
        <p key={text} className={styles["line"]} data-part="figure-line">
          {text}
        </p>
      ))}
      {toned !== undefined && toned !== null && (
        <p className={styles["line"]} data-part="figure-line">
          {toned.before !== undefined && `${toned.before} · `}
          <span className={styles["toned"]} data-tone={toned.tone}>
            {toned.lead}
          </span>{" "}
          {toned.rest}
        </p>
      )}
    </section>
  );
}
