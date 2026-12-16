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
} from "../../ui";
import {
  BOARD_TITLE,
  NO_SERIES_SELECTED,
  NO_VALUE_SELECTED,
  PRESETS_LABEL,
  boardSeries,
  legendNote,
} from "./all-series-view";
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

const PRESET_OPTIONS = SERIES_PRESETS.map(({ key, label }) => ({
  value: key,
  label,
}));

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
  const cursor = useDayCursor();
  const forward = useBroughtSeries();
  const series = useMemo(
    () => (answer === undefined ? null : boardSeries(answer)),
    [answer],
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
      note={legendNote(asked, answer)}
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
      <section className={styles["board"]} aria-label={BOARD_TITLE}>
        <div className={styles["head"]}>
          <h2 className={styles["title"]}>{BOARD_TITLE}</h2>
          <ChipGroup
            label={PRESETS_LABEL}
            options={PRESET_OPTIONS}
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
            title={BOARD_TITLE}
            summary={chartSummary(shown, answer)}
            emptyMessage={
              selected.length === 0 ? NO_SERIES_SELECTED : NO_VALUE_SELECTED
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
  const query = useStatisticsInsights(asked);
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
          return <EmptySurface message={noDataMessage(data)} size="lg" />;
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
