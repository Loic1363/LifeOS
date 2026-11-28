import type { ReactElement, ReactNode } from "react";
import { AreaMarker, type MarkerArea } from "../AreaMarker/AreaMarker";
import { ProgressBar, type ProgressBarProps } from "../charts/ProgressBar";
import { DeltaBadge, type KpiDelta } from "../DeltaBadge/DeltaBadge";
import { DeltaText } from "../DeltaText/DeltaText";
import type { CardSurface } from "../card-surface";
import styles from "./HeroCard.module.css";

export interface HeroCardProps {
  label: string;
  marker?: MarkerArea;
  value: string;
  unit?: string;
  placeholder?: string;
  delta?: KpiDelta;
  comparison?: string;
  note?: string;
  bars: readonly ProgressBarProps[];
  surface?: CardSurface;
  children?: ReactNode;
}

function Footer({
  delta,
  comparison,
  surface,
}: Pick<HeroCardProps, "delta" | "comparison" | "surface">): ReactElement {
  if (surface === "plain" && delta !== undefined) {
    return (
      <p className={styles["footer"]}>
        <DeltaText delta={delta}>{comparison}</DeltaText>
      </p>
    );
  }
  return (
    <p className={styles["footer"]}>
      {delta !== undefined && <DeltaBadge delta={delta} />}
      {comparison !== undefined && (
        <span className={styles["comparison"]}>{comparison}</span>
      )}
    </p>
  );
}

export function HeroCard({
  label,
  marker,
  value,
  unit,
  placeholder,
  delta,
  comparison,
  note,
  bars,
  surface = "card",
  children,
}: HeroCardProps): ReactElement {
  const hasFooter = delta !== undefined || comparison !== undefined;
  return (
    <article className={styles["card"]} data-surface={surface}>
      <div className={styles["summary"]}>
        <h3 className={styles["label"]}>
          {marker !== undefined && <AreaMarker area={marker} />}
          {label}
        </h3>
        {placeholder === undefined ? (
          <p className={styles["figure"]}>
            <span className={styles["value"]}>{value}</span>
            {unit !== undefined && (
              <span className={styles["unit"]}>{unit}</span>
            )}
          </p>
        ) : (
          <p className={styles["placeholder"]}>{placeholder}</p>
        )}
        {hasFooter && (
          <Footer
            surface={surface}
            {...(delta === undefined ? {} : { delta })}
            {...(comparison === undefined ? {} : { comparison })}
          />
        )}
        {note !== undefined && <p className={styles["note"]}>{note}</p>}
      </div>
      <div className={styles["bars"]}>
        {bars.map((bar, index) => (
          <ProgressBar
            key={bar.label}
            entranceOrder={index}
            {...bar}
            layout="inline"
          />
        ))}
      </div>
      {children !== undefined && (
        <div className={styles["chart"]}>{children}</div>
      )}
    </article>
  );
}
