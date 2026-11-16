import type { ReactElement } from "react";
import {
  daysEndingOn,
  useAreaInsights,
  useDefaultDay,
  useGarminDays,
} from "../../data";
import { formatHeartRate } from "../../style";
import {
  AreaMarker,
  areaLabels,
  BarChart,
  LineChart,
  PageHeader,
} from "../../ui";
import styles from "./areas.module.css";
import { GarminEmptyState } from "./GarminEmptyState";
import { heartView, RESTING_DAYS, STRESS_DAYS } from "./heart-view";
import { chartInsightOf } from "./insight-view";
import { LoadFailure } from "./LoadFailure";

export function HeartPage(): ReactElement {
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const days = useGarminDays(
    today === undefined ? undefined : daysEndingOn(today, RESTING_DAYS),
  );
  const view = days.data === undefined ? null : heartView(days.data.days);
  const insights = useAreaInsights("heart", today).data;
  const restingInsight = chartInsightOf(insights, "restingHeartRate");
  const stressInsight = chartInsightOf(insights, "stress");
  const bodyBatteryInsight = chartInsightOf(insights, "bodyBattery");

  return (
    <div className={styles["page"]}>
      <PageHeader
        icon={<AreaMarker area="heart" size="md" />}
        title={areaLabels.heart}
      />
      <LoadFailure
        queries={[defaultDay, days]}
        message="Couldn't load the heart data"
      />
      {view !== null && !view.hasData && <GarminEmptyState />}
      {view?.hasData === true && (
        <>
          <section
            className={styles["section"]}
            aria-labelledby="resting-days-label"
          >
            <h2 id="resting-days-label" className={styles["sectionLabel"]}>
              Last {RESTING_DAYS} days
            </h2>
            <LineChart
              title="Resting heart rate"
              summary={view.restingSummary}
              series={view.resting}
              {...(view.restingDomain === null
                ? {}
                : { domain: view.restingDomain })}
              cursor="days"
              size="lg"
              insight={restingInsight?.insight}
              markedDate={restingInsight?.markedDate}
              missingValueText="No resting heart rate"
              formatValue={formatHeartRate}
            />
          </section>
          <section
            className={styles["section"]}
            aria-labelledby="stress-days-label"
          >
            <h2 id="stress-days-label" className={styles["sectionLabel"]}>
              Last {STRESS_DAYS} days
            </h2>
            <div className={styles["chartPair"]}>
              <BarChart
                title="Average stress per day"
                summary={view.stressSummary}
                bars={view.stress}
                insight={stressInsight?.insight}
                markedKey={stressInsight?.markedKey}
              />
              <BarChart
                title="Body Battery range per day"
                summary={view.bodyBatterySummary}
                bars={view.bodyBattery}
                insight={bodyBatteryInsight?.insight}
                markedKey={bodyBatteryInsight?.markedKey}
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
