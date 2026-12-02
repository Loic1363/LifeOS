import type { ReactElement } from "react";
import { AreaMarker, type MarkerArea } from "../AreaMarker/AreaMarker";
import type { CardSurface } from "../card-surface";
import { CrossFade } from "../CrossFade/CrossFade";
import { DeltaBadge, type KpiDelta } from "../DeltaBadge/DeltaBadge";
import { DeltaText, type DeltaTextSize } from "../DeltaText/DeltaText";
import styles from "./KpiCard.module.css";

export interface KpiFigure {
  value: string;
  unit?: string;
}

export type KpiDeltaStyle = "badge" | "text";

export type KpiDensity = "regular" | "compact";

export interface KpiCardProps {
  label: string;
  marker?: MarkerArea;
  value: string;
  placeholder?: string;
  unit?: string;
  secondFigure?: KpiFigure;
  delta?: KpiDelta;
  deltaStyle?: KpiDeltaStyle;
  comparison?: string;
  note?: string;
  surface?: CardSurface;
  density?: KpiDensity;
}

function Figure({ value, unit }: KpiFigure): ReactElement {
  return (
    <span className={styles["figure"]}>
      <span className={styles["value"]}>
        <CrossFade value={value} />
      </span>
      {unit !== undefined && <span className={styles["unit"]}>{unit}</span>}
    </span>
  );
}

function deltaTextSize(
  surface: CardSurface | undefined,
  density: KpiDensity | undefined,
): DeltaTextSize {
  if (density === "compact") {
    return "body";
  }
  return surface === "plain" ? "md" : "sm";
}

function Footer({
  delta,
  deltaStyle,
  comparison,
  surface,
  density,
}: Pick<
  KpiCardProps,
  "delta" | "deltaStyle" | "comparison" | "surface" | "density"
>): ReactElement {
  if (delta !== undefined && (surface === "plain" || deltaStyle === "text")) {
    return (
      <p className={styles["footer"]}>
        <DeltaText delta={delta} size={deltaTextSize(surface, density)}>
          {comparison}
        </DeltaText>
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

export function KpiCard({
  label,
  marker,
  value,
  placeholder,
  unit,
  secondFigure,
  delta,
  deltaStyle = "badge",
  comparison,
  note,
  surface = "card",
  density = "regular",
}: KpiCardProps): ReactElement {
  const hasFooter = delta !== undefined || comparison !== undefined;
  return (
    <article
      className={styles["card"]}
      data-surface={surface}
      data-density={density === "compact" ? density : undefined}
    >
      <h3 className={styles["label"]}>
        {marker !== undefined && <AreaMarker area={marker} />}
        {label}
      </h3>
      {placeholder === undefined ? (
        <p className={styles["figures"]}>
          <Figure value={value} {...(unit === undefined ? {} : { unit })} />
          {secondFigure !== undefined && <Figure {...secondFigure} />}
        </p>
      ) : (
        <p className={styles["placeholder"]}>{placeholder}</p>
      )}
      {(hasFooter || note !== undefined) && (
        <div className={styles["foot"]}>
          {hasFooter && (
            <Footer
              surface={surface}
              density={density}
              deltaStyle={deltaStyle}
              {...(delta === undefined ? {} : { delta })}
              {...(comparison === undefined ? {} : { comparison })}
            />
          )}
          {note !== undefined && <p className={styles["note"]}>{note}</p>}
        </div>
      )}
    </article>
  );
}
