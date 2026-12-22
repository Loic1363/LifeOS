import type { ReactElement } from "react";
import {
  DotColumns,
  LinkButton,
  SquareColumns,
  useWording,
} from "../../../../ui";
import { dailyChartOf, dailyFigureOf, drinksPerWeek } from "../drinks-figures";
import type { StudioDrinksData } from "../studio-drinks-data";
import { dailySquares, energySquares, freeDaysSquares } from "./square-charts";
import { NO_INSIGHT, placedInsight, withDetail } from "./tab-insight";
import {
  averageChip,
  drinksWeekChips,
  freeDaysWeekChips,
  squareChip,
  withOverLimit,
} from "./week-chips";
import { weeklyChartOf, type WeeklyView } from "./weekly-amounts";

export interface DrinksChartProps {
  data: StudioDrinksData;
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
  const insight = placedInsight(data.insights, "alcoholicDrinks");
  const limit = goals?.weeklyDrinkLimit ?? null;
  return (
    <DotColumns
      title={words.charts.drinks}
      summary={chart.summary}
      chips={drinksWeekChips(
        { weeks, goals, average: averages.drinks },
        wording,
      )}
      aside={<LinkButton onClick={onEditGoals}>{words.editGoals}</LinkButton>}
      columns={withDetail(
        withOverLimit(chart.columns, limit, wording),
        insight.markedKey,
        insight.boxText,
      )}
      limit={limit ?? undefined}
      inTabs
      insight={insight.line}
      markedKey={insight.markedKey}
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
  const insight = placedInsight(data.insights, "alcoholFreeDays");
  return (
    <SquareColumns
      title={wording.messages.studioDrinks.charts.alcoholFree}
      summary={summary}
      chips={freeDaysWeekChips({ weeks, goals, average }, wording)}
      columns={withDetail(columns, insight.markedKey, insight.boxText)}
      step={step}
      rows={rows}
      target={goals?.weeklyAlcoholFreeDays ?? undefined}
      names="columns"
      insight={insight.line}
      markedKey={insight.markedKey}
      {...useWeekWords(data)}
    />
  );
}

export function EnergyPerWeek({ data }: DrinksChartProps): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const { columns, summary, step, rows } = energySquares(data.weeks, wording);
  const insight = placedInsight(data.insights, "alcoholEnergy");
  return (
    <SquareColumns
      title={messages.studioDrinks.charts.energy}
      summary={summary}
      chips={[
        ...averageChip(
          data.averages.energy,
          (value) => formats.formatKilocalories(Math.round(value)),
          wording,
        ),
        squareChip(formats.formatKilocalories(step), wording),
      ]}
      columns={withDetail(columns, insight.markedKey, insight.boxText)}
      step={step}
      rows={rows}
      names="columns"
      insight={insight.line}
      markedKey={insight.markedKey}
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
  const squares = dailySquares(view, data.days, wording);
  const chart = dailyChartOf(view, data.days, data.averages[view], wording);
  const insight =
    view === "soda" ? NO_INSIGHT : placedInsight(data.insights, view);
  return (
    <SquareColumns
      title={studioDrinks.charts[view]}
      summary={chart.summary}
      chips={[
        {
          text: studioDrinksTabs.chips.lastDays(data.days.length),
          tone: "neutral",
        },
        squareChip(dailyFigureOf(view, wording).text(squares.step), wording),
      ]}
      columns={withDetail(squares.columns, insight.markedKey, insight.boxText)}
      step={squares.step}
      rows={squares.rows}
      names="ends"
      insight={insight.line}
      markedKey={insight.markedKey}
      emptyMessage={data.loading ? common.loading : studioWindow.notEnoughDays}
    />
  );
}

export interface WeeklyColumnsProps extends DrinksChartProps {
  view: WeeklyView;
}

export function WeeklyColumns({
  data,
  view,
}: WeeklyColumnsProps): ReactElement {
  const wording = useWording();
  const chart = weeklyChartOf(
    view,
    { weeks: data.weeks, history: data.history ?? [], today: data.today },
    wording,
  );
  return (
    <SquareColumns
      title={chart.title}
      summary={chart.summary}
      chips={chart.chips}
      columns={chart.columns}
      step={chart.step}
      rows={chart.rows}
      names="columns"
      {...useWeekWords(data)}
    />
  );
}
