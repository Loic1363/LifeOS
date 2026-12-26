import { useMemo, type ReactElement } from "react";
import {
  BoardRow,
  CounterFigure,
  DayLine,
  DayMatrix,
  KeyFigure,
  KeyFigures,
  RoundedBars,
  StudioBoard,
  useWording,
} from "../../../../ui";
import type { HeartTabData } from "./heart-tabs";
import {
  restingCounterOf,
  restingFiguresOf,
  restingLineOf,
  restingMatrixOf,
  restingWeeksOf,
} from "./resting-view";

export function RestingTab({ data }: { data: HeartTabData }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioHeartTabs;
  const counter = restingCounterOf(data, wording);
  const line = useMemo(() => restingLineOf(data, wording), [data, wording]);
  const matrix = useMemo(() => restingMatrixOf(data, wording), [data, wording]);
  const weeks = restingWeeksOf(data, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.resting.latest}
          slots={[{ value: counter.value, unit: words.tabUnits.bpm }]}
          info={{ label: words.resting.info, text: words.resting.infoText }}
          toned={counter.toned}
          {...(counter.line === null ? {} : { line: counter.line })}
        />
        <DayLine
          title={words.resting.days}
          summary={line.summary}
          points={line.points}
          scale={line.scale}
          replayKey={data.today}
          emptyMessage={words.resting.noLine}
          empty={line.empty}
          info={{ label: words.resting.lineInfo, text: words.resting.lineText }}
          filled
        />
        <KeyFigures rising>
          {restingFiguresOf(data, wording).map((figure) => (
            <KeyFigure key={figure.label} {...figure} />
          ))}
        </KeyFigures>
      </BoardRow>
      <BoardRow layout="wide-first" alignPlots packed>
        <DayMatrix
          {...matrix}
          inTabs
          revealed={{
            figures: [],
            spoken: [],
            infoLabel: words.matrix.infoLabel,
            note: words.resting.matrixText,
          }}
          emptyMessage={words.matrix.noDays}
        />
        <RoundedBars
          title={words.resting.weekly}
          summary={weeks.summary}
          bars={weeks.empty ? [] : weeks.bars}
          scaleTop={weeks.scaleTop}
          replayKey={data.today}
          emptyMessage={words.resting.noWeekly}
          info={{
            label: words.resting.weeklyInfo,
            text: words.resting.weeklyText,
          }}
        />
      </BoardRow>
    </StudioBoard>
  );
}
