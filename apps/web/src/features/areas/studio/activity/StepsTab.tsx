import { useMemo, type ReactElement } from "react";
import { studioTabsSizesPx } from "../../../../style";
import {
  BoardRow,
  CounterFigure,
  DayLine,
  DayMatrix,
  KeyFigure,
  KeyFigures,
  RoundedBars,
  SquareBar,
  StudioBoard,
  areaMarkOf,
  useWording,
} from "../../../../ui";
import type { ActivityTabData } from "./activity-tabs";
import {
  STEP_REFERENCE,
  STEP_SEGMENT,
  STEP_SEGMENTS,
  stepsCounterOf,
  stepsFiguresOf,
  stepsLineOf,
  stepsMatrixOf,
  stepsTextOf,
  weekdayStepsOf,
} from "./steps-view";

export function StepsTab({ data }: { data: ActivityTabData }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioActivityTabs;
  const counter = stepsCounterOf(data, wording);
  const matrix = useMemo(() => stepsMatrixOf(data, wording), [data, wording]);
  const line = useMemo(() => stepsLineOf(data, wording), [data, wording]);
  const weekdays = weekdayStepsOf(data, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.steps.today}
          slots={[{ value: counter.value, unit: counter.unit }]}
          info={{
            label: words.steps.referenceInfo,
            text: words.steps.referenceText(
              stepsTextOf(STEP_REFERENCE, wording),
              stepsTextOf(STEP_SEGMENT, wording),
            ),
          }}
          toned={counter.toned}
          {...(counter.line === null ? {} : { line: counter.line })}
        >
          <SquareBar
            value={counter.segmentsValue}
            step={STEP_SEGMENT}
            squares={STEP_SEGMENTS}
            mark={areaMarkOf(4)}
            reading={counter.reading}
            size="large"
          />
        </CounterFigure>
        <DayMatrix
          {...matrix}
          inTabs
          revealed={{
            figures: [],
            spoken: [],
            infoLabel: words.matrix.infoLabel,
          }}
          emptyMessage={words.matrix.noDays}
        />
        <KeyFigures rising>
          {stepsFiguresOf(data, wording).map((figure) => (
            <KeyFigure key={figure.label} {...figure} />
          ))}
        </KeyFigures>
      </BoardRow>
      <BoardRow layout="wide-first">
        <DayLine
          title={words.steps.perDay}
          summary={line.summary}
          points={line.points}
          scale={line.scale}
          replayKey={data.today}
          emptyMessage={words.steps.noPerDay}
          empty={line.empty}
          info={{ label: words.steps.perDayInfo, text: words.steps.perDayText }}
        />
        <RoundedBars
          title={words.steps.byWeekday}
          summary={weekdays.summary}
          bars={weekdays.empty ? [] : weekdays.bars}
          scaleTop={weekdays.scaleTop}
          replayKey={data.today}
          plotHeight={studioTabsSizesPx.garminBarsPlot}
          slotRoom={studioTabsSizesPx.thousandsBarRoom}
          emptyMessage={words.steps.noWeekday}
          info={{
            label: words.steps.byWeekdayInfo,
            text: words.steps.byWeekdayText,
          }}
        />
      </BoardRow>
    </StudioBoard>
  );
}
