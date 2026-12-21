import type { GoalsResponse, WeekProgressResponse } from "@lifeos/contracts";
import type { Wording } from "../../../../style";
import { fullColumnOf } from "../../../../ui";
import { averageOverWeeks } from "../drinks-figures";
import type { PeriodAverage } from "../recent-averages";
import { limitStandingOf } from "../drinks-sentence";

export interface WeekLinesSources {
  readonly weeks: readonly WeekProgressResponse[];
  readonly goals: GoalsResponse | undefined;
  readonly average: PeriodAverage | null;
}

function latestLine(
  figure: string,
  average: PeriodAverage | null,
  wording: Wording,
): string {
  const { lines } = wording.messages.studioDrinksTabs;
  return average === null
    ? figure
    : `${figure} ${lines.average(...averageOverWeeks(average, wording))}`;
}

export function drinksWeekLines(
  { weeks, goals, average }: WeekLinesSources,
  wording: Wording,
): readonly string[] {
  const { formats, messages } = wording;
  const { lines } = messages.studioDrinksTabs;
  if (weeks.length === 0) {
    return [lines.dot];
  }
  const drinks = weeks.map(({ alcohol }) => alcohol.drinks);
  const latest = drinks.at(-1) ?? 0;
  const limit = goals?.weeklyDrinkLimit ?? null;
  const limitText =
    limit === null
      ? goals === undefined
        ? ""
        : ` ${lines.noLimit}`
      : ` ${
          fullColumnOf(limit) === limit
            ? lines.fullColumnIsLimit(limit)
            : lines.limit(limit)
        }${lines.overLimit(
          drinks.filter((value) => value > limit).length,
          weeks.length,
        )}`;
  return [
    `${lines.dot}${limitText}`,
    latestLine(
      lines.thisWeek(
        formats.formatFigure(latest),
        limitStandingOf(latest, limit),
      ),
      average,
      wording,
    ),
  ];
}

export function freeDaysWeekLines(
  { weeks, goals, average }: WeekLinesSources,
  wording: Wording,
): readonly string[] {
  const { formats, messages } = wording;
  const { lines } = messages.studioDrinksTabs;
  if (weeks.length === 0) {
    return [lines.squareIsDay];
  }
  const days = weeks.map(({ alcohol }) => alcohol.alcoholFreeDays);
  const target = goals?.weeklyAlcoholFreeDays ?? null;
  const goalText =
    target === null
      ? goals === undefined
        ? lines.squareIsDay
        : `${lines.squareIsDay} ${lines.noTarget}`
      : lines.target(
          target,
          days.filter((value) => value >= target).length,
          weeks.length,
        );
  return [
    goalText,
    latestLine(
      lines.thisWeek(formats.formatFigure(days.at(-1) ?? 0), { kind: "none" }),
      average,
      wording,
    ),
  ];
}
