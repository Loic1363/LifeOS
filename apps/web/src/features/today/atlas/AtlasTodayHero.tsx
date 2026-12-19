import type {
  AlcoholFreeStretchResponse,
  CalendarDateText,
  WeightPlanResponse,
} from "@lifeos/contracts";
import { useId, type CSSProperties, type ReactElement } from "react";
import type { AreaName } from "../../../style";
import {
  AreaMarker,
  DeltaBadge,
  KpiCard,
  MarkerShapeProvider,
  ProgressTrack,
  RadarChart,
  SegmentedMeter,
  Sparkline,
  useElementWidth,
  useTheme,
  type KpiCardProps,
  useWording,
} from "../../../ui";
import type { TodayHeroProps } from "../today-hero";
import { useTickingClock } from "../use-ticking-clock";
import { atlasHeroSpanAt, KEY_FIGURE_COLUMNS } from "./atlas-frame";
import {
  SCORE_SEGMENTS,
  levelView,
  milestoneLine,
  radarView,
  scoreTrend,
  type LevelView,
  type ScoreTrend,
} from "./atlas-hero";
import { alcoholFreeFigure, measuredFigures } from "./atlas-key-figures";
import styles from "./atlas-hero.module.css";

function LevelBlock({
  view,
  trend,
}: {
  view: LevelView;
  trend: ScoreTrend;
}): ReactElement {
  const { score } = useWording().messages.today;
  return (
    <div className={styles["levelBlock"]}>
      <div className={styles["levelHead"]}>
        <div className={styles["levelText"]}>
          <h3 className={styles["label"]}>{view.label}</h3>
          <p className={styles["levelLine"]}>
            <span className={styles["level"]}>{view.level}</span>
            <span className={styles["scoreColumn"]}>
              <span className={styles["scoreFigure"]}>
                <span className={styles["scoreValue"]}>{view.score}</span>
                {view.maximum !== null && (
                  <span className={styles["scoreMaximum"]}>
                    {" "}
                    {view.maximum}
                  </span>
                )}
              </span>
              {view.comparison !== null && (
                <span className={styles["comparison"]}>{view.comparison}</span>
              )}
            </span>
          </p>
        </div>
        <div className={styles["trend"]}>
          {view.change !== null && <DeltaBadge delta={view.change} />}
          <Sparkline summary={trend.summary} values={trend.values} />
        </div>
      </div>
      <SegmentedMeter
        label={view.label}
        value={view.meter.value}
        maximum={view.meter.maximum}
        segments={SCORE_SEGMENTS}
        {...(view.meter.valueText === null
          ? {}
          : { valueText: view.meter.valueText })}
      />
      {(view.progress !== null || view.gain !== null) && (
        <div className={styles["meterFoot"]}>
          {view.progress !== null && (
            <p className={styles["toNext"]}>
              <strong className={styles["strong"]}>
                {view.progress.figure}
              </strong>
              {view.progress.rest !== null && ` ${view.progress.rest}`}
            </p>
          )}
          {view.gain !== null && (
            <p className={styles["gain"]}>
              {score.biggestGainThisMonth}{" "}
              <span className={styles["gainPillar"]} data-area={view.gain.area}>
                {view.gain.pillar} {view.gain.change}
              </span>
            </p>
          )}
        </div>
      )}
      {view.note !== null && <p className={styles["note"]}>{view.note}</p>}
    </div>
  );
}

function MilestoneBlock({
  plan,
  today,
}: {
  plan: WeightPlanResponse | undefined;
  today: CalendarDateText | undefined;
}): ReactElement | null {
  const wording = useWording();
  const titleId = useId();
  const line = milestoneLine(plan, today, wording);
  if (line === null) {
    return null;
  }
  return (
    <div className={styles["milestone"]}>
      <div className={styles["milestoneHead"]}>
        <p id={titleId} className={styles["milestoneTitle"]}>
          <AreaMarker area={line.marker} size="md" />
          {wording.messages.today.milestone.inline(line.title)}
        </p>
        <p className={styles["milestoneRest"]}>
          {line.figure !== null && (
            <strong className={styles["strong"]}>{line.figure} </strong>
          )}
          {line.rest}
        </p>
      </div>
      <ProgressTrack
        fraction={line.fraction}
        valueText={line.valueText}
        labelledBy={titleId}
        thickness="thick"
        area={line.marker === "neutral" ? undefined : line.marker}
      />
    </div>
  );
}

function KeyFigure({
  area,
  kpi,
  onOpenArea,
}: {
  area: AreaName;
  kpi: KpiCardProps;
  onOpenArea: ((area: AreaName) => void) | undefined;
}): ReactElement {
  const { common, today } = useWording().messages;
  return (
    <div className={styles["figure"]}>
      <div
        className={styles["figureBody"]}
        data-linked={onOpenArea !== undefined}
      >
        <KpiCard {...kpi} surface="plain" density="compact" />
        {onOpenArea !== undefined && (
          <button
            type="button"
            className={styles["figureLink"]}
            aria-label={today.openArea(kpi.label, common.areas[area])}
            onClick={() => {
              onOpenArea(area);
            }}
          />
        )}
      </div>
    </div>
  );
}

function AlcoholFreeFigure({
  stretch,
  now,
  onOpenArea,
}: {
  stretch: AlcoholFreeStretchResponse | undefined;
  now: () => Date;
  onOpenArea: ((area: AreaName) => void) | undefined;
}): ReactElement {
  const wording = useWording();
  const instant = useTickingClock(now);
  return (
    <KeyFigure
      area="drinks"
      kpi={alcoholFreeFigure(stretch, instant, wording)}
      onOpenArea={onOpenArea}
    />
  );
}

export function AtlasTodayHero({
  score,
  history,
  buildUp,
  stretch,
  plan,
  today,
  kpis,
  now,
  onOpenArea,
}: TodayHeroProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.today;
  const [hero, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  const span = atlasHeroSpanAt(width, sizesPx);
  const radar = radarView(score, wording);
  const columns: CSSProperties = {
    ["--figure-columns" as string]: String(KEY_FIGURE_COLUMNS[span]),
  };
  return (
    <MarkerShapeProvider shape="dot">
      <div
        ref={hero}
        className={styles["hero"]}
        data-style="atlas"
        data-span={span}
      >
        <section
          className={styles["progress"]}
          aria-label={words.regions.progress}
        >
          <div className={styles["score"]}>
            <LevelBlock
              view={levelView(score, buildUp, wording)}
              trend={scoreTrend(history, wording)}
            />
            <MilestoneBlock plan={plan} today={today} />
          </div>
          <div className={styles["radar"]}>
            <RadarChart summary={radar.summary} axes={radar.axes} />
          </div>
        </section>

        <section
          className={styles["figures"]}
          aria-label={words.regions.keyFigures}
          data-columns={KEY_FIGURE_COLUMNS[span]}
          style={columns}
        >
          {measuredFigures(kpis).map(({ area, kpi }) => (
            <KeyFigure
              key={kpi.label}
              area={area}
              kpi={kpi}
              onOpenArea={onOpenArea}
            />
          ))}
          <AlcoholFreeFigure
            stretch={stretch}
            now={now}
            onOpenArea={onOpenArea}
          />
        </section>
      </div>
    </MarkerShapeProvider>
  );
}
