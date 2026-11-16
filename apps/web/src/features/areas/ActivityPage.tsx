import type { ReactElement } from "react";
import {
  daysEndingOn,
  isoWeekStart,
  useAreaInsights,
  useDefaultDay,
  useGarminActivities,
  useGarminDays,
  useGoals,
  useRunningWeeks,
  weeksEndingOn,
} from "../../data";
import { kilometresParts, stepsParts } from "../../style";
import {
  AreaMarker,
  areaLabels,
  BarChart,
  PageHeader,
  RecordList,
} from "../../ui";
import { activityView, RUNNING_WEEKS, STEPS_DAYS } from "./activity-view";
import styles from "./areas.module.css";
import { GarminEmptyState } from "./GarminEmptyState";
import { chartInsightOf } from "./insight-view";
import { LoadFailure } from "./LoadFailure";

const METRES_PER_KILOMETRE = 1000;

const stepsTick = (steps: number): string => stepsParts(steps).value;

const kilometreTick = (metres: number): string =>
  kilometresParts(metres / METRES_PER_KILOMETRE).value;

export function ActivityPage(): ReactElement {
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const weekRange =
    today === undefined ? undefined : weeksEndingOn(today, RUNNING_WEEKS);
  const days = useGarminDays(
    today === undefined ? undefined : daysEndingOn(today, STEPS_DAYS),
  );
  const weeks = useRunningWeeks(weekRange);
  const runs = useGarminActivities(
    today === undefined || weekRange === undefined
      ? undefined
      : { from: isoWeekStart(weekRange.from), to: today },
    true,
  );
  const goals = useGoals();
  const insights = useAreaInsights("activity", today).data;
  const runningInsight = chartInsightOf(insights, "runningDistance");
  const stepsInsight = chartInsightOf(insights, "steps");
  const view =
    days.data === undefined ||
    weeks.data === undefined ||
    runs.data === undefined
      ? null
      : activityView({
          days: days.data.days,
          weeks: weeks.data.weeks,
          runs: runs.data.activities,
          goals: goals.data,
        });

  return (
    <div className={styles["page"]}>
      <PageHeader
        icon={<AreaMarker area="activity" size="md" />}
        title={areaLabels.activity}
      />
      <LoadFailure
        queries={[defaultDay, days, weeks, runs, goals]}
        message="Couldn't load the activity data"
      />
      {view !== null && !view.hasData && <GarminEmptyState />}
      {view?.hasData === true && (
        <div className={styles["splitGrid"]}>
          <div className={styles["column"]}>
            <section
              className={styles["section"]}
              aria-labelledby="running-weeks-label"
            >
              <h2 id="running-weeks-label" className={styles["sectionLabel"]}>
                Last {RUNNING_WEEKS} weeks
              </h2>
              <BarChart
                title="Running distance per week"
                summary={view.runningSummary}
                bars={view.running}
                size="lg"
                insight={runningInsight?.insight}
                markedKey={runningInsight?.markedKey}
                {...(view.runningLimit === undefined
                  ? {}
                  : { limit: view.runningLimit })}
                formatTick={kilometreTick}
              />
            </section>
            <section
              className={styles["section"]}
              aria-labelledby="steps-days-label"
            >
              <h2 id="steps-days-label" className={styles["sectionLabel"]}>
                Last {STEPS_DAYS} days
              </h2>
              <BarChart
                title="Steps per day"
                summary={view.stepsSummary}
                bars={view.steps}
                insight={stepsInsight?.insight}
                markedKey={stepsInsight?.markedKey}
                formatTick={stepsTick}
              />
            </section>
          </div>
          <section
            className={styles["section"]}
            aria-labelledby="recent-runs-label"
          >
            <h2 id="recent-runs-label" className={styles["sectionLabel"]}>
              Recent runs
            </h2>
            {view.recentRuns.length === 0 ? (
              <p className={styles["headerNote"]}>
                No run in the last {RUNNING_WEEKS} weeks
              </p>
            ) : (
              <RecordList label="Recent runs" items={view.recentRuns} />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
