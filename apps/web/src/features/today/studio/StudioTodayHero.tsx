import type { ReactElement } from "react";
import { studioTodaySizesPx, studioTodayTextStyles } from "../../../style";
import {
  AreaMarker,
  ConcentricRings,
  CountUpText,
  MarkerShapeProvider,
  useElementSize,
  useWording,
} from "../../../ui";
import type { TodayHeroProps } from "../today-hero";
import { pillarRows, scoreCentre, type PillarRow } from "./studio-score";
import styles from "./studio-today.module.css";
import { scoreLayoutOf } from "./studio-today-layout";
import { useStudioTodaySpan } from "./studio-today-span";
import { useEntranceWindow } from "./use-today-clock";

const UNMEASURED = { width: 0, height: 0 };

const PILLARS = 3;

const SCORE_LIMITS = {
  ...studioTodaySizesPx,
  pillarRowsHeight:
    PILLARS * studioTodayTextStyles.pillarShare.lineHeightPx +
    (PILLARS - 1) * studioTodaySizesPx.pillarRowGap,
};

function PillarRowLine({
  row,
  plays,
}: {
  row: PillarRow;
  plays: boolean;
}): ReactElement {
  return (
    <li className={styles["pillarRow"]} aria-label={row.summary}>
      <AreaMarker area={row.area} />
      <span className={styles["pillarName"]}>
        {row.label}
        <span className={styles["pillarPoints"]}> {row.points}</span>
      </span>
      <span className={styles["pillarShare"]}>
        <CountUpText text={row.share} plays={plays} />
        {row.change !== null && (
          <span className={styles["pillarChange"]}>{row.change}</span>
        )}
      </span>
    </li>
  );
}

export function StudioTodayHero({
  score,
  entrance,
}: TodayHeroProps): ReactElement {
  const wording = useWording();
  const plays = useEntranceWindow(entrance);
  const [zone, size] = useElementSize(UNMEASURED);
  const fills = useStudioTodaySpan() === "split";
  const layout = scoreLayoutOf(size, SCORE_LIMITS, fills);
  const rows = pillarRows(score, wording);
  const centre = scoreCentre(score, rows, wording);
  return (
    <MarkerShapeProvider shape="dot">
      <section
        ref={zone}
        className={styles["scoreZone"]}
        aria-label={wording.messages.studioToday.regions.score}
        data-arrangement={layout.arrangement}
        data-part="score-zone"
      >
        <ConcentricRings
          rings={rows.map(({ key, area, fraction }) => ({
            key,
            area,
            fraction,
          }))}
          size={layout.ring}
          summary={centre.summary}
          figure={<CountUpText text={centre.scoreText} plays={plays} />}
          line={centre.line}
          plays={plays}
        />
        <ul className={styles["pillarRows"]}>
          {rows.map((row) => (
            <PillarRowLine key={row.key} row={row} plays={plays} />
          ))}
        </ul>
      </section>
    </MarkerShapeProvider>
  );
}
