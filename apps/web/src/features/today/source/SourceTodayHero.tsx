import type { ScorePillarKey } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import {
  areaLabels,
  DeltaText,
  KpiCard,
  MarkerShapeProvider,
  MilestoneCard,
  StackedAreaChart,
  useCountUp,
  useElementWidth,
  useTheme,
} from "../../../ui";
import { AlcoholFreeTimer } from "../AlcoholFreeTimer";
import { NO_VALUE } from "../day-kpis";
import type { Entrance } from "../entrance";
import type { TodayHeroProps } from "../today-hero";
import { PillarRings } from "./PillarRings";
import {
  BIGGEST_GAIN,
  HISTORY_TITLE,
  heroSpanAt,
  TOTAL_LABEL,
  keyFigures,
  pillarRings,
  scoreLayers,
  scoreSummary,
  sourceMilestoneCard,
  type ScoreSummary,
} from "./source-hero";
import styles from "./source-hero.module.css";

function ScoreBlock({
  summary,
  entrance,
}: {
  summary: ScoreSummary;
  entrance: Entrance;
}): ReactElement {
  const shown = useCountUp(summary.value ?? 0, entrance === "play");
  return (
    <div className={styles["summary"]}>
      <h3 className={styles["scoreLabel"]}>{summary.label}</h3>
      <p className={styles["scoreFigure"]}>
        {summary.value === null ? (
          <span className={styles["scoreValue"]}>{NO_VALUE}</span>
        ) : (
          <>
            <span
              className={styles["scoreValue"]}
              data-testid="score-shown"
              aria-hidden="true"
            >
              {shown}
            </span>
            <span className={styles["spoken"]}>{summary.value}</span>
          </>
        )}
        {summary.maximumText !== null && (
          <span className={styles["scoreMaximum"]}>{summary.maximumText}</span>
        )}
      </p>
      {summary.change !== null && (
        <p className={styles["change"]}>
          <DeltaText delta={summary.change}>
            {summary.period}
            {summary.gain !== null && (
              <>
                {" · "}
                {BIGGEST_GAIN}{" "}
                <span
                  className={styles["gain"]}
                  data-direction={summary.gain.delta.direction}
                >
                  {summary.gain.label} {summary.gain.delta.label}
                </span>
              </>
            )}
          </DeltaText>
        </p>
      )}
      {summary.note !== null && (
        <p className={styles["note"]}>{summary.note}</p>
      )}
    </div>
  );
}

export function SourceTodayHero({
  score,
  history,
  buildUp,
  stretch,
  plan,
  records,
  today,
  kpis,
  entrance,
  now,
  onEditLastDrink,
  onOpenArea,
}: TodayHeroProps): ReactElement {
  const [isolated, setIsolated] = useState<ScorePillarKey | null>(null);
  const [sheet, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  const span = heroSpanAt(width, sizesPx);
  const layers = scoreLayers(history);
  return (
    <MarkerShapeProvider shape="dot">
      <div
        ref={sheet}
        className={styles["sheet"]}
        data-style="source"
        data-span={span}
      >
        <section className={styles["main"]} aria-label="Progress">
          <div className={styles["top"]}>
            <ScoreBlock
              summary={scoreSummary(score, buildUp)}
              entrance={entrance}
            />
            <PillarRings rings={pillarRings(score)} onIsolate={setIsolated} />
          </div>
          <StackedAreaChart
            title={HISTORY_TITLE}
            summary={layers.summary}
            emptyMessage={layers.emptyMessage}
            layers={layers.layers}
            weeks={layers.weeks}
            totalLabel={TOTAL_LABEL}
            isolated={isolated}
          />
        </section>

        <div className={styles["aside"]}>
          <section aria-label="Alcohol-free stretch">
            <AlcoholFreeTimer
              stretch={stretch}
              now={now}
              onEditLastDrink={onEditLastDrink}
            />
          </section>
          <section
            className={styles["records"]}
            aria-label="Milestone and records"
          >
            <MilestoneCard
              {...sourceMilestoneCard({ plan, records, today }, span)}
              surface="plain"
            />
          </section>
        </div>

        <section className={styles["band"]} aria-label="Key figures">
          {keyFigures(kpis).map(({ area, kpi }) => (
            <div key={kpi.label} className={styles["figure"]}>
              <div
                className={styles["figureBody"]}
                data-linked={onOpenArea !== undefined}
              >
                <KpiCard {...kpi} surface="plain" density="compact" />
                {onOpenArea !== undefined && (
                  <button
                    type="button"
                    className={styles["figureLink"]}
                    aria-label={`${kpi.label}: open ${areaLabels[area]}`}
                    onClick={() => {
                      onOpenArea(area);
                    }}
                  />
                )}
              </div>
            </div>
          ))}
        </section>
      </div>
    </MarkerShapeProvider>
  );
}
