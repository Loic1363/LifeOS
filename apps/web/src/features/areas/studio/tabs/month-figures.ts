import {
  KCAL_PER_KG_BODY_WEIGHT,
  type DrinkStatisticsResponse,
  type WeekProgressResponse,
} from "@lifeos/contracts";
import { toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import type { ChipTone, KeyFigureProps } from "../../../../ui";
import { oneDecimal } from "../drinks-figures";
import { bestInWeeks } from "../drinks-sentence";

export const NO_VALUE = "–";

const HUNDREDTHS = 100;

function twoDecimals(value: number): number {
  return Math.round(value * HUNDREDTHS) / HUNDREDTHS;
}

export function weightText(kilograms: number, { formats }: Wording): string {
  return formats.formatWeight(twoDecimals(kilograms));
}

export function bodyWeightText(kilograms: number, wording: Wording): string {
  return wording.messages.studioDrinksTabs.month.bodyWeight(
    weightText(kilograms, wording),
  );
}

export function monthNameOf(
  statistics: DrinkStatisticsResponse,
  { formats }: Wording,
): string {
  return formats.formatMonthInFull(toLocalDate(statistics.date));
}

const changeToneOf = (change: number): ChipTone =>
  change === 0 ? "neutral" : change > 0 ? "coral" : "green";

const directionOf = (change: number): "up" | "down" | undefined =>
  change === 0 ? undefined : change > 0 ? "up" : "down";

export function monthDrinksFigure(
  statistics: DrinkStatisticsResponse,
  wording: Wording,
): KeyFigureProps {
  const { formats, messages } = wording;
  const words = messages.studioDrinksTabs.month;
  const { month, previousMonth, changes } = statistics;
  const change = changes.alcoholicDrinks;
  const fraction = changes.alcoholicDrinksFraction;
  const percent =
    fraction === null || change === 0
      ? ""
      : ` · ${formats.formatPercentageChange(fraction)}`;
  return {
    label: words.drinks(monthNameOf(statistics, wording)),
    value: formats.formatFigure(month.alcoholicDrinks),
    chips: [
      {
        text: `${formats.formatDrinksChange(change)}${percent}`,
        tone: changeToneOf(change),
        direction: directionOf(change),
      },
    ],
    note: [
      words.previous(
        formats.formatFigure(previousMonth.alcoholicDrinks),
        formats.formatDayMonth(toLocalDate(previousMonth.to)),
      ),
      words.units(formats.formatFigure(oneDecimal(month.alcoholUnits))),
    ].join(" · "),
  };
}

export function monthFreeDaysFigure(
  { month }: DrinkStatisticsResponse,
  weeks: readonly WeekProgressResponse[],
  { formats, messages }: Wording,
): KeyFigureProps {
  const words = messages.studioDrinksTabs.month;
  const days = weeks.map(({ alcohol }) => alcohol.alcoholFreeDays);
  const thisWeek = days.at(-1);
  const best = bestInWeeks(days);
  return {
    label: words.alcoholFree,
    value: formats.formatFigure(month.alcoholFreeDays),
    unit: words.ofLogged(formats.formatDays(month.loggedDays)),
    chips:
      thisWeek === undefined
        ? []
        : [
            {
              text: words.freeThisWeek(thisWeek),
              tone: thisWeek === 0 ? "neutral" : "green",
            },
            ...(best === null || thisWeek === 0
              ? []
              : [{ text: words.bestInWeeks(best), tone: "green" as const }]),
          ],
  };
}

export function energyFigure(
  label: string,
  kilocalories: number,
  kilograms: number,
  wording: Wording,
): KeyFigureProps {
  const { value, unit } = wording.formats.kilocaloriesParts(kilocalories);
  return {
    label,
    value,
    unit,
    chips: [{ text: bodyWeightText(kilograms, wording), tone: "neutral" }],
  };
}

export function weekEnergyFigure(
  label: string,
  kilocalories: number,
  wording: Wording,
): KeyFigureProps {
  return energyFigure(
    label,
    kilocalories,
    kilocalories / KCAL_PER_KG_BODY_WEIGHT,
    wording,
  );
}
