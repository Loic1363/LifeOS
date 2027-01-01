import type { ReactElement } from "react";
import { PairScatter, SeriesName, StrengthChip, useWording } from "../../../ui";
import type { PairView } from "./pair-view";
import styles from "./overview.module.css";

export interface PairDetailProps {
  pair: PairView;
  pairKey: string;
}

export function PairDetail({ pair, pairKey }: PairDetailProps): ReactElement {
  const words = useWording().messages.studioInsights.overview;
  return (
    <section className={styles["detail"]} aria-label={words.pair}>
      <div className={styles["pairHead"]}>
        <span className={styles["pairNames"]}>
          <SeriesName
            label={pair.first.label}
            color={pair.first.color}
            emphasis="strong"
          />
          <span className={styles["quiet"]}>{words.and}</span>
          <SeriesName
            label={pair.second.label}
            color={pair.second.color}
            emphasis="strong"
          />
        </span>
        <StrengthChip level={pair.strength} label={pair.strengthLabel} />
      </div>
      <p className={styles["sentence"]} role="status">
        {pair.sentence}
      </p>
      <PairScatter
        key={pairKey}
        label={pair.scatterLabel}
        points={pair.points}
        trend={pair.trend}
        color={pair.second.color}
        acrossLabel={pair.acrossLabel}
        upLabel={pair.upLabel}
      />
      <dl className={styles["figures"]}>
        {pair.figures.map(({ label, value }) => (
          <div key={label} className={styles["figure"]}>
            <dt className={styles["quiet"]}>{label}</dt>
            <dd className={styles["figureValue"]}>{value}</dd>
          </div>
        ))}
      </dl>
      <p className={styles["quiet"]}>{words.neverCause}</p>
    </section>
  );
}
