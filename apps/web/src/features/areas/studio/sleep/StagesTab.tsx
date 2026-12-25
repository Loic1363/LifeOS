import { useMemo, type ReactElement } from "react";
import {
  BoardRow,
  StageColumns,
  StageLegend,
  StageRing,
  StageRows,
  StudioBoard,
  useWording,
} from "../../../../ui";
import { STAGES } from "../sleep-figures";
import { SleepColumns, SleepMatrix } from "./SleepCharts";
import { NIGHTS_OF_COLUMNS, stagePerNightChart } from "./sleep-columns";
import { sleepMatrixOf } from "./sleep-matrices";
import type { SleepTabData } from "./sleep-tabs";
import { ringOf, stageColumnsOf, stageRowsOf } from "./stage-figures";

const NO_DETAILS: ReadonlyMap<string, string> = new Map();

export function StagesTab({ data }: { data: SleepTabData }): ReactElement {
  const wording = useWording();
  const {
    studioSleep,
    studioSleepTabs: words,
    studioWindow,
  } = wording.messages;
  const { nights, history, chosen, today, goals } = data;
  const columns = stageColumnsOf(nights, chosen, wording);
  const title = words.stages.lastNights(
    Math.min(NIGHTS_OF_COLUMNS, nights.length),
  );
  const matrix = useMemo(
    () => sleepMatrixOf("deep", history, goals.bedtime, NO_DETAILS, wording),
    [history, goals.bedtime, wording],
  );
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <StageRing
          title={
            chosen === today
              ? words.stages.deepLastNight
              : words.stages.deepThatNight
          }
          replayKey={chosen}
          {...ringOf(nights, history, chosen, wording)}
        />
        <StageColumns
          title={title}
          summary={words.summaries.columns(title, columns.length)}
          columns={columns}
          aside={
            <StageLegend
              label={studioSleep.stages.legend}
              stages={STAGES.map((stage) => ({
                stage,
                label: studioSleep.stages[stage],
              }))}
            />
          }
          emptyMessage={studioWindow.notEnoughDays}
        />
        <StageRows
          rows={stageRowsOf(nights, history, chosen, wording)}
          replayKey={chosen}
        />
      </BoardRow>
      <BoardRow layout="thirds">
        <SleepMatrix figures={matrix} />
        <SleepColumns
          chart={stagePerNightChart(nights, chosen, "deep", wording)}
          shape="dot"
        />
        <SleepColumns
          chart={stagePerNightChart(nights, chosen, "rem", wording)}
          shape="dot"
        />
      </BoardRow>
    </StudioBoard>
  );
}
