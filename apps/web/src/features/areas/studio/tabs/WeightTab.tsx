import type { ReactElement } from "react";
import {
  BoardRow,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  StudioBoard,
  useWording,
} from "../../../../ui";
import { WeeklyColumns } from "./DrinksCharts";
import { TabMatrix } from "./TabMatrix";
import { NO_VALUE, weightText } from "./month-figures";
import type { StudioDrinksData } from "../studio-drinks-data";
import { WeightSquares } from "./WeightSquares";

export interface WeightTabProps {
  data: StudioDrinksData;
}

export function WeightTab({ data }: WeightTabProps): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const words = messages.studioDrinksTabs.impact;
  const { statistics } = data;
  const month = statistics?.month;
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.month}
          slots={[
            statistics === undefined
              ? { value: NO_VALUE, unit: "" }
              : formats.weightImpactParts(statistics.weightImpact.monthKg),
          ]}
        />
        <TabMatrix data={data} view="weight" />
        <KeyFigures>
          {month !== undefined && (
            <>
              <KeyFigure
                label={words.alcohol}
                value={weightText(month.alcoholicBodyWeightKg, wording)}
                chips={[
                  {
                    text: formats.formatKilocalories(month.alcoholicKcal),
                    tone: "neutral",
                  },
                ]}
              />
              <KeyFigure
                label={words.soda}
                value={weightText(month.sugaryBodyWeightKg, wording)}
                chips={[
                  {
                    text: formats.formatKilocalories(month.sugaryKcal),
                    tone: "neutral",
                  },
                ]}
              />
            </>
          )}
        </KeyFigures>
      </BoardRow>
      <BoardRow layout="wide-first">
        <WeeklyColumns data={data} view="weight" />
        <WeightSquares data={data} />
      </BoardRow>
    </StudioBoard>
  );
}
