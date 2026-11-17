import { type DayLog, isLogged } from "../../../day/day-log.js";
import { type FamilyRule, NO_PARAMETERS, counted } from "../family-rule.js";
import { textOf } from "../parameters.js";
import { countOf, longestStretchOfDays, runningBest } from "../series.js";

const DAY_CONTENTS = ["memo", "mood", "weight"] as const;

function holdsContent(day: DayLog, content: string | null): boolean {
  switch (content) {
    case "memo":
      return day.memo !== null;
    case "mood":
      return day.mood !== null && day.energy !== null;
    case "weight":
      return day.weightKg !== null;
    default:
      return isLogged(day);
  }
}

export const daysLogged: FamilyRule = {
  parameters: { with: { kind: "choice", options: DAY_CONTENTS } },
  unit: () => counted("day"),
  series: (history, parameters) =>
    countOf(
      history.days
        .filter((day) => holdsContent(day, textOf(parameters, "with")))
        .map((day) => day.date),
    ),
};

export const daysLoggedInARow: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => counted("day in a row", "days in a row"),
  series: (history) =>
    longestStretchOfDays(history.days.filter(isLogged).map((day) => day.date)),
};

export const bestEvolutionScore: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => counted("point"),
  series: (history) =>
    runningBest(
      history.scores.map((day) => ({ date: day.date, amount: day.score })),
    ),
};
