import type { ScorePillarKey } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import {
  DeltaText,
  KpiCard,
  MarkerShapeProvider,
  MilestoneCard,
  StackedAreaChart,
  useCountUp,
  useElementWidth,
  useTheme,
  useWording,
} from "../../../ui";
import { AlcoholFreeTimer } from "../AlcoholFreeTimer";
import { NO_VALUE } from "../day-kpis";
import type { Entrance } from "../entrance";
import type { TodayHeroProps } from "../today-hero";
import { PillarRings } from "./PillarRings";
import {
  heroSpanAt,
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
  const wording = useWording();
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
                {wording.messages.today.score.biggestGain}{" "}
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
  const wording = useWording();
  const words = wording.messages.today;
  const [isolated, setIsolated] = useState<ScorePillarKey | null>(null);
  const [sheet, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  const span = heroSpanAt(width, sizesPx);
  const layers = scoreLayers(history, wording);
  return (
    <MarkerShapeProvider shape="dot">
      <div
        ref={sheet}
        className={styles["sheet"]}
        data-style="source"
        data-span={span}
      >
        <section className={styles["main"]} aria-label={words.regions.progress}>
          <div className={styles["top"]}>
            <ScoreBlock
              summary={scoreSummary(score, buildUp, wording)}
              entrance={entrance}
            />
            <PillarRings
              rings={pillarRings(score, wording)}
              onIsolate={setIsolated}
            />
          </div>
          <StackedAreaChart
            title={words.score.historyTitle}
            summary={layers.summary}
            emptyMessage={layers.emptyMessage}
            layers={layers.layers}
            weeks={layers.weeks}
            totalLabel={words.score.total}
            isolated={isolated}
          />
        </section>

        <div className={styles["aside"]}>
          <section aria-label={words.regions.alcoholFree}>
            <AlcoholFreeTimer
              stretch={stretch}
              now={now}
              onEditLastDrink={onEditLastDrink}
            />
          </section>
          <section
            className={styles["records"]}
            aria-label={words.regions.milestoneAndRecords}
          >
            <MilestoneCard
              {...sourceMilestoneCard({ plan, records, today }, span, wording)}
              surface="plain"
            />
          </section>
        </div>

        <section
          className={styles["band"]}
          aria-label={words.regions.keyFigures}
        >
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
                    aria-label={words.openArea(
                      kpi.label,
                      wording.messages.common.areas[area],
                    )}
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
