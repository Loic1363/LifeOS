import { useMemo, type ReactElement } from "react";
import {
  BoardRow,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  SquareBar,
  StudioBoard,
  useWording,
  WeightLine,
  WeightLines,
} from "../../../../ui";
import {
  averageFigureOf,
  durationFiguresOf,
  missedThisWeek,
} from "./duration-figures";
import { SECONDS_PER_HOUR } from "./night-values";
import { SleepColumns, SleepMatrix } from "./SleepCharts";
import { hoursPerNightChart } from "./sleep-columns";
import { sleepMatrixOf } from "./sleep-matrices";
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

export function DurationTab({ data }: { data: SleepTabData }): ReactElement {
  const wording = useWording();
  const { nights, history, today, averages, goals } = data;
  const average = averageFigureOf(nights, goals.nightlySleepMinutes, wording);
  const matrix = useMemo(
    () => sleepMatrixOf("hours", history, goals.bedtime, NO_DETAILS, wording),
    [history, goals.bedtime, wording],
  );
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={average.title}
          slots={average.slots}
          chips={average.chips}
        />
        <SleepMatrix figures={matrix} />
        <KeyFigures>
          {durationFiguresOf(nights, averages.asleep, wording).map((figure) => (
            <KeyFigure key={figure.label} {...figure} />
          ))}
        </KeyFigures>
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
