import type { ReactElement } from "react";
import {
  BoardRow,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  StudioBoard,
  StudioNote,
  useWording,
} from "../../../../ui";
import { TabLegend } from "./TabLegend";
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
      <BoardRow layout="figures">
        <CounterFigure
          title={words.month}
          slots={[
            statistics === undefined
              ? { value: NO_VALUE, unit: "" }
              : formats.weightImpactParts(statistics.weightImpact.monthKg),
          ]}
        >
          <StudioNote>{words.ofBodyWeight}</StudioNote>
          <TabLegend view="weight" />
        </CounterFigure>
        <TabMatrix data={data} view="weight" />
        <KeyFigures>
          {month !== undefined && (
            <>
              <KeyFigure
                label={words.alcohol}
                value={weightText(month.alcoholicBodyWeightKg, wording)}
                chip={{
                  text: formats.formatKilocalories(month.alcoholicKcal),
                  tone: "neutral",
                }}
              />
              <KeyFigure
                label={words.soda}
                value={weightText(month.sugaryBodyWeightKg, wording)}
                chip={{
                  text: formats.formatKilocalories(month.sugaryKcal),
                  tone: "neutral",
                }}
              />
            </>
          )}
        </KeyFigures>
      </BoardRow>
      <WeightSquares data={data} beside />
    </StudioBoard>
  );
}
