import type { ReactElement } from "react";
import {
  BoardRow,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  StudioBoard,
  useWording,
  type FigureChip,
} from "../../../../ui";
import { DailyColumns, WeeklyColumns } from "./DrinksCharts";
import { dailyChartOf } from "../drinks-figures";
import { dailyPartsOf } from "./square-charts";
import { TabMatrix } from "./TabMatrix";
import type { StudioDrinksData } from "../studio-drinks-data";

export interface DailyTabProps {
  data: StudioDrinksData;
  view: "water" | "coffee";
}

const periodChip = (text: string): readonly FigureChip[] => [
  { text, tone: "neutral" },
];

export function DailyTab({ data, view }: DailyTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioDrinksTabs.period;
  const chart = dailyChartOf(view, data.days, data.averages[view], wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.today}
          slots={[dailyPartsOf(view, data.days.at(-1), wording)]}
        />
        <TabMatrix data={data} view={view} />
        <KeyFigures>
          {chart.average !== null && (
            <KeyFigure
              label={words.average}
              value={chart.average.text}
              chips={periodChip(chart.average.over)}
            />
          )}
          <KeyFigure
            label={words.highest}
            value={chart.highest}
            chips={periodChip(chart.overDaysShown)}
          />
          {view === "coffee" && (
            <KeyFigure
              label={words.total}
              value={chart.total}
              chips={periodChip(chart.overDaysShown)}
            />
          )}
        </KeyFigures>
      </BoardRow>
      <BoardRow layout="wide-first">
        <DailyColumns data={data} view={view} />
        <WeeklyColumns data={data} view={view} />
      </BoardRow>
    </StudioBoard>
  );
}
