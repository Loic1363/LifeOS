import type {
  StatisticsInsightsResponse,
  StatisticsSeriesKey,
} from "@lifeos/contracts";
import { useMemo, useRef, type ReactElement } from "react";
import { useStatisticsInsights } from "../../data";
import { EmptySurface, OverlayChart, useTheme, useWording } from "../../ui";
import {
  FEWEST_SERIES,
  chartSummary,
  chosenViews,
  daysOf,
  firstSeriesOf,
  insightsSpanAt,
  noDataMessage,
  sentenceViews,
} from "./insights-view";
import styles from "./insights.module.css";
import { InsightsColumns, type InsightsLayout } from "./InsightsColumns";
import {
  InsightsPeriodFrame,
  type InsightsNavigation,
} from "./InsightsPeriodFrame";
import { InsightSentences } from "./InsightSentences";
import { InsightsWaiting } from "./InsightsWaiting";
import { LinksPanel } from "./LinksPanel";
import { SeriesPicker } from "./SeriesPicker";
import { WeekdayAverages } from "./WeekdayAverages";

export interface InsightsPageProps extends InsightsNavigation {
  series: readonly StatisticsSeriesKey[] | null;
  onSeries: (series: readonly StatisticsSeriesKey[]) => void;
}

interface ContentProps extends Pick<InsightsPageProps, "onAsked" | "onSeries"> {
  answer: StatisticsInsightsResponse;
  chosenSeries: readonly StatisticsSeriesKey[] | null;
  layout: InsightsLayout;
  refreshing: boolean;
}

function Content({
  answer,
  chosenSeries,
  layout,
  refreshing,
  onAsked,
  onSeries,
}: ContentProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics.overview;
  const chart = useRef<HTMLElement>(null);
  const chosen = useMemo(
    () => chosenSeries ?? firstSeriesOf(answer),
    [chosenSeries, answer],
  );
  const views = useMemo(
    () => chosenViews(answer, chosen, wording),
    [answer, chosen, wording],
  );
  const days = useMemo(() => daysOf(answer), [answer]);

  if (answer.readiness.state === "noData") {
    return <EmptySurface message={noDataMessage(answer, wording)} size="lg" />;
  }
  return (
    <div
      className={styles["content"]}
      data-state={answer.readiness.state}
      data-refreshing={refreshing}
      aria-busy={refreshing}
    >
      <InsightSentences sentences={sentenceViews(answer, wording)} />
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
              onAsked(null);
            }}
          />
        }
      >
        <section
          ref={chart}
          className={styles["block"]}
          aria-label={words.chart}
        >
          <h2 className={styles["heading"]}>{words.chart}</h2>
          <SeriesPicker views={views} onChoose={onSeries} />
          <OverlayChart
            title={words.chart}
            summary={chartSummary(views, answer, wording)}
            emptyMessage={words.emptyChart}
            series={views}
            days={days}
          />
          <p className={styles["quiet"]}>{words.chartNote}</p>
        </section>
        <WeekdayAverages views={views} columns={layout.columns} />
      </InsightsColumns>
    </div>
  );
}

export function InsightsPage({
  asked,
  series,
  onAsked,
  onTab,
  onSeries,
}: InsightsPageProps): ReactElement {
  const wording = useWording();
  const query = useStatisticsInsights(asked, wording.language);
  const { sizesPx } = useTheme().scale;
  return (
    <InsightsPeriodFrame
      tab="overview"
      query={query}
      asked={asked}
      onAsked={onAsked}
      onTab={onTab}
    >
      {(width) => {
        const layout: InsightsLayout = {
          span: insightsSpanAt(width, sizesPx),
          columns:
            width > 0 && width < sizesPx.insightsTwoColumns ? "one" : "two",
        };
        return (
          <>
            {query.data !== undefined && (
              <Content
                answer={query.data}
                chosenSeries={series}
                layout={layout}
                refreshing={query.isPlaceholderData}
                onAsked={onAsked}
                onSeries={onSeries}
              />
            )}
            {query.isPending && (
              <InsightsWaiting
                layout={layout}
                seriesCount={series?.length ?? FEWEST_SERIES}
              />
            )}
          </>
        );
      }}
    </InsightsPeriodFrame>
  );
}
