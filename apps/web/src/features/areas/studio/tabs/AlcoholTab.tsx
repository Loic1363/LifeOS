import type { ReactElement } from "react";
import {
  BoardRow,
  KeyFigure,
  KeyFigures,
  StudioBoard,
  useWording,
} from "../../../../ui";
import { AlcoholFreeCounter } from "./AlcoholFreeCounter";
import { DrinksPerWeek, FreeDaysPerWeek } from "./DrinksCharts";
import { TabMatrix } from "./TabMatrix";
import {
  energyFigure,
  monthDrinksFigure,
  monthFreeDaysFigure,
} from "./month-figures";
import type { StudioDrinksData } from "../studio-drinks-data";
import { WeightSquares } from "./WeightSquares";

export interface AlcoholTabProps {
  data: StudioDrinksData;
  now: () => Date;
  onEditGoals: () => void;
}

function MonthFigures({ data }: { data: StudioDrinksData }): ReactElement {
  const wording = useWording();
  const { statistics, weeks } = data;
  if (statistics === undefined) {
    return <KeyFigures>{null}</KeyFigures>;
  }
  const { month } = statistics;
  return (
    <KeyFigures>
      <KeyFigure {...monthDrinksFigure(statistics, wording)} />
      <KeyFigure {...monthFreeDaysFigure(statistics, weeks, wording)} />
      <KeyFigure
        {...energyFigure(
          wording.messages.studioDrinksTabs.month.energy,
          month.alcoholicKcal,
          month.alcoholicBodyWeightKg,
          wording,
        )}
      />
    </KeyFigures>
  );
}

export function AlcoholTab({
  data,
  now,
  onEditGoals,
}: AlcoholTabProps): ReactElement {
  return (
    <StudioBoard>
      <BoardRow layout="figures">
        <AlcoholFreeCounter stretch={data.stretch} now={now} />
        <TabMatrix data={data} view="alcohol" />
        <MonthFigures data={data} />
      </BoardRow>
      <BoardRow layout="charts">
        <DrinksPerWeek data={data} onEditGoals={onEditGoals} />
        <FreeDaysPerWeek data={data} />
        <WeightSquares data={data} />
      </BoardRow>
    </StudioBoard>
  );
}
