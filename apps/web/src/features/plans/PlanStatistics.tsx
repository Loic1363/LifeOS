import type { PlanStatisticsResponse } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { usePlanStatistics } from "../../data";
import {
  AreaMarker,
  BarChart,
  ChartLegend,
  EmptySurface,
  KpiStrip,
  SegmentedControl,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import styles from "./plans.module.css";
import {
  NOTHING_SETTLED,
  OUTCOME_LEGEND,
  STATISTICS_WEEKS_OPTIONS,
  WEEKDAY_LEGEND,
  goalCharts,
  isEmptyStatistics,
  overallKpis,
  statisticsRow,
  weekdayBars,
  weekdaySummary,
  weeklyBars,
  weeklySummary,
} from "./statistics-view";

type WeeksOption = (typeof STATISTICS_WEEKS_OPTIONS)[number]["value"];

const DEFAULT_WEEKS: WeeksOption = "12";

export function PlanStatistics(): ReactElement {
  const [weeks, setWeeks] = useState<WeeksOption>(DEFAULT_WEEKS);
  const statistics = usePlanStatistics(Number(weeks));
  const { data } = statistics;

  return (
    <div className={styles["statistics"]}>
      <div className={styles["statisticsHead"]}>
        <h2 className={styles["sectionLabel"]}>Over the last</h2>
        <SegmentedControl
          label="Statistics over"
          options={STATISTICS_WEEKS_OPTIONS}
          value={weeks}
          onChange={setWeeks}
        />
      </div>
      <LoadFailure
        queries={[statistics]}
        message="Couldn't load the statistics"
      />
      {data !== undefined && isEmptyStatistics(data) && (
        <EmptySurface message={NOTHING_SETTLED} size="lg" />
      )}
      {data !== undefined && !isEmptyStatistics(data) && (
        <PlanStatisticsFigures statistics={data} />
      )}
    </div>
  );
}

export interface PlanStatisticsFiguresProps {
  statistics: PlanStatisticsResponse;
}

export function PlanStatisticsFigures({
  statistics: data,
}: PlanStatisticsFiguresProps): ReactElement {
  return (
    <>
      <KpiStrip label="Routines kept" items={overallKpis(data)} />
      <div className={styles["charts"]}>
        <BarChart
          title={`Occurrences per week · ${String(data.weeks)} weeks`}
          summary={weeklySummary(data)}
          bars={weeklyBars(data)}
          aside={<ChartLegend label="Outcomes" items={OUTCOME_LEGEND} />}
        />
        <BarChart
          title="Kept by weekday"
          summary={weekdaySummary(data)}
          bars={weekdayBars(data)}
          aside={<ChartLegend label="Kept" items={WEEKDAY_LEGEND} />}
        />
      </div>
      {goalCharts(data).length > 0 && (
        <>
          <h2 className={styles["sectionLabel"]}>Period goals</h2>
          <div className={styles["charts"]}>
            {goalCharts(data).map((chart) => (
              <BarChart
                key={chart.key}
                title={chart.title}
                summary={chart.summary}
                bars={chart.bars}
                limit={chart.limit}
                aside={
                  <span className={styles["chartNote"]}>{chart.note}</span>
                }
              />
            ))}
          </div>
        </>
      )}
      <h2 className={styles["sectionLabel"]}>Per routine</h2>
      <div className={styles["tableScroll"]}>
        <table className={styles["table"]}>
          <thead>
            <tr>
              <th scope="col">Routine</th>
              <th scope="col">Success</th>
              <th scope="col">Declined</th>
              <th scope="col">Missed</th>
              <th scope="col">Settled</th>
              <th scope="col">Streak</th>
            </tr>
          </thead>
          <tbody>
            {data.plans.map(statisticsRow).map((row) => (
              <tr key={row.id} data-archived={row.archived}>
                <th scope="row">
                  <span className={styles["tableName"]}>
                    <AreaMarker area={row.tone} />
                    {row.name}
                    {row.archived && (
                      <span className={styles["tableNote"]}>deleted</span>
                    )}
                  </span>
                  <span className={styles["tableRule"]}>{row.rule}</span>
                </th>
                <td>{row.success}</td>
                <td>{row.declined}</td>
                <td>{row.missed}</td>
                <td>{row.settled}</td>
                <td>{row.streak}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
