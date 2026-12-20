import type { InsightChart } from "@lifeos/contracts";
import type { ReactElement } from "react";
import {
  DotColumns,
  FactList,
  fullColumnOf,
  StudioBlock,
  StudioColumns,
  StudioNote,
  StudioPanel,
  ThinColumns,
  TrackColumns,
  useWording,
} from "../../../ui";
import { AlcoholFreeTimer } from "../../today/AlcoholFreeTimer";
import {
  alcoholFreePerWeek,
  averageOverWeeks,
  bodyWeightText,
  dailyChartOf,
  dailyFacts,
  drinksPerWeek,
  energyPerWeek,
  impactFactsOf,
  monthFactsOf,
  total,
  weekFacts,
  type WeekChart,
} from "./drinks-figures";
import type { PeriodAverage } from "./recent-averages";
import { DrinksMatrix } from "./DrinksMatrix";
import { insightWithPeriod } from "./studio-insight";
import type { StudioDrinksData } from "./studio-drinks-data";

export interface DrinksChartProps {
  data: StudioDrinksData;
}

function useWeekInsight(
  data: StudioDrinksData,
  insightOf: InsightChart,
  average: PeriodAverage | null,
): ReturnType<typeof insightWithPeriod> {
  const { studioWindow } = useWording().messages;
  return insightWithPeriod(
    data.insights,
    insightOf,
    average === null
      ? null
      : studioWindow.averagePeriod(studioWindow.over.weeks(average.periods)),
  );
}

interface WeekColumnsProps {
  data: StudioDrinksData;
  title: string;
  chart: WeekChart;
  insightOf: InsightChart;
  average: PeriodAverage | null;
  note?: string | undefined;
  limit?: { readonly value: number; readonly label: string } | undefined;
}

function WeekColumns({
  data,
  title,
  chart,
  insightOf,
  average,
  note,
  limit,
}: WeekColumnsProps): ReactElement {
  const { common, studioWindow } = useWording().messages;
  const insight = useWeekInsight(data, insightOf, average);
  return (
    <TrackColumns
      title={title}
      summary={chart.summary}
      note={note}
      columns={chart.columns}
      limit={limit}
      insight={insight?.insight}
      markedKey={insight?.markedKey}
      inProgressLabel={studioWindow.inProgress}
      emptyMessage={data.loading ? common.loading : studioWindow.notEnoughWeeks}
    />
  );
}

export function DrinksPerWeek({ data }: DrinksChartProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioDrinks.charts;
  const { weeks, goals, averages } = data;
  const limit = goals?.weeklyDrinkLimit ?? null;
  return (
    <WeekColumns
      data={data}
      title={words.drinks}
      chart={drinksPerWeek(weeks, goals, averages.drinks, wording)}
      insightOf="alcoholicDrinks"
      average={averages.drinks}
      note={
        averages.drinks === null
          ? undefined
          : words.averageOver(...averageOverWeeks(averages.drinks, wording))
      }
      limit={
        limit === null ? undefined : { value: limit, label: words.limit(limit) }
      }
    />
  );
}

function DrinksDotColumns({ data }: DrinksChartProps): ReactElement {
  const wording = useWording();
  const { common, studioDrinks, studioWindow } = wording.messages;
  const { charts: words, dots } = studioDrinks;
  const { weeks, goals, averages } = data;
  const limit = goals?.weeklyDrinkLimit ?? undefined;
  const full = fullColumnOf(limit);
  const chart = drinksPerWeek(weeks, goals, averages.drinks, wording);
  const insight = useWeekInsight(data, "alcoholicDrinks", averages.drinks);
  return (
    <DotColumns
      title={words.drinks}
      summary={chart.summary}
      note={
        averages.drinks === null
          ? undefined
          : words.averageOver(...averageOverWeeks(averages.drinks, wording))
      }
      columns={chart.columns}
      limit={limit}
      legend={{
        label: dots.legend,
        entries: [
          { marks: ["dot-drink"], label: dots.oneDrink },
          ...(limit === undefined
            ? []
            : [{ marks: ["dot-over"] as const, label: dots.over(limit) }]),
          {
            marks: ["dot-empty"],
            label:
              full === limit ? dots.fullIsLimit(full) : dots.fullColumn(full),
          },
        ],
      }}
      insight={insight?.insight}
      markedKey={insight?.markedKey}
      inProgressLabel={studioWindow.inProgress}
      emptyMessage={data.loading ? common.loading : studioWindow.notEnoughWeeks}
    />
  );
}

function AlcoholFreeChart({ data }: DrinksChartProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioDrinks.charts;
  const { weeks, goals, averages } = data;
  const target = goals?.weeklyAlcoholFreeDays ?? null;
  return (
    <WeekColumns
      data={data}
      title={words.alcoholFree}
      chart={alcoholFreePerWeek(
        weeks,
        goals,
        averages.alcoholFreeDays,
        wording,
      )}
      insightOf="alcoholFreeDays"
      average={averages.alcoholFreeDays}
      note={
        averages.alcoholFreeDays === null
          ? undefined
          : words.averageOver(
              ...averageOverWeeks(averages.alcoholFreeDays, wording),
            )
      }
      limit={
        target === null
          ? undefined
          : { value: target, label: words.target(target) }
      }
    />
  );
}

function EnergyChart({ data }: DrinksChartProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioDrinks.charts;
  return (
    <WeekColumns
      data={data}
      title={words.energy}
      chart={energyPerWeek(data.weeks, wording)}
      insightOf="alcoholEnergy"
      average={data.averages.energy}
      note={
        data.weeks.length === 0
          ? undefined
          : words.totalOver(
              wording.formats.formatKilocalories(
                total(
                  data.weeks.map((week) => week.drinksEnergy.alcoholicKcal),
                ),
              ),
              wording.messages.studioWindow.over.weeks(data.weeks.length),
            )
      }
    />
  );
}

function ThisMonth({
  data,
  facts,
}: DrinksChartProps & {
  facts: readonly (keyof ReturnType<typeof monthFactsOf>)[];
}): ReactElement {
  const wording = useWording();
  const month = monthFactsOf(data.statistics, wording);
  return (
    <StudioBlock title={wording.messages.studioDrinks.period.thisMonth}>
      <FactList facts={facts.map((name) => month[name])} />
    </StudioBlock>
  );
}

function LastWeeks({
  data,
  view,
}: DrinksChartProps & {
  view: "drinks" | "alcoholFree" | "energy";
}): ReactElement {
  const wording = useWording();
  return (
    <StudioBlock title={wording.messages.studioDrinks.period.weekly}>
      <FactList
        facts={weekFacts(view, data.weeks, data.goals, data.averages, wording)}
      />
    </StudioBlock>
  );
}

export function DrinksSubPage({ data }: DrinksChartProps): ReactElement {
  return (
    <StudioColumns
      main={
        <>
          <DrinksDotColumns data={data} />
          <DrinksMatrix data={data} view="drinks" />
        </>
      }
      side={
        <>
          <ThisMonth data={data} facts={["drinks", "units"]} />
          <LastWeeks data={data} view="drinks" />
        </>
      }
    />
  );
}

export interface AlcoholFreeSubPageProps extends DrinksChartProps {
  now: () => Date;
}

export function AlcoholFreeSubPage({
  data,
  now,
}: AlcoholFreeSubPageProps): ReactElement {
  const words = useWording().messages.studioDrinks;
  return (
    <StudioColumns
      main={
        <>
          <AlcoholFreeChart data={data} />
          <DrinksMatrix data={data} view="alcohol-free" />
        </>
      }
      side={
        <>
          <StudioBlock title={words.timerTitle}>
            <StudioPanel>
              <AlcoholFreeTimer
                stretch={data.stretch}
                now={now}
                size="compact"
              />
            </StudioPanel>
          </StudioBlock>
          <ThisMonth data={data} facts={["alcoholFree"]} />
          <LastWeeks data={data} view="alcoholFree" />
        </>
      }
    />
  );
}

export function EnergySubPage({ data }: DrinksChartProps): ReactElement {
  return (
    <StudioColumns
      main={<EnergyChart data={data} />}
      side={
        <>
          <ThisMonth data={data} facts={["energy"]} />
          <LastWeeks data={data} view="energy" />
        </>
      }
    />
  );
}

const INSIGHT_OF = { water: "water", coffee: "coffee", soda: null } as const;

export function DailySubPage({
  data,
  view,
}: DrinksChartProps & {
  view: "water" | "coffee" | "soda";
}): ReactElement {
  const wording = useWording();
  const { common, studioDrinks: words, studioWindow } = wording.messages;
  const chart = dailyChartOf(view, data.days, data.averages[view], wording);
  const chartName = INSIGHT_OF[view];
  const insight =
    chartName === null
      ? undefined
      : insightWithPeriod(
          data.insights,
          chartName,
          chart.average === null
            ? null
            : studioWindow.averagePeriod(chart.average.over),
        );
  return (
    <StudioColumns
      main={
        <>
          <ThinColumns
            title={words.charts[view]}
            summary={chart.summary}
            note={words.period.days(data.days.length)}
            columns={chart.columns}
            firstLabel={chart.firstLabel}
            lastLabel={chart.lastLabel}
            size="lg"
            insight={insight?.insight}
            markedKey={insight?.markedKey}
            emptyMessage={
              data.loading ? common.loading : studioWindow.notEnoughDays
            }
          />
          <DrinksMatrix data={data} view={view} />
        </>
      }
      side={
        <>
          <StudioBlock title={words.period.days(data.days.length)}>
            <FactList facts={dailyFacts(view, chart, wording)} />
          </StudioBlock>
          {view === "soda" && <ThisMonth data={data} facts={["sugary"]} />}
        </>
      }
    />
  );
}

export function WeightSubPage({ data }: DrinksChartProps): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const words = messages.studioDrinks.impact;
  const { facts, complete } = impactFactsOf(data.statistics, wording);
  const month = data.statistics?.month;
  return (
    <StudioColumns
      main={
        <>
          <StudioBlock title={words.title}>
            <FactList facts={facts} />
            {!complete && <StudioNote>{words.missing}</StudioNote>}
          </StudioBlock>
          <DrinksMatrix data={data} view="energy" />
        </>
      }
      side={
        month !== undefined && (
          <StudioBlock
            title={words.equivalents}
            note={messages.studioDrinks.period.thisMonth}
          >
            <FactList
              facts={[
                {
                  key: "alcohol",
                  label: words.alcohol,
                  value: formats.formatKilocalories(month.alcoholicKcal),
                  note: bodyWeightText(month.alcoholicBodyWeightKg, wording),
                },
                {
                  key: "soda",
                  label: words.soda,
                  value: formats.formatKilocalories(month.sugaryKcal),
                  note: bodyWeightText(month.sugaryBodyWeightKg, wording),
                },
              ]}
            />
          </StudioBlock>
        )
      }
    />
  );
}
