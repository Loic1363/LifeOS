import type { ReactElement } from "react";
import { AreaMarker } from "../../ui";
import styles from "./areas.module.css";
import { WEIGHT_IMPACT_LABEL, type ImpactLine } from "./drinks-view";

export interface ImpactOnWeightCardProps {
  lines: readonly ImpactLine[];
}

export function ImpactOnWeightCard({
  lines,
}: ImpactOnWeightCardProps): ReactElement {
  return (
    <article className={styles["factCard"]}>
      <h3 className={styles["factCardLabel"]}>
        <AreaMarker area="drinks" />
        {WEIGHT_IMPACT_LABEL}
      </h3>
      <div className={styles["factLines"]}>
        {lines.map((line) => (
          <p key={line.key} className={styles["factLine"]}>
            {line.parts.map((part) =>
              part.figure === true ? (
                <span
                  key={part.text}
                  className={styles["factFigure"]}
                  data-tone={part.tone}
                >
                  {part.text}
                </span>
              ) : (
                part.text
              ),
            )}
          </p>
        ))}
      </div>
    </article>
  );
}
