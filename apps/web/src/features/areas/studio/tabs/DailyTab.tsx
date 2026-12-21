import type { ReactElement } from "react";
import {
  BoardRow,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  StudioBoard,
  useWording,
} from "../../../../ui";
import { DailyColumns } from "./DrinksCharts";
import { dailyChartOf } from "../drinks-figures";
import { dailyPartsOf } from "./square-charts";
import { TabMatrix } from "./TabMatrix";
import { TabLegend } from "./TabLegend";
import type { StudioDrinksData } from "../studio-drinks-data";

export interface DailyTabProps {
  data: StudioDrinksData;
  view: "water" | "coffee";
}

export function DailyTab({ data, view }: DailyTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioDrinksTabs.period;
  const chart = dailyChartOf(view, data.days, data.averages[view], wording);
  return (
    <StudioBoard>
      <BoardRow layout="figures">
        <CounterFigure
          title={words.today}
          slots={[dailyPartsOf(view, data.days.at(-1), wording)]}
        >
          <TabLegend view={view} />
        </CounterFigure>
        <TabMatrix data={data} view={view} />
        <KeyFigures>
          {chart.average !== null && (
            <KeyFigure
              label={words.average}
              value={chart.average.text}
              chip={{ text: chart.average.over, tone: "neutral" }}
            />
          )}
          <KeyFigure
            label={words.highest}
            value={chart.highest}
            chip={{ text: chart.overDaysShown, tone: "neutral" }}
          />
          {view === "coffee" && (
            <KeyFigure
              label={words.total}
              value={chart.total}
              chip={{ text: chart.overDaysShown, tone: "neutral" }}
            />
          )}
        </KeyFigures>
      </BoardRow>
      <DailyColumns data={data} view={view} />
    </StudioBoard>
  );
}
