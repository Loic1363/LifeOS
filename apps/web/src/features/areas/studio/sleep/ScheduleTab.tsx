import { useMemo, type ReactElement } from "react";
import {
  BoardRow,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  MarkLegend,
  NightRanges,
  StudioBoard,
  useWording,
  WeightLines,
  type LegendEntry,
} from "../../../../ui";
import {
  asleepFigureOf,
  nightRangesOf,
  scheduleFiguresOf,
} from "./schedule-figures";
import { SleepColumns, SleepMatrix } from "./SleepCharts";
import {
  asleepPerNightChart,
  lateNightsChart,
  NIGHTS_OF_COLUMNS,
} from "./sleep-columns";
import { sleepMatrixOf } from "./sleep-matrices";
import type { SleepTabData } from "./sleep-tabs";

const NO_DETAILS: ReadonlyMap<string, string> = new Map();

export function ScheduleTab({ data }: { data: SleepTabData }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSleepTabs;
  const { nights, history, chosen, today, goals } = data;
  const { bedtime } = goals;
  const asleep = asleepFigureOf(nights, chosen, wording);
  const ranges = nightRangesOf(nights, chosen, today, bedtime, wording);
  const title = words.schedule.bedToWake(
    Math.min(NIGHTS_OF_COLUMNS, nights.length),
  );
  const legend: readonly LegendEntry[] = [
    { marks: ["asleep"], label: words.schedule.asleep },
    ...(bedtime === null
      ? []
      : [{ marks: ["late"] as const, label: words.schedule.after(bedtime) }]),
  ];
  const matrix = useMemo(
    () => sleepMatrixOf("bedtime", history, bedtime, NO_DETAILS, wording),
    [history, bedtime, wording],
  );
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={
            chosen === today
              ? words.schedule.asleepLastNight
              : words.schedule.asleepThatNight
          }
          slots={asleep.slots}
          chips={asleep.chips}
          line={asleep.line}
        />
        <NightRanges
          title={title}
          summary={words.summaries.nights(ranges.length)}
          nights={ranges}
          withoutSpan={words.noTimes}
          aside={<MarkLegend label={title} entries={legend} inOneRow />}
        />
        <KeyFigures>
          {scheduleFiguresOf(nights, history, wording).map((figure) => (
            <KeyFigure key={figure.label} {...figure} />
          ))}
        </KeyFigures>
      </BoardRow>
      <BoardRow layout="thirds">
        <SleepMatrix figures={matrix} />
        <SleepColumns
          chart={asleepPerNightChart(nights, chosen, bedtime, wording)}
        />
        {bedtime === null ? (
          <WeightLines
            title={words.schedule.latePerWeek}
            note={words.schedule.noGoal}
          >
            {null}
          </WeightLines>
        ) : (
          <SleepColumns
            chart={lateNightsChart(history, today, bedtime, wording)}
          />
        )}
      </BoardRow>
    </StudioBoard>
  );
}
