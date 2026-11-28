import { useState, type ReactElement } from "react";
import {
  useAreaInsights,
  useDefaultDay,
  useFreshStart,
  useWeightPlan,
  useWeights,
  wholeWeightHistory,
} from "../../data";
import { formatWeight } from "../../style";
import {
  AreaMarker,
  areaLabels,
  Button,
  DeltaText,
  LineChart,
  PageHeader,
  SegmentedControl,
  useWidthClass,
  type SegmentedOption,
} from "../../ui";
import { useOpenGoals } from "../goals/GoalsPanelProvider";
import styles from "./areas.module.css";
import {
  BODY_PERIODS,
  bodyChart,
  bodyHeader,
  bodyStatus,
  DEFAULT_BODY_PERIOD,
  type BodyPeriod,
} from "./body-view";
import { chartInsightOf } from "./insight-view";
import { LoadFailure } from "./LoadFailure";
import { PlanStatusStrip } from "./PlanStatusStrip";

const PERIOD_OPTIONS: readonly SegmentedOption<BodyPeriod>[] = BODY_PERIODS.map(
  (period) => ({ value: period, label: period }),
);

export function BodyPage(): ReactElement {
  const [period, setPeriod] = useState<BodyPeriod>(DEFAULT_BODY_PERIOD);
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const weights = useWeights(
    today === undefined ? undefined : wholeWeightHistory(today),
  );
  const plan = useWeightPlan();
  const freshStart = useFreshStart();
  const openGoals = useOpenGoals();
  const chartSize = useWidthClass() === "wide" ? "xl" : "lg";
  const weightInsight = chartInsightOf(
    useAreaInsights("body", today).data,
    "weight",
  );

  const logged = weights.data?.weights ?? [];
  const header = bodyHeader(logged, plan.data);
  const chart =
    today === undefined
      ? undefined
      : bodyChart({
          weights: logged,
          plan: plan.data,
          today,
          period,
          freshStartDate: freshStart.data?.trackingStartDate,
        });

  return (
    <div className={styles["page"]}>
      <PageHeader
        icon={<AreaMarker area="body" size="md" />}
        title={areaLabels.body}
        actions={
          <Button variant="secondary" onClick={openGoals}>
            Edit goals
          </Button>
        }
      >
        {header !== null && (
          <>
            <span className={styles["headerWeight"]}>{header.weight}</span>
            {header.delta === undefined ? (
              <span className={styles["headerNote"]}>{header.comparison}</span>
            ) : (
              <DeltaText delta={header.delta}>{header.comparison}</DeltaText>
            )}
          </>
        )}
      </PageHeader>
      <LoadFailure
        queries={[defaultDay, weights, plan]}
        message="Couldn't load the weights"
      />
      <div className={styles["stack"]}>
        {chart !== undefined && (
          <LineChart
            title="Weight"
            summary={chart.summary}
            series={chart.series}
            {...(chart.band === undefined ? {} : { band: chart.band })}
            {...(chart.reference === undefined
              ? {}
              : { reference: chart.reference })}
            annotations={chart.annotations}
            {...(chart.softDates === undefined
              ? {}
              : { softDates: chart.softDates })}
            {...(chart.softNote === undefined
              ? {}
              : { softNote: chart.softNote })}
            {...(chart.markers === undefined ? {} : { markers: chart.markers })}
            domain={chart.domain}
            cursor={chart.cursor}
            markOutsideBand
            size={chartSize}
            insight={weightInsight?.insight}
            markedDate={weightInsight?.markedDate}
            missingValueText="No weigh-in"
            emptyMessage="Log two weights in this period to see the curve"
            aside={
              <SegmentedControl
                options={PERIOD_OPTIONS}
                value={period}
                label="Period"
                onChange={setPeriod}
              />
            }
            formatValue={formatWeight}
          />
        )}
        <PlanStatusStrip
          status={bodyStatus(plan.data)}
          onEditGoals={openGoals}
        />
      </div>
    </div>
  );
}
