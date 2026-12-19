import type { StatisticsInsightsResponse } from "@lifeos/contracts";
import { useMemo, type ReactElement } from "react";
import { useStatisticsInsights } from "../../data";
import {
  BoardChart,
  ChipGroup,
  EmptySurface,
  useDayCursor,
  useTheme,
  type BoardSpan,
  useWording,
} from "../../ui";
import { boardSeries, legendNote } from "./all-series-view";
import styles from "./all-series.module.css";
import type { AskedPeriod } from "./insights-period";
import {
  InsightsPeriodFrame,
  type InsightsNavigation,
} from "./InsightsPeriodFrame";
import { chartSummary, daysOf, noDataMessage } from "./insights-view";
import { SeriesLegend } from "./SeriesLegend";
import { SeriesRows } from "./SeriesRows";
import {
  SERIES_PRESETS,
  presetOf,
  presetSeries,
  type SeriesSelection,
} from "./series-selection";
import { useBroughtSeries } from "./use-brought-series";

export interface AllSeriesPageProps extends InsightsNavigation {
  selected: SeriesSelection;
  onSelect: (selected: SeriesSelection) => void;
}

interface ContentProps extends Pick<
  AllSeriesPageProps,
  "selected" | "onSelect"
> {
  answer: StatisticsInsightsResponse | undefined;
  asked: AskedPeriod;
  span: BoardSpan;
  refreshing: boolean;
}

function Content({
  answer,
  asked,
  span,
  refreshing,
  selected,
  onSelect,
}: ContentProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics.board;
  const cursor = useDayCursor();
  const forward = useBroughtSeries();
  const series = useMemo(
    () => (answer === undefined ? null : boardSeries(answer, wording)),
    [answer, wording],
  );
  const days = useMemo(
    () => (answer === undefined ? [] : daysOf(answer)),
    [answer],
  );
  const selection = selected.join();
  const shown = useMemo(
    () =>
      (series ?? []).filter(({ key }) => selection.split(",").includes(key)),
    [series, selection],
  );
  const legend = (
    <SeriesLegend
      selected={selected}
      forward={forward}
      note={legendNote(asked, answer, wording)}
      onSelect={onSelect}
    />
  );
  return (
    <div
      className={styles["content"]}
      data-state={answer?.readiness.state ?? "loading"}
      data-refreshing={refreshing}
      aria-busy={refreshing || answer === undefined}
    >
      <section className={styles["board"]} aria-label={words.title}>
        <div className={styles["head"]}>
          <h2 className={styles["title"]}>{words.title}</h2>
          <ChipGroup
            label={words.presets}
            options={SERIES_PRESETS.map(({ key }) => ({
              value: key,
              label: words.presetNames[key],
            }))}
            value={presetOf(selected)}
            onChange={(preset) => {
              onSelect(presetSeries(preset));
            }}
          />
        </div>
        {span === "regular" && legend}
        {answer === undefined ? (
          <div className={styles["waitingBoard"]} data-span={span} />
        ) : (
          <BoardChart
            title={words.title}
            summary={chartSummary(shown, answer, wording)}
            emptyMessage={
              selected.length === 0
                ? words.noSeriesSelected
                : words.noValueSelected
            }
            series={shown}
            days={days}
            cursor={cursor}
            brought={forward.brought}
            span={span}
          />
        )}
        {span === "narrow" && legend}
      </section>
      <SeriesRows series={series} days={days} cursor={cursor} />
    </div>
  );
}

export function AllSeriesPage({
  asked,
  onAsked,
  onTab,
  selected,
  onSelect,
}: AllSeriesPageProps): ReactElement {
  const wording = useWording();
  const query = useStatisticsInsights(asked, wording.language);
  const { sizesPx } = useTheme().scale;
  const { data } = query;
  return (
    <InsightsPeriodFrame
      tab="allSeries"
      query={query}
      asked={asked}
      onAsked={onAsked}
      onTab={onTab}
    >
      {(width) => {
        if (data?.readiness.state === "noData") {
          return (
            <EmptySurface message={noDataMessage(data, wording)} size="lg" />
          );
        }
        return (
          (data !== undefined || query.isPending) && (
            <Content
              answer={data}
              asked={asked}
              span={
                width > 0 && width < sizesPx.insightsTwoColumns
                  ? "narrow"
                  : "regular"
              }
              refreshing={query.isPlaceholderData}
              selected={selected}
              onSelect={onSelect}
            />
          )
        );
      }}
    </InsightsPeriodFrame>
  );
}
