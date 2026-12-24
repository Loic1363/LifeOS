import {
  useId,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import styles from "./StudioBlock.module.css";

export interface StudioBlockProps {
  title: string;
  note?: string | undefined;
  action?: ReactNode;
  grow?: number;
  children: ReactNode;
}

export function StudioBlock({
  title,
  note,
  action,
  grow = 0,
  children,
}: StudioBlockProps): ReactElement {
  const titleId = useId();
  return (
    <section
      className={styles["block"]}
      aria-labelledby={titleId}
      style={{ "--grow": String(grow) } as CSSProperties}
    >
      <div className={styles["head"]}>
        <h2 id={titleId} className={styles["title"]}>
          {title}
        </h2>
        {note !== undefined && <p className={styles["note"]}>{note}</p>}
        {action}
      </div>
      {children}
    </section>
  );
}

export function StudioPanel({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return <div className={styles["panel"]}>{children}</div>;
}

export type FactTone = "good" | "bad" | "plain";

export type StageName = "deep" | "rem" | "light" | "awake";

export interface Fact {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly note?: string | undefined;
  readonly second?: string | undefined;
  readonly tone?: FactTone | undefined;
  readonly stage?: StageName | undefined;
}

export interface FactListProps {
  facts: readonly Fact[];
}

export function FactList({ facts }: FactListProps): ReactElement {
  return (
    <dl className={styles["facts"]}>
      {facts.map((fact) => (
        <div key={fact.key} className={styles["fact"]} data-part="fact">
          <dt className={styles["factLabel"]}>
            {fact.stage !== undefined && (
              <span className={styles["swatch"]} data-stage={fact.stage} />
            )}
            {fact.label}
          </dt>
          <dd className={styles["factValue"]} data-tone={fact.tone ?? "plain"}>
            <span className={styles["figure"]}>{fact.value}</span>
            {fact.note !== undefined && (
              <span className={styles["factNote"]}>{fact.note}</span>
            )}
          </dd>
          {fact.second !== undefined && (
            <dd className={styles["second"]}>{fact.second}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

export interface StageLegendProps {
  label: string;
  stages: readonly { readonly stage: StageName; readonly label: string }[];
}

export function StageLegend({ label, stages }: StageLegendProps): ReactElement {
  return (
    <ul className={styles["legend"]} aria-label={label}>
      {stages.map(({ stage, label: name }) => (
        <li key={stage} className={styles["legendItem"]}>
          <span className={styles["swatch"]} data-stage={stage} />
          {name}
        </li>
      ))}
    </ul>
  );
}
