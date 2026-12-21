import type { InsightChart } from "@lifeos/contracts";
import type { ReactElement } from "react";
import {
  DotColumns,
  LinkButton,
  SquareColumns,
  useWording,
} from "../../../../ui";
import { dailyChartOf, dailyFigureOf, drinksPerWeek } from "../drinks-figures";
import { dailySquares, energySquares, freeDaysSquares } from "./square-charts";
import type { PeriodAverage } from "../recent-averages";
import type { StudioDrinksData } from "../studio-drinks-data";
import { useDrinksInsight } from "./use-drinks-insight";
import { drinksWeekLines, freeDaysWeekLines } from "./week-lines";

export interface DrinksChartProps {
  data: StudioDrinksData;
}

function useWeeklyInsight(
  data: StudioDrinksData,
  chart: InsightChart,
  average: PeriodAverage | null,
): ReturnType<typeof useDrinksInsight> {
  const { over } = useWording().messages.studioWindow;
  return useDrinksInsight(
    data,
    chart,
    average === null ? null : over.weeks(average.periods),
  );
}

function useWeekWords(data: StudioDrinksData): {
  readonly inProgressLabel: string;
  readonly emptyMessage: string;
} {
  const { common, studioWindow } = useWording().messages;
  return {
    inProgressLabel: studioWindow.inProgress,
    emptyMessage: data.loading ? common.loading : studioWindow.notEnoughWeeks,
  };
}

export function DrinksPerWeek({
  data,
  onEditGoals,
}: DrinksChartProps & { onEditGoals: () => void }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioDrinks;
  const { weeks, goals, averages } = data;
  const chart = drinksPerWeek(weeks, goals, averages.drinks, wording);
  const insight = useWeeklyInsight(data, "alcoholicDrinks", averages.drinks);
  return (
    <DotColumns
      title={words.charts.drinks}
      summary={chart.summary}
      lines={drinksWeekLines(
        { weeks, goals, average: averages.drinks },
        wording,
      )}
      aside={<LinkButton onClick={onEditGoals}>{words.editGoals}</LinkButton>}
      columns={chart.columns}
      limit={goals?.weeklyDrinkLimit ?? undefined}
      inTabs
      insight={insight?.insight}
      markedKey={insight?.markedKey}
      {...useWeekWords(data)}
    />
  );
}

export function FreeDaysPerWeek({ data }: DrinksChartProps): ReactElement {
  const wording = useWording();
  const { weeks, goals } = data;
  const average = data.averages.alcoholFreeDays;
  const { columns, summary, step, rows } = freeDaysSquares(
    weeks,
    goals,
    average,
    wording,
  );
  const insight = useWeeklyInsight(data, "alcoholFreeDays", average);
  return (
    <SquareColumns
      title={wording.messages.studioDrinks.charts.alcoholFree}
      summary={summary}
      lines={freeDaysWeekLines({ weeks, goals, average }, wording)}
      columns={columns}
      step={step}
      rows={rows}
      target={goals?.weeklyAlcoholFreeDays ?? undefined}
      names="columns"
      insight={insight?.insight}
      markedKey={insight?.markedKey}
      {...useWeekWords(data)}
    />
  );
}

export function EnergyPerWeek({ data }: DrinksChartProps): ReactElement {
  const wording = useWording();
  const { studioDrinks, studioDrinksTabs } = wording.messages;
  const { lines } = studioDrinksTabs;
  const { columns, summary, step, rows } = energySquares(data.weeks, wording);
  const insight = useWeeklyInsight(data, "alcoholEnergy", data.averages.energy);
  return (
    <SquareColumns
      title={studioDrinks.charts.energy}
      summary={summary}
      lines={[lines.square(wording.formats.formatKilocalories(step))]}
      columns={columns}
      step={step}
      rows={rows}
      names="columns"
      insight={insight?.insight}
      markedKey={insight?.markedKey}
      {...useWeekWords(data)}
    />
  );
}

export interface DailyColumnsProps extends DrinksChartProps {
  view: "water" | "coffee" | "soda";
}

export function DailyColumns({ data, view }: DailyColumnsProps): ReactElement {
  const wording = useWording();
  const { common, studioDrinks, studioDrinksTabs, studioWindow } =
    wording.messages;
  const { lines } = studioDrinksTabs;
  const squares = dailySquares(view, data.days, wording);
  const chart = dailyChartOf(view, data.days, data.averages[view], wording);
  const told = useDrinksInsight(
    data,
    view === "coffee" ? "coffee" : "water",
    chart.average?.over ?? null,
  );
  const insight = view === "soda" ? undefined : told;
  return (
    <SquareColumns
      title={studioDrinks.charts[view]}
      summary={chart.summary}
      lines={[
        `${lines.lastDays(data.days.length)} ${lines.square(dailyFigureOf(view, wording).text(squares.step))}`,
      ]}
      columns={squares.columns}
      step={squares.step}
      rows={squares.rows}
      names="ends"
      insight={insight?.insight}
      markedKey={insight?.markedKey}
      emptyMessage={data.loading ? common.loading : studioWindow.notEnoughDays}
    />
  );
}
