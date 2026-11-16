import {
  CHART_WINDOWS,
  KCAL_PER_KG_BODY_WEIGHT,
  type AlcoholWeightImpact,
  type DaySummary,
  type DrinkStatisticsResponse,
  type GoalsResponse,
  type WeekProgressResponse,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  daysParts,
  drinksParts,
  formatCups,
  formatDate,
  formatDayMonth,
  formatDayRange,
  formatDays,
  formatDrinks,
  formatDrinksChange,
  formatKilocalories,
  formatPercentageChange,
  formatStandardUnits,
  formatVolume,
  formatWeekNumber,
  formatWeight,
  formatWeightImpact,
  formatWeightImpactChange,
  kilocaloriesParts,
} from "../../style";
import type { ChartBar, ChartLimit, KpiCardProps, KpiDelta } from "../../ui";

export const DRINKS_WEEKS = CHART_WINDOWS.drinksWeeks;
export const DRINKS_DAYS = CHART_WINDOWS.drinksDays;

export interface DrinksCharts {
  readonly drinks: readonly ChartBar[];
  readonly drinksLimit?: ChartLimit;
  readonly drinksSummary: string;
  readonly alcoholFreeDays: readonly ChartBar[];
  readonly alcoholFreeTarget?: ChartLimit;
  readonly alcoholFreeSummary: string;
  readonly energy: readonly ChartBar[];
  readonly energySummary: string;
  readonly water: readonly ChartBar[];
  readonly waterSummary: string;
  readonly coffee: readonly ChartBar[];
  readonly coffeeSummary: string;
}

export interface DrinksSources {
  readonly weeks: readonly WeekProgressResponse[];
  readonly days: readonly DaySummary[];
  readonly goals: GoalsResponse | undefined;
}

function weekTitle(week: WeekProgressResponse): string {
  return `${formatWeekNumber(week.isoWeek)} · ${formatDayRange(toLocalDate(week.from), toLocalDate(week.to))}`;
}

function energyText(kcal: number): string {
  return `${formatKilocalories(kcal)} · ${formatWeight(kcal / KCAL_PER_KG_BODY_WEIGHT)}`;
}

function weekBar(
  week: WeekProgressResponse,
  value: number,
  valueText: string,
): ChartBar {
  return {
    key: week.isoWeek,
    label: formatWeekNumber(week.isoWeek),
    title: weekTitle(week),
    value,
    valueText,
  };
}

function dayBar(day: DaySummary, value: number, valueText: string): ChartBar {
  const date = toLocalDate(day.date);
  return {
    key: day.date,
    label: String(date.getDate()),
    title: formatDate(date),
    value,
    valueText,
  };
}

function total(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

function averageOf(values: readonly number[]): number {
  return values.length === 0 ? 0 : total(values) / values.length;
}

function periodOfWeeks(weeks: readonly WeekProgressResponse[]): string {
  const first = weeks[0];
  const last = weeks.at(-1);
  return first === undefined || last === undefined
    ? "No week"
    : `${String(weeks.length)} weeks from ${formatDayMonth(toLocalDate(first.from))} to ${formatDayMonth(toLocalDate(last.to))}`;
}

function periodOfDays(days: readonly DaySummary[]): string {
  const first = days[0];
  const last = days.at(-1);
  return first === undefined || last === undefined
    ? "No day"
    : `${String(days.length)} days from ${formatDayMonth(toLocalDate(first.date))} to ${formatDayMonth(toLocalDate(last.date))}`;
}

const TENTHS = 10;

function oneDecimal(value: number): string {
  return String(Math.round(value * TENTHS) / TENTHS);
}

function alcoholFreeDaysOf(days: number): string {
  return `${String(days)} alcohol-free ${daysParts(days).unit}`;
}

export function drinksWithBeer(drinks: number, beerMl: number): string {
  return beerMl > 0
    ? `${formatDrinks(drinks)} · ${formatVolume(beerMl)} of beer`
    : formatDrinks(drinks);
}

function drinksSummary(
  weeks: readonly WeekProgressResponse[],
  limit: number | null,
): string {
  const drinks = weeks.map((week) => week.alcohol.drinks);
  const latest = drinks.at(-1);
  const parts = [
    `${periodOfWeeks(weeks)}: on average ${oneDecimal(averageOf(drinks))} alcoholic drinks a week.`,
    ...(latest === undefined ? [] : [`This week ${formatDrinks(latest)}.`]),
    ...(limit === null
      ? ["No weekly max is set."]
      : [
          `The weekly max is ${formatDrinks(limit)}; ${String(drinks.filter((value) => value > limit).length)} of these weeks went over it.`,
        ]),
  ];
  return parts.join(" ");
}

function alcoholFreeSummary(
  weeks: readonly WeekProgressResponse[],
  target: number | null,
): string {
  const days = weeks.map((week) => week.alcohol.alcoholFreeDays);
  const latest = days.at(-1);
  const parts = [
    `${periodOfWeeks(weeks)}: on average ${oneDecimal(averageOf(days))} alcohol-free days a week.`,
    ...(latest === undefined
      ? []
      : [`This week ${alcoholFreeDaysOf(latest)}.`]),
    ...(target === null
      ? ["No weekly target is set."]
      : [
          `The weekly target is ${formatDays(target)}; ${String(days.filter((value) => value >= target).length)} of these weeks reached it.`,
        ]),
  ];
  return parts.join(" ");
}

function energySummary(weeks: readonly WeekProgressResponse[]): string {
  const kcal = weeks.map((week) => week.drinksEnergy.alcoholicKcal);
  const latest = kcal.at(-1);
  return [
    `${periodOfWeeks(weeks)}: ${energyText(total(kcal))} from alcohol in all.`,
    ...(latest === undefined ? [] : [`This week ${energyText(latest)}.`]),
  ].join(" ");
}

function waterSummary(days: readonly DaySummary[]): string {
  const water = days.map((day) => day.waterMl);
  return `${periodOfDays(days)}: on average ${formatVolume(Math.round(averageOf(water)))} of water a day.`;
}

function coffeeSummary(days: readonly DaySummary[]): string {
  const cups = days.map((day) => day.coffeeCups);
  return `${periodOfDays(days)}: ${formatCups(total(cups))} of coffee in all.`;
}

function limitOf(value: number | null, name: string): ChartLimit | undefined {
  return value === null
    ? undefined
    : { value, label: `${name} ${String(value)}` };
}

export function drinksCharts({
  weeks,
  days,
  goals,
}: DrinksSources): DrinksCharts {
  const max = goals?.weeklyDrinkLimit ?? null;
  const target = goals?.weeklyAlcoholFreeDays ?? null;
  const drinksLimit = limitOf(max, "Max");
  const alcoholFreeTarget = limitOf(target, "Target");
  return {
    drinks: weeks.map((week) =>
      weekBar(
        week,
        week.alcohol.drinks,
        drinksWithBeer(week.alcohol.drinks, week.alcohol.beerMl),
      ),
    ),
    ...(drinksLimit === undefined ? {} : { drinksLimit }),
    drinksSummary: drinksSummary(weeks, max),
    alcoholFreeDays: weeks.map((week) =>
      weekBar(
        week,
        week.alcohol.alcoholFreeDays,
        `${alcoholFreeDaysOf(week.alcohol.alcoholFreeDays)} · ${formatDays(week.loggedDays)} logged`,
      ),
    ),
    ...(alcoholFreeTarget === undefined ? {} : { alcoholFreeTarget }),
    alcoholFreeSummary: alcoholFreeSummary(weeks, target),
    energy: weeks.map((week) =>
      weekBar(
        week,
        week.drinksEnergy.alcoholicKcal,
        energyText(week.drinksEnergy.alcoholicKcal),
      ),
    ),
    energySummary: energySummary(weeks),
    water: days.map((day) =>
      dayBar(day, day.waterMl, formatVolume(day.waterMl)),
    ),
    waterSummary: waterSummary(days),
    coffee: days.map((day) =>
      dayBar(day, day.coffeeCups, formatCups(day.coffeeCups)),
    ),
    coffeeSummary: coffeeSummary(days),
  };
}

function changeDelta(change: number, fraction: number | null): KpiDelta {
  const percent =
    fraction === null || change === 0
      ? ""
      : ` · ${formatPercentageChange(fraction)}`;
  return {
    direction: change === 0 ? "neutral" : change < 0 ? "positive" : "negative",
    trend: change === 0 ? "flat" : change < 0 ? "down" : "up",
    label: `${formatDrinksChange(change)}${percent}`,
  };
}

function alcoholFreeCard({ month }: DrinkStatisticsResponse): KpiCardProps {
  return {
    label: ALCOHOL_FREE_DAYS_LABEL,
    ...daysParts(month.alcoholFreeDays),
    comparison: `of ${formatDays(month.loggedDays)} logged`,
  };
}

function monthDrinksCard({
  month,
  previousMonth,
  changes,
}: DrinkStatisticsResponse): KpiCardProps {
  return {
    label: MONTH_DRINKS_LABEL,
    ...drinksParts(month.alcoholicDrinks),
    deltaStyle: "text",
    delta: changeDelta(
      changes.alcoholicDrinks,
      changes.alcoholicDrinksFraction,
    ),
    comparison: `${formatDrinks(previousMonth.alcoholicDrinks)} by ${formatDayMonth(toLocalDate(previousMonth.to))} · ${formatStandardUnits(month.alcoholUnits)}`,
  };
}

function monthEnergyCard({ month }: DrinkStatisticsResponse): KpiCardProps {
  return {
    label: MONTH_ENERGY_LABEL,
    ...kilocaloriesParts(month.alcoholicKcal),
    comparison: `${formatWeight(roundedWeight(month.alcoholicBodyWeightKg))} of body weight`,
  };
}

const HUNDREDTHS = 100;

function roundedWeight(kilograms: number): number {
  return Math.round(kilograms * HUNDREDTHS) / HUNDREDTHS;
}

const NO_VALUE = "–";

function pendingCard(label: string): KpiCardProps {
  return { label, value: NO_VALUE };
}

function sugaryDrinksCard({ month }: DrinkStatisticsResponse): KpiCardProps {
  return {
    label: SUGARY_DRINKS_LABEL,
    ...kilocaloriesParts(month.sugaryKcal),
    comparison: `${formatWeight(roundedWeight(month.sugaryBodyWeightKg))} of body weight · soda`,
  };
}

export const MONTH_DRINKS_LABEL = "Alcohol this month";
export const ALCOHOL_FREE_DAYS_LABEL = "Alcohol-free days this month";
export const MONTH_ENERGY_LABEL = "Alcohol energy this month";
export const SUGARY_DRINKS_LABEL = "Sugary drinks this month";
export const WEIGHT_IMPACT_LABEL = "Impact on weight";

export interface DrinksCards {
  readonly monthDrinks: KpiCardProps;
  readonly alcoholFreeDays: KpiCardProps;
  readonly monthEnergy: KpiCardProps;
  readonly sugaryDrinks: KpiCardProps;
}

export function drinksCards(
  statistics: DrinkStatisticsResponse | undefined,
): DrinksCards {
  return statistics === undefined
    ? {
        monthDrinks: pendingCard(MONTH_DRINKS_LABEL),
        alcoholFreeDays: pendingCard(ALCOHOL_FREE_DAYS_LABEL),
        monthEnergy: pendingCard(MONTH_ENERGY_LABEL),
        sugaryDrinks: pendingCard(SUGARY_DRINKS_LABEL),
      }
    : {
        monthDrinks: monthDrinksCard(statistics),
        alcoholFreeDays: alcoholFreeCard(statistics),
        monthEnergy: monthEnergyCard(statistics),
        sugaryDrinks: sugaryDrinksCard(statistics),
      };
}

export type ImpactTone = "positive" | "negative";

export interface ImpactPart {
  readonly text: string;
  readonly figure?: boolean;
  readonly tone?: ImpactTone;
}

export interface ImpactLine {
  readonly key: string;
  readonly parts: readonly ImpactPart[];
}

function figure(text: string, tone?: ImpactTone): ImpactPart {
  return { text, figure: true, ...(tone === undefined ? {} : { tone }) };
}

function monthImpactLine(monthKg: number): ImpactLine {
  return {
    key: "month",
    parts: [
      { text: "Alcohol this month: " },
      figure(formatWeightImpact(monthKg), monthKg > 0 ? undefined : "positive"),
    ],
  };
}

function withoutAlcoholLines({
  monthKg,
  withoutAlcohol,
}: AlcoholWeightImpact): ImpactLine[] {
  return withoutAlcohol === null || monthKg <= 0
    ? []
    : [
        {
          key: "without",
          parts: [
            { text: "Without it: " },
            figure(
              formatWeightImpactChange(withoutAlcohol.withoutAlcoholChangeKg),
            ),
            { text: " instead of " },
            figure(formatWeightImpactChange(withoutAlcohol.actualChangeKg)),
          ],
        },
      ];
}

function nextMonthLines({ nextMonth }: AlcoholWeightImpact): ImpactLine[] {
  return nextMonth === null
    ? []
    : [
        {
          key: "next",
          parts: [
            { text: "At this pace: " },
            figure(
              formatWeightImpactChange(nextMonth.kg),
              nextMonth.kg > 0 ? "negative" : undefined,
            ),
            { text: " next month" },
          ],
        },
      ];
}

export function weightImpactLines(
  statistics: DrinkStatisticsResponse | undefined,
): readonly ImpactLine[] {
  if (statistics === undefined) {
    return [
      {
        key: "month",
        parts: [{ text: "Alcohol this month: " }, figure(NO_VALUE)],
      },
    ];
  }
  const impact = statistics.weightImpact;
  return [
    monthImpactLine(impact.monthKg),
    ...withoutAlcoholLines(impact),
    ...nextMonthLines(impact),
  ];
}
