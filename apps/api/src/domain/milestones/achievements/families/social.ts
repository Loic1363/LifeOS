import {
  type CalendarDate,
  compareCalendarDates,
} from "../../../calendar/calendar-date.js";
import type { Outing } from "../../../day/outing.js";
import { normalizePersonName } from "../../../people/person-name.js";
import { type FamilyRule, NO_PARAMETERS, counted } from "../family-rule.js";
import { type AchievementHistory, monthKey, weekKey } from "../history.js";
import {
  DAY_FILTER_RULES,
  dayFilterOf,
  numberOf,
  textOf,
} from "../parameters.js";
import { bestGroupTotal, countOf } from "../series.js";

const PERIODS = ["week", "month"] as const;

interface DatedOuting {
  readonly date: CalendarDate;
  readonly outing: Outing;
}

function outingsOf(history: AchievementHistory): readonly DatedOuting[] {
  return history.days.flatMap((day) =>
    day.outings.map((outing) => ({ date: day.date, outing })),
  );
}

export const outings: FamilyRule = {
  parameters: {
    ...DAY_FILTER_RULES,
    minPeople: { kind: "number", minimum: 1 },
  },
  unit: () => counted("outing"),
  series: (history, parameters) => {
    const isOnDay = dayFilterOf(parameters);
    const minPeople = numberOf(parameters, "minPeople") ?? 0;
    return countOf(
      outingsOf(history)
        .filter(
          ({ date, outing }) =>
            isOnDay(date) && outing.people.length >= minPeople,
        )
        .map(({ date }) => date),
    );
  },
};

export const peopleSeen: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => counted("person", "people"),
  series: (history) => {
    const seen = new Set<string>();
    return countOf(
      [...outingsOf(history)]
        .sort((left, right) => compareCalendarDates(left.date, right.date))
        .flatMap(({ date, outing }) =>
          outing.people.flatMap((name) => {
            const person = normalizePersonName(name);
            if (seen.has(person)) {
              return [];
            }
            seen.add(person);
            return [date];
          }),
        ),
    );
  },
};

export const outingsInAPeriod: FamilyRule = {
  parameters: { period: { kind: "choice", options: PERIODS } },
  unit: () => counted("outing"),
  series: (history, parameters) => {
    const keyOf = textOf(parameters, "period") === "month" ? monthKey : weekKey;
    return bestGroupTotal(
      outingsOf(history).map(({ date }) => ({
        date,
        group: keyOf(date),
        amount: 1,
      })),
    );
  },
};

export const outingsWithOnePerson: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => counted("outing"),
  series: (history) =>
    bestGroupTotal(
      outingsOf(history).flatMap(({ date, outing }) =>
        [...new Set(outing.people.map(normalizePersonName))].map((group) => ({
          date,
          group,
          amount: 1,
        })),
      ),
    ),
};
