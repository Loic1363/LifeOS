import { useMemo, type ReactElement } from "react";
import {
  BoardRow,
  CounterFigure,
  NightStrip,
  RecordFigures,
  SquareBar,
  StudioBoard,
  useWording,
  WeightLine,
  WeightLines,
} from "../../../../ui";
import {
  averageFigureOf,
  hoursHeaderOf,
  missedThisWeek,
  nightStripOf,
  recordsFigureOf,
} from "./duration-figures";
import { MARKER_PRIORITY, nightMarksOf } from "./night-marks";
import { SECONDS_PER_HOUR } from "./night-values";
import { SleepColumns, SleepMatrix } from "./SleepCharts";
import { hoursPerNightChart } from "./sleep-columns";
import { hoursKeyOf, sleepMatrixOf } from "./sleep-matrices";
import type { SleepTabData } from "./sleep-tabs";

const NO_DETAILS: ReadonlyMap<string, string> = new Map();

function MissedThisWeek({ data }: { data: SleepTabData }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSleepTabs.duration;
  const missed = missedThisWeek(
    data.history,
    data.today,
    data.goals.nightlySleepMinutes,
    wording,
  );
  if (missed.seconds === null) {
    return (
      <WeightLines title={words.missed} note={words.noTarget}>
        {null}
      </WeightLines>
    );
  }
  const squares = Math.ceil(missed.seconds / SECONDS_PER_HOUR);
  return (
    <WeightLines title={words.missed}>
      <WeightLine value={missed.text} words={words.underTarget}>
        {squares > 0 && (
          <SquareBar
            value={missed.seconds}
            step={SECONDS_PER_HOUR}
            squares={squares}
            mark="sleep-four"
            reading={words.missedReading(missed.text)}
            size="small"
          />
        )}
      </WeightLine>
    </WeightLines>
  );
}

function HoursEveryNight({ data }: { data: SleepTabData }): ReactElement {
  const wording = useWording();
  const { history, nights, averages, goals, dayMarks } = data;
  const words = wording.messages.studioSleepTabs.lastNight;
  const header = hoursHeaderOf(nights, averages.asleep, wording);
  const figures = useMemo(() => {
    const marks = nightMarksOf(
      history.map(({ date }) => date),
      dayMarks,
      wording,
    );
    const matrix = sleepMatrixOf(
      "hours",
      history,
      goals.bedtime,
      NO_DETAILS,
      wording,
      marks,
    );
    return {
      ...matrix,
      legend:
        matrix.legend === undefined
          ? undefined
          : { ...matrix.legend, entries: hoursKeyOf(wording) },
    };
  }, [history, goals.bedtime, dayMarks, wording]);
  return (
    <SleepMatrix
      figures={figures}
      loupe
      revealed={{
        figures: header.figures,
        spoken: header.spoken,
        infoLabel: words.header.info,
        markers: MARKER_PRIORITY.map((marker) => ({
          marker,
          label: words.key.markers[marker],
        })),
      }}
    />
  );
}

export function DurationTab({ data }: { data: SleepTabData }): ReactElement {
  const wording = useWording();
  const { nights, today, averages, goals } = data;
  const average = averageFigureOf(nights, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure title={average.title} slots={average.slots}>
          <NightStrip
            {...nightStripOf(nights, goals.nightlySleepMinutes, wording)}
          />
        </CounterFigure>
        <HoursEveryNight data={data} />
        <RecordFigures {...recordsFigureOf(nights, averages.asleep, wording)} />
      </BoardRow>
      <BoardRow layout="wide-first">
        <SleepColumns
          chart={hoursPerNightChart(
            nights,
            today,
            goals.nightlySleepMinutes,
            wording,
          )}
        />
        <MissedThisWeek data={data} />
      </BoardRow>
    </StudioBoard>
  );
}
