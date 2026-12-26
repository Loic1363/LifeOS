import { useMemo, useState, type ReactElement } from "react";
import {
  BoardRow,
  KeyFigure,
  KeyFigures,
  StudioBoard,
  StudioSegments,
  WeightPlanChart,
  useWording,
} from "../../../../ui";
import {
  BODY_PERIODS,
  DEFAULT_BODY_PERIOD,
  type BodyPeriod,
} from "../../body-view";
import type { BodyTabData } from "./body-tabs";
import { weightChartOf, weightStripOf } from "./weight-tab-view";

export function WeightTab({ data }: { data: BodyTabData }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioBodyTabs;
  const [period, setPeriod] = useState<BodyPeriod>(DEFAULT_BODY_PERIOD);
  const chart = useMemo(
    () => weightChartOf(data, period, wording),
    [data, period, wording],
  );
  return (
    <StudioBoard fills>
      <BoardRow layout="whole">
        <KeyFigures inRow>
          {weightStripOf(data, wording).map((figure) => (
            <KeyFigure key={figure.label} {...figure} />
          ))}
        </KeyFigures>
      </BoardRow>
      <BoardRow layout="whole">
        <WeightPlanChart
          title={chart.title}
          summary={chart.summary}
          input={chart.input}
          empty={chart.empty}
          emptyMessage={words.chart.noLine}
          replayKey={`${data.today}-${period}`}
          info={{ label: words.chart.info, text: words.chart.infoText }}
          aside={
            <StudioSegments
              label={words.chart.periodLabel}
              segments={BODY_PERIODS.map((key) => ({
                key,
                label: words.chart.periods[key],
                name: words.chart.periodNames[key],
              }))}
              chosen={period}
              onChoose={setPeriod}
            />
          }
        />
      </BoardRow>
    </StudioBoard>
  );
}
