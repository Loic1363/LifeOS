import {
  STATISTICS_DEFAULT_PERIOD,
  STATISTICS_PERIODS,
  type StatisticsInsightsResponse,
  type StatisticsPeriodDays,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { useMemo, useRef, type ReactElement } from "react";
import { useStatisticsInsights } from "../../data";
import {
  EmptySurface,
  OverlayChart,
  PageHeader,
  SegmentedControl,
  useElementWidth,
  useTheme,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import {
  CHART_NOTE,
  CHART_TITLE,
  EMPTY_CHART,
  FEWEST_SERIES,
  LOAD_FAILURE,
  PAGE_TITLE,
  SECTION_NAME,
  chartSummary,
  chosenViews,
  daysOf,
  firstSeriesOf,
  insightsSpanAt,
  noDataMessage,
  periodOf,
  sentenceViews,
} from "./insights-view";
import styles from "./insights.module.css";
import { InsightsColumns, type InsightsLayout } from "./InsightsColumns";
import { InsightSentences } from "./InsightSentences";
import { InsightsWaiting } from "./InsightsWaiting";
import { LinksPanel } from "./LinksPanel";
import { SeriesPicker } from "./SeriesPicker";
import { WeekdayAverages } from "./WeekdayAverages";

export interface InsightsPageProps {
  days: StatisticsPeriodDays;
  series: readonly StatisticsSeriesKey[] | null;
  onDays: (days: StatisticsPeriodDays) => void;
  onSeries: (series: readonly StatisticsSeriesKey[]) => void;
}

const PERIOD_OPTIONS = STATISTICS_PERIODS.map((days) => ({
  value: String(days),
  label: `${String(days)} days`,
}));

interface ContentProps extends Pick<InsightsPageProps, "onDays" | "onSeries"> {
  answer: StatisticsInsightsResponse;
  asked: readonly StatisticsSeriesKey[] | null;
  layout: InsightsLayout;
  refreshing: boolean;
}

function Content({
  answer,
  asked,
  layout,
  refreshing,
  onDays,
  onSeries,
}: ContentProps): ReactElement {
  const chart = useRef<HTMLElement>(null);
  const chosen = useMemo(() => asked ?? firstSeriesOf(answer), [asked, answer]);
  const views = useMemo(() => chosenViews(answer, chosen), [answer, chosen]);
  const days = useMemo(() => daysOf(answer), [answer]);

  if (answer.readiness.state === "noData") {
    return <EmptySurface message={noDataMessage(answer.days)} size="lg" />;
  }
  return (
    <div
      className={styles["content"]}
      data-state={answer.readiness.state}
      data-refreshing={refreshing}
      aria-busy={refreshing}
    >
      <InsightSentences sentences={sentenceViews(answer)} />
      <InsightsColumns
        layout={layout}
        rail={
          <LinksPanel
            answer={answer}
            chosen={chosen}
            onSelect={(series) => {
              onSeries(series);
              if (layout.span === "stacked") {
                chart.current?.scrollIntoView({ block: "start" });
              }
            }}
            onShowLongerPeriod={() => {
              onDays(STATISTICS_DEFAULT_PERIOD);
            }}
          />
        }
      >
        <section
          ref={chart}
          className={styles["block"]}
          aria-label={CHART_TITLE}
        >
          <h2 className={styles["heading"]}>{CHART_TITLE}</h2>
          <SeriesPicker views={views} onChoose={onSeries} />
          <OverlayChart
            title={CHART_TITLE}
            summary={chartSummary(views, answer)}
            emptyMessage={EMPTY_CHART}
            series={views}
            days={days}
          />
          <p className={styles["quiet"]}>{CHART_NOTE}</p>
        </section>
        <WeekdayAverages views={views} columns={layout.columns} />
      </InsightsColumns>
    </div>
  );
}

export function InsightsPage({
  days,
  series,
  onDays,
  onSeries,
}: InsightsPageProps): ReactElement {
  const query = useStatisticsInsights(days);
  const [page, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  const layout: InsightsLayout = {
    span: insightsSpanAt(width, sizesPx),
    columns: width > 0 && width < sizesPx.insightsTwoColumns ? "one" : "two",
  };
  return (
    <div ref={page} className={styles["page"]} data-columns={layout.columns}>
      <PageHeader
        title={PAGE_TITLE}
        actions={
          <SegmentedControl
            label="Period"
            options={PERIOD_OPTIONS}
            value={String(days)}
            onChange={(chosen) => {
              onDays(periodOf(chosen));
            }}
          />
        }
      >
        <span className={styles["quiet"]}>{SECTION_NAME}</span>
      </PageHeader>
      <LoadFailure queries={[query]} message={LOAD_FAILURE} />
      {query.data !== undefined && (
        <Content
          answer={query.data}
          asked={series}
          layout={layout}
          refreshing={query.isPlaceholderData}
          onDays={onDays}
          onSeries={onSeries}
        />
      )}
      {query.isPending && (
        <InsightsWaiting
          layout={layout}
          seriesCount={series?.length ?? FEWEST_SERIES}
        />
      )}
    </div>
  );
}
