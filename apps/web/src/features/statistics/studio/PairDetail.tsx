import { Chart2Icon } from "@solar-icons/react/linear/chart-2";
import type { ReactElement } from "react";
import {
  PairScatter,
  SeriesName,
  StudioButton,
  StrengthChip,
  useWording,
} from "../../../ui";
import type { PairView } from "./pair-view";
import styles from "./overview.module.css";

export interface PairDetailProps {
  pair: PairView;
  pairKey: string;
  onShowInChart: () => void;
}

export function PairDetail({
  pair,
  pairKey,
  onShowInChart,
}: PairDetailProps): ReactElement {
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
      <div className={styles["pairFoot"]}>
        <p className={styles["quiet"]}>{words.neverCause}</p>
        <StudioButton
          glyph={Chart2Icon}
          label={words.showInChart}
          labelled
          onClick={onShowInChart}
        />
      </div>
    </section>
  );
}
