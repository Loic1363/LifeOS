import type { ReactElement } from "react";
import {
  daysEndingOn,
  useAreaInsights,
  useDefaultDay,
  useGarminDays,
} from "../../data";
import { formatDuration } from "../../style";
import {
  AreaMarker,
  areaLabels,
  BarChart,
  ChartLegend,
  KpiCard,
  PageHeader,
} from "../../ui";
import styles from "./areas.module.css";
import { GarminEmptyState } from "./GarminEmptyState";
import { chartInsightOf } from "./insight-view";
import { LoadFailure } from "./LoadFailure";
import {
  SECONDS_PER_HOUR,
  SLEEP_NIGHTS,
  sleepView,
  STAGE_LEGEND,
} from "./sleep-view";

const hoursTick = (hours: number): string =>
  formatDuration(hours * SECONDS_PER_HOUR);

export function SleepPage(): ReactElement {
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const days = useGarminDays(
    today === undefined ? undefined : daysEndingOn(today, SLEEP_NIGHTS),
  );
  const view = days.data === undefined ? null : sleepView(days.data.days);
  const insights = useAreaInsights("sleep", today).data;
  const scoreInsight = chartInsightOf(insights, "sleepScore");
  const stagesInsight = chartInsightOf(insights, "sleepStages");

  return (
    <div className={styles["page"]}>
      <PageHeader
        icon={<AreaMarker area="sleep" size="md" />}
        title={areaLabels.sleep}
      />
      <LoadFailure
        queries={[defaultDay, days]}
        message="Couldn't load the sleep data"
      />
      {view !== null && !view.hasData && <GarminEmptyState />}
      {view?.hasData === true && (
        <>
          <section
            className={styles["section"]}
            aria-labelledby="sleep-averages-label"
          >
            <h2 id="sleep-averages-label" className={styles["sectionLabel"]}>
              Sleep score
            </h2>
            <div className={styles["figures"]}>
              {view.averages.map((card) => (
                <KpiCard key={card.label} marker="sleep" {...card} />
              ))}
            </div>
          </section>
          <section
            className={styles["section"]}
            aria-labelledby="sleep-nights-label"
          >
            <h2 id="sleep-nights-label" className={styles["sectionLabel"]}>
              Last {SLEEP_NIGHTS} nights
            </h2>
            <BarChart
              title="Sleep score per night"
              summary={view.scoreSummary}
              bars={view.scores}
              size="lg"
              insight={scoreInsight?.insight}
              markedKey={scoreInsight?.markedKey}
            />
            <BarChart
              title="Sleep duration by stage"
              summary={view.stageSummary}
              bars={view.stages}
              insight={stagesInsight?.insight}
              markedKey={stagesInsight?.markedKey}
              formatTick={hoursTick}
              aside={<ChartLegend label="Sleep stages" items={STAGE_LEGEND} />}
            />
          </section>
        </>
      )}
    </div>
  );
}
