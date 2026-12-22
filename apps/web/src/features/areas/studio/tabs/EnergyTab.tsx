import type { ReactElement } from "react";
import {
  BoardRow,
  BoardStack,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  StudioBoard,
  useWording,
  type FigureChip,
} from "../../../../ui";
import { DailyColumns, EnergyPerWeek } from "./DrinksCharts";
import { dailyChartOf, total } from "../drinks-figures";
import { TabMatrix } from "./TabMatrix";
import {
  bodyWeightText,
  energyFigure,
  monthNameOf,
  NO_VALUE,
  weekEnergyFigure,
} from "./month-figures";
import type { StudioDrinksData } from "../studio-drinks-data";

export interface EnergyTabProps {
  data: StudioDrinksData;
}

const periodChips = (text: string | undefined): readonly FigureChip[] =>
  text === undefined ? [] : [{ text, tone: "neutral" }];

function MonthEnergy({ data }: EnergyTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioDrinksTabs.month;
  const { statistics } = data;
  const month = statistics?.month;
  return (
    <CounterFigure
      title={
        statistics === undefined
          ? words.energy
          : words.energyIn(monthNameOf(statistics, wording))
      }
      slots={[
        month === undefined
          ? { value: NO_VALUE, unit: "" }
          : wording.formats.kilocaloriesParts(month.alcoholicKcal),
      ]}
      chips={periodChips(
        month === undefined
          ? undefined
          : bodyWeightText(month.alcoholicBodyWeightKg, wording),
      )}
    />
  );
}

function EnergyFigures({ data }: EnergyTabProps): ReactElement {
  const wording = useWording();
  const { month: words, period } = wording.messages.studioDrinksTabs;
  const kcal = data.weeks.map((week) => week.drinksEnergy.alcoholicKcal);
  const month = data.statistics?.month;
  return (
    <KeyFigures>
      <KeyFigure
        {...weekEnergyFigure(period.thisWeek, kcal.at(-1) ?? 0, wording)}
      />
      <KeyFigure
        {...weekEnergyFigure(
          period.lastWeeks(kcal.length),
          total(kcal),
          wording,
        )}
      />
      {month !== undefined && (
        <KeyFigure
          {...energyFigure(
            words.sugary,
            month.sugaryKcal,
            month.sugaryBodyWeightKg,
            wording,
          )}
        />
      )}
    </KeyFigures>
  );
}

function SodaFigures({ data }: EnergyTabProps): ReactElement {
  const wording = useWording();
  const { period } = wording.messages.studioDrinksTabs;
  const chart = dailyChartOf("soda", data.days, data.averages.soda, wording);
  return (
    <KeyFigures inRow>
      <KeyFigure label={period.today} value={chart.today} />
      <KeyFigure
        label={period.average}
        value={chart.average?.text ?? NO_VALUE}
        chips={periodChips(chart.average?.over)}
      />
      <KeyFigure label={period.highest} value={chart.highest} />
      <KeyFigure
        label={period.total}
        value={chart.total}
        chips={periodChips(chart.overDaysShown)}
      />
    </KeyFigures>
  );
}

export function EnergyTab({ data }: EnergyTabProps): ReactElement {
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <MonthEnergy data={data} />
        <TabMatrix data={data} view="energy" />
        <EnergyFigures data={data} />
      </BoardRow>
      <BoardRow layout="wide-last">
        <EnergyPerWeek data={data} />
        <BoardStack>
          <DailyColumns data={data} view="soda" />
          <SodaFigures data={data} />
        </BoardStack>
      </BoardRow>
    </StudioBoard>
  );
}
