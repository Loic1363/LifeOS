import { useMemo, type ReactElement } from "react";
import {
  BoardRow,
  ComparedBars,
  CounterFigure,
  DayMatrix,
  KeyFigure,
  KeyFigures,
  PointsMeter,
  RangeColumns,
  StudioBoard,
  areaMarkOf,
  useWording,
} from "../../../../ui";
import {
  BATTERY_MAXIMUM,
  afterRunOf,
  batteryCounterOf,
  batteryFiguresOf,
  batteryMatrixOf,
  batteryRangesOf,
} from "./body-battery-view";
import type { HeartTabData } from "./heart-tabs";

const BATTERY_SCALE = { low: 0, high: BATTERY_MAXIMUM } as const;
const BATTERY_TICKS = [0, 50, 100].map((value) => ({
  value,
  label: String(value),
}));

export function BodyBatteryTab({ data }: { data: HeartTabData }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioHeartTabs.bodyBattery;
  const matrixWords = wording.messages.studioHeartTabs.matrix;
  const counter = batteryCounterOf(data, wording);
  const ranges = batteryRangesOf(data, wording);
  const matrix = useMemo(() => batteryMatrixOf(data, wording), [data, wording]);
  const afterRun = afterRunOf(data, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.todayHigh}
          slots={[{ value: counter.value, unit: "" }]}
          info={{ label: words.info, text: words.infoText }}
          line={counter.line}
        >
          {counter.share !== null && (
            <PointsMeter
              share={counter.share}
              reading={counter.reading}
              mark={areaMarkOf(4)}
            />
          )}
        </CounterFigure>
        <RangeColumns
          title={words.ranges}
          summary={ranges.summary}
          columns={ranges.columns}
          scale={BATTERY_SCALE}
          ticks={BATTERY_TICKS}
          replayKey={data.today}
          emptyMessage={words.noRanges}
          empty={ranges.empty}
          info={{ label: words.rangesInfo, text: words.rangesText }}
        />
        <KeyFigures rising>
          {batteryFiguresOf(data, wording).map((figure) => (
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
            infoLabel: matrixWords.infoLabel,
          }}
          emptyMessage={matrixWords.noDays}
        />
        <ComparedBars
          title={words.afterRun}
          summary={afterRun.summary}
          bars={afterRun.bars}
          info={{ label: words.afterRunInfo, text: words.afterRunText }}
          emptyMessage={afterRun.empty ? words.notEnough : undefined}
        />
      </BoardRow>
    </StudioBoard>
  );
}
