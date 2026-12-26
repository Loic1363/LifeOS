import { useMemo, type ReactElement } from "react";
import {
  BoardRow,
  ComparedBars,
  CounterFigure,
  DayMatrix,
  KeyFigure,
  KeyFigures,
  LevelStacks,
  SquareBar,
  StudioBoard,
  areaMarkOf,
  useWording,
} from "../../../../ui";
import { STRESS_LEVELS } from "../garmin-tabs/garmin-tab-days";
import type { HeartTabData } from "./heart-tabs";
import {
  stressCounterOf,
  stressFiguresOf,
  stressLevelsOf,
  stressMatrixOf,
  stressStacksOf,
  weekdayStressOf,
} from "./stress-view";

const DAYS_OF_A_WEEK = 7;

export function StressTab({ data }: { data: HeartTabData }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioHeartTabs;
  const counter = stressCounterOf(data, wording);
  const stacks = stressStacksOf(data, wording);
  const matrix = useMemo(() => stressMatrixOf(data, wording), [data, wording]);
  const weekdays = weekdayStressOf(data, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.stress.yesterday}
          slots={[{ value: counter.value, unit: words.stress.ofHundred }]}
          info={{ label: words.stress.info, text: words.stress.infoText }}
          toned={counter.toned}
          {...(counter.line === null ? {} : { line: counter.line })}
        >
          <SquareBar
            value={0}
            step={1}
            squares={STRESS_LEVELS.length}
            mark={areaMarkOf(4)}
            reading={counter.reading}
            size="large"
            lit={counter.levelIndex ?? undefined}
          />
        </CounterFigure>
        <LevelStacks
          title={words.stress.perWeek}
          summary={stacks.summary}
          stacks={stacks.stacks}
          levels={stressLevelsOf(wording)}
          scaleTop={DAYS_OF_A_WEEK}
          replayKey={data.today}
          emptyMessage={words.stress.noWeeks}
          empty={stacks.empty}
          info={{
            label: words.stress.perWeekInfo,
            text: words.stress.perWeekText,
          }}
        />
        <KeyFigures rising>
          {stressFiguresOf(data, wording).map((figure) => (
            <KeyFigure key={figure.label} {...figure} />
          ))}
        </KeyFigures>
      </BoardRow>
      <BoardRow layout="wide-first">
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
        <ComparedBars
          title={words.stress.weekdays}
          summary={weekdays.summary}
          bars={weekdays.bars}
          info={{
            label: words.stress.weekdaysInfo,
            text: words.stress.weekdaysText,
          }}
          emptyMessage={weekdays.empty ? words.stress.noWeekdays : undefined}
        />
      </BoardRow>
    </StudioBoard>
  );
}
