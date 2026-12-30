import type { CSSProperties, ReactElement } from "react";
import styles from "./ComparedRows.module.css";
import { SeriesName } from "./SeriesName";
import { StrengthChip } from "./StrengthChip";

export interface ComparedRowView {
  readonly key: string;
  readonly label: string;
  readonly color: string | null;
  readonly dumbbell: { readonly without: number; readonly with: number } | null;
  readonly firstText: string;
  readonly secondText: string;
  readonly difference: string;
  readonly interval: string | null;
  readonly days: string;
  readonly state: "clear" | "uncertain" | "waiting";
  readonly name: string;
}

export interface ComparedRowsProps {
  label: string;
  rows: readonly ComparedRowView[];
  color: string;
  firstLabel: string;
  secondLabel: string;
  uncertain: string;
  narrow: boolean;
}

function Dumbbell({
  dumbbell,
  firstText,
}: {
  dumbbell: NonNullable<ComparedRowView["dumbbell"]>;
  firstText: string;
}): ReactElement {
  const rises = dumbbell.with >= dumbbell.without;
  return (
    <span
      className={styles["plot"]}
      data-rises={rises}
      aria-hidden="true"
      style={
        {
          "--from": String(Math.min(dumbbell.with, dumbbell.without)),
          "--to": String(Math.max(dumbbell.with, dumbbell.without)),
          "--without": String(dumbbell.without),
          "--with": String(dumbbell.with),
        } as CSSProperties
      }
    >
      <span className={styles["track"]} />
      <span className={styles["bar"]} data-part="dumbbell-bar" />
      <span className={styles["without"]} />
      <span className={styles["with"]} data-part="dumbbell-with" />
      <span className={styles["withValue"]}>{firstText}</span>
    </span>
  );
}

function Figures({
  row,
  firstLabel,
  secondLabel,
}: {
  row: ComparedRowView;
  firstLabel: string;
  secondLabel: string;
}): ReactElement {
  return (
    <span className={styles["figures"]}>
      <span>
        <span className={styles["quiet"]}>{firstLabel}</span> {row.firstText}
      </span>
      <span>
        <span className={styles["quiet"]}>{secondLabel}</span> {row.secondText}
      </span>
    </span>
  );
}

export function ComparedRows({
  label,
  rows,
  color,
  firstLabel,
  secondLabel,
  uncertain,
  narrow,
}: ComparedRowsProps): ReactElement {
  return (
    <ul
      className={styles["rows"]}
      aria-label={label}
      data-span={narrow ? "narrow" : "wide"}
      style={{ "--tone": color } as CSSProperties}
    >
      {rows.map((row, order) => (
        <li
          key={row.key}
          className={styles["row"]}
          data-state={row.state}
          aria-label={row.name}
          style={{ "--order": String(order) } as CSSProperties}
        >
          <span className={styles["name"]}>
            {row.color === null ? (
              row.label
            ) : (
              <SeriesName label={row.label} color={row.color} />
            )}
          </span>
          {row.dumbbell === null ? (
            <Figures
              row={row}
              firstLabel={firstLabel}
              secondLabel={secondLabel}
            />
          ) : (
            <Dumbbell dumbbell={row.dumbbell} firstText={row.firstText} />
          )}
          <span className={styles["difference"]}>{row.difference}</span>
          <span className={styles["meta"]}>
            {row.state === "uncertain" && (
              <StrengthChip level="uncertain" label={uncertain} />
            )}
            {row.interval !== null && (
              <span className={styles["quiet"]}>{row.interval}</span>
            )}
            <span className={styles["quiet"]}>{row.days}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
