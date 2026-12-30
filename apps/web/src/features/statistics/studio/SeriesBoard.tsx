import type { StatisticsInsightsResponse } from "@lifeos/contracts";
import { useMemo, type ReactElement, type Ref } from "react";
import {
  BoardChart,
  ChipGroup,
  useDayCursor,
  useWording,
  type BoardSpan,
} from "../../../ui";
import { boardSeries, legendNote } from "../all-series-view";
import type { AskedPeriod } from "../insights-period";
import {
  chartSummary,
  chosenViews,
  daysOf,
  sentenceViews,
  type SentenceView,
} from "../insights-view";
import { SeriesLegend } from "../SeriesLegend";
import { SeriesRows } from "../SeriesRows";
import { SERIES_IN_ORDER } from "../series-catalogue";
import {
  SERIES_PRESETS,
  presetOf,
  presetSeries,
  type SeriesSelection,
} from "../series-selection";
import { useBroughtSeries } from "../use-brought-series";
import styles from "./overview.module.css";
import { MOST_WEEKDAY_SERIES, WeekdayBars } from "./WeekdayBars";

function Sentences({
  sentences,
  span,
}: {
  sentences: readonly SentenceView[];
  span: BoardSpan;
}): ReactElement {
  return (
    <div
      className={styles["sentences"]}
      data-span={span === "narrow" ? "stacked" : "split"}
    >
      {sentences.map(({ title, text, said }) => (
        <section key={title} className={styles["said"]} aria-label={title}>
          <h2 className={styles["quiet"]}>{title}</h2>
          <p className={styles["saidText"]} data-said={said}>
            {text}
          </p>
        </section>
      ))}
    </div>
  );
}

export interface SeriesBoardProps {
  answer: StatisticsInsightsResponse;
  asked: AskedPeriod;
  span: BoardSpan;
  selected: SeriesSelection;
  onSelect: (selected: SeriesSelection) => void;
  boardRef: Ref<HTMLElement>;
}

export function SeriesBoard({
  answer,
  asked,
  span,
  selected,
  onSelect,
  boardRef,
}: SeriesBoardProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics.board;
  const cursor = useDayCursor();
  const forward = useBroughtSeries();
  const series = useMemo(() => boardSeries(answer, wording), [answer, wording]);
  const days = useMemo(() => daysOf(answer), [answer]);
  const selection = selected.join();
  const shown = useMemo(
    () => series.filter(({ key }) => selection.split(",").includes(key)),
    [series, selection],
  );
  const weekViews = useMemo(
    () =>
      chosenViews(
        answer,
        SERIES_IN_ORDER.filter((key) =>
          selection.split(",").includes(key),
        ).slice(0, MOST_WEEKDAY_SERIES),
        wording,
      ),
    [answer, selection, wording],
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
    <div className={styles["lower"]} data-part="series-board">
      <Sentences sentences={sentenceViews(answer, wording)} span={span} />
      <section
        ref={boardRef}
        className={styles["board"]}
        aria-label={words.title}
        tabIndex={-1}
      >
        <div className={styles["boardHead"]}>
          <h2 className={styles["heading"]}>{words.title}</h2>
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
        {span === "narrow" && legend}
      </section>
      {weekViews.length > 0 && (
        <WeekdayBars views={weekViews} selected={selected.length} />
      )}
      <SeriesRows series={series} days={days} cursor={cursor} />
    </div>
  );
}
