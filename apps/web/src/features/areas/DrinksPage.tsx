import type { ReactElement } from "react";
import {
  daysEndingOn,
  useAlcoholFreeStretch,
  useDaySummaries,
  useDefaultDay,
  useDrinkStatistics,
  useGoals,
  useWeekRange,
  weeksEndingOn,
} from "../../data";
import { formatVolume, kilocaloriesParts } from "../../style";
import {
  AreaMarker,
  areaLabels,
  BarChart,
  KpiCard,
  PageHeader,
} from "../../ui";
import { AlcoholFreeTimer } from "../today/AlcoholFreeTimer";
import styles from "./areas.module.css";
import {
  DRINKS_DAYS,
  DRINKS_WEEKS,
  drinksCards,
  drinksCharts,
  weightImpactLines,
} from "./drinks-view";
import { ImpactOnWeightCard } from "./ImpactOnWeightCard";
import { LoadFailure } from "./LoadFailure";

export interface DrinksPageProps {
  now?: () => Date;
}

const NOT_ENOUGH_WEEKS = "Not enough weeks yet";
const NOT_ENOUGH_DAYS = "Not enough days yet";
const WEEKS_RANGE = `last ${String(DRINKS_WEEKS)} weeks`;
const DAYS_RANGE = `last ${String(DRINKS_DAYS)} days`;

const kilocalorieTick = (value: number): string =>
  kilocaloriesParts(value).value;

const volumeTick = (millilitres: number): string =>
  millilitres === 0 ? "0" : formatVolume(millilitres);

const currentTime = (): Date => new Date();

export function DrinksPage({
  now = currentTime,
}: DrinksPageProps = {}): ReactElement {
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const weeks = useWeekRange(
    today === undefined ? undefined : weeksEndingOn(today, DRINKS_WEEKS),
  );
  const days = useDaySummaries(
    today === undefined ? undefined : daysEndingOn(today, DRINKS_DAYS),
  );
  const goals = useGoals();
  const statistics = useDrinkStatistics(today);
  const stretch = useAlcoholFreeStretch();
  const charts = drinksCharts({
    weeks: weeks.data?.weeks ?? [],
    days: days.data?.days ?? [],
    goals: goals.data,
  });
  const cards = drinksCards(statistics.data);

  return (
    <div className={styles["page"]}>
      <PageHeader
        icon={<AreaMarker area="drinks" size="md" />}
        title={areaLabels.drinks}
      />
      <LoadFailure
        queries={[defaultDay, weeks, days, goals, statistics, stretch]}
        message="Couldn't load the drinks"
      />
      <div className={styles["pairedGrid"]}>
        <h2 className={styles["sectionLabel"]} data-column="charts">
          Last {DRINKS_WEEKS} weeks
        </h2>
        <div className={styles["pairedChart"]} data-row="1">
          <BarChart
            title={`Alcoholic drinks per week · ${WEEKS_RANGE}`}
            summary={charts.drinksSummary}
            bars={charts.drinks}
            {...(charts.drinksLimit === undefined
              ? {}
              : { limit: charts.drinksLimit })}
            emptyMessage={NOT_ENOUGH_WEEKS}
          />
        </div>
        <h2 className={styles["sectionLabel"]} data-column="cards">
          This month
        </h2>
        <div
          className={styles["cardPair"]}
          data-row="1"
          data-testid="cards-beside-drinks"
        >
          <article
            className={styles["factCard"]}
            aria-label="Alcohol-free stretch"
          >
            <AlcoholFreeTimer stretch={stretch.data} now={now} size="compact" />
          </article>
          <KpiCard marker="drinks" {...cards.monthDrinks} />
        </div>
        <div className={styles["pairedChart"]} data-row="2">
          <BarChart
            title={`Alcohol-free days per week · ${WEEKS_RANGE}`}
            summary={charts.alcoholFreeSummary}
            bars={charts.alcoholFreeDays}
            {...(charts.alcoholFreeTarget === undefined
              ? {}
              : { limit: charts.alcoholFreeTarget })}
            emptyMessage={NOT_ENOUGH_WEEKS}
          />
        </div>
        <div
          className={styles["cardPair"]}
          data-row="2"
          data-testid="cards-beside-alcohol-free-days"
        >
          <KpiCard marker="drinks" {...cards.alcoholFreeDays} />
          <ImpactOnWeightCard lines={weightImpactLines(statistics.data)} />
        </div>
        <div className={styles["pairedChart"]} data-row="3">
          <BarChart
            title={`Alcohol energy per week · ${WEEKS_RANGE}`}
            summary={charts.energySummary}
            bars={charts.energy}
            emptyMessage={NOT_ENOUGH_WEEKS}
            formatTick={kilocalorieTick}
          />
        </div>
        <div
          className={styles["cardPair"]}
          data-row="3"
          data-testid="cards-beside-alcohol-energy"
        >
          <KpiCard marker="drinks" {...cards.monthEnergy} />
          <KpiCard marker="drinks" {...cards.sugaryDrinks} />
        </div>
      </div>
      <section className={styles["section"]} aria-labelledby="daily-label">
        <h2 id="daily-label" className={styles["sectionLabel"]}>
          Last {DRINKS_DAYS} days
        </h2>
        <div className={styles["chartPair"]}>
          <BarChart
            title={`Water per day · ${DAYS_RANGE}`}
            summary={charts.waterSummary}
            bars={charts.water}
            size="sm"
            emptyMessage={NOT_ENOUGH_DAYS}
            formatTick={volumeTick}
          />
          <BarChart
            title={`Coffee per day · ${DAYS_RANGE}`}
            summary={charts.coffeeSummary}
            bars={charts.coffee}
            size="sm"
            emptyMessage={NOT_ENOUGH_DAYS}
          />
        </div>
      </section>
    </div>
  );
}
