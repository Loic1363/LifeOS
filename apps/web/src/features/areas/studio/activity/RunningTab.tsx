import type { ReactElement } from "react";
import { studioTabsSizesPx } from "../../../../style";
import {
  BoardRow,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  PointsMeter,
  RoundedBars,
  RunList,
  SquareBar,
  StudioBlock,
  StudioBoard,
  areaMarkOf,
  useWording,
} from "../../../../ui";
import type { ActivityTabData } from "./activity-tabs";
import {
  GOAL_SEGMENTS,
  LEAST_RUNNING_WEEKS,
  latestRunsOf,
  runningCounterOf,
  runningFiguresOf,
  runningScoreOf,
  runningWeekBarsOf,
} from "./running-view";

export function RunningTab({ data }: { data: ActivityTabData }): ReactElement {
  const wording = useWording();
  const { formats } = wording;
  const words = wording.messages.studioActivityTabs.running;
  const counter = runningCounterOf(data, wording);
  const weeks = runningWeekBarsOf(data, wording);
  const score = runningScoreOf(data, wording);
  const goalText =
    counter.goal === null ? null : formats.formatKilometres(counter.goal);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.thisWeek}
          slots={[{ value: counter.value, unit: counter.unit }]}
          info={
            counter.goal === null
              ? { label: words.noGoalInfo, text: words.noGoalText }
              : { label: words.goalInfo, text: words.goalText }
          }
          lines={counter.lines}
        >
          {counter.goal !== null && (
            <SquareBar
              value={counter.segmentsValue}
              step={counter.goal / GOAL_SEGMENTS}
              squares={GOAL_SEGMENTS}
              mark={areaMarkOf(4)}
              reading={counter.reading}
              size="large"
            />
          )}
        </CounterFigure>
        <RoundedBars
          title={words.perWeek}
          summary={weeks.summary}
          bars={weeks.empty ? [] : weeks.bars}
          scaleTop={weeks.scaleTop}
          goal={
            counter.goal === null || goalText === null
              ? undefined
              : {
                  value: counter.goal,
                  label: formats.kilometresParts(counter.goal).value,
                }
          }
          replayKey={data.today}
          emptyMessage={words.noWeeks}
          info={{ label: words.perWeekInfo, text: words.perWeekText(goalText) }}
          fitLeast={LEAST_RUNNING_WEEKS}
          slotRoom={studioTabsSizesPx.pointsBarRoom}
          plotHeight={studioTabsSizesPx.garminBarsPlot}
          emptyAsStub
        />
        <KeyFigures rising>
          {runningFiguresOf(data, wording).map((figure) => (
            <KeyFigure key={figure.label} {...figure} />
          ))}
        </KeyFigures>
      </BoardRow>
      <BoardRow layout="wide-first">
        <RunList
          title={words.latest}
          runs={latestRunsOf(data, wording)}
          emptyMessage={words.noRun}
          info={{ label: words.latestInfo, text: words.latestText }}
        />
        <StudioBlock title={words.score}>
          <KeyFigures rising>
            <KeyFigure {...score.criterion} />
          </KeyFigures>
          {score.share !== null && (
            <PointsMeter
              share={score.share}
              reading={score.reading}
              mark={areaMarkOf(4)}
            />
          )}
          <KeyFigures rising>
            <KeyFigure {...score.heartRate} />
          </KeyFigures>
        </StudioBlock>
      </BoardRow>
    </StudioBoard>
  );
}
