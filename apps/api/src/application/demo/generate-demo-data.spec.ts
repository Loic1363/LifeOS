import { describe, expect, it } from "vitest";
import {
  addDays,
  compareCalendarDates,
  daysBetween,
  formatCalendarDate,
  parseCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekday } from "../../domain/calendar/iso-week.js";
import { parseMinuteOfDay } from "../../domain/calendar/time-of-day.js";
import { createDayLog } from "../../domain/day/day-log.js";
import { alcoholUnits } from "../../domain/day/day-totals.js";
import { createDrinkServings } from "../../domain/day/drink-serving.js";
import { createGoals } from "../../domain/goals/goals.js";
import { createProfile } from "../../domain/profile/profile.js";
import type { ReplaceDayInput } from "../day-log/replace-day.js";
import { DEMO_NEWCOMER, NEWCOMER_DAYS, isDemoEvening } from "./demo-outing.js";
import {
  DEMO_DAYTIME_OUTINGS,
  DEMO_EVENING_DESCRIPTIONS,
  DEMO_MEMOS,
} from "./demo-texts.js";
import { createDemoTimeline } from "./demo-timeline.js";
import { FINAL_APPROACH_DAYS, trendWeightKg } from "./demo-weight.js";
import {
  type DemoData,
  generateDemoData,
  oneYearAfter,
} from "./generate-demo-data.js";

const TODAY = unsafeCalendarDate(2026, 11, 13);
const OTHER_TODAYS = [
  unsafeCalendarDate(2025, 11, 25),
  unsafeCalendarDate(2026, 6, 1),
  unsafeCalendarDate(2027, 2, 28),
];
const DEMO = generateDemoData(TODAY);
const FRIDAY = 5;
const SATURDAY = 6;

function dateOf(day: ReplaceDayInput) {
  const parsed = parseCalendarDate(day.date);
  if (!parsed.ok) {
    throw new Error(`${day.date} is not a calendar date`);
  }
  return parsed.value;
}

function unitsOf(day: ReplaceDayInput): number {
  const servings = createDrinkServings(day.drinks);
  if (!servings.ok) {
    throw new Error(`${day.date} has invalid drinks`);
  }
  return alcoholUnits(servings.value);
}

function beerMlOf(day: ReplaceDayInput): number {
  return day.drinks
    .filter((serving) => serving.type === "beer")
    .reduce(
      (total, serving) => total + (serving.sizeMl ?? 0) * serving.quantity,
      0,
    );
}

function isWeekendNight(day: ReplaceDayInput): boolean {
  const weekday = isoWeekday(dateOf(day));
  return weekday === FRIDAY || weekday === SATURDAY;
}

function average(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function fractionOf<T>(items: readonly T[], test: (item: T) => boolean) {
  return items.filter(test).length / items.length;
}

function weightsOf(demo: DemoData) {
  return demo.days.flatMap((day) =>
    day.weightKg === null ? [] : [{ day, weightKg: day.weightKg }],
  );
}

function daysAgo(day: ReplaceDayInput, today = TODAY): number {
  return -compareCalendarDates(dateOf(day), today);
}

function totalDays(today = TODAY): number {
  return createDemoTimeline(today).lastIndex + 1;
}

describe("generateDemoData", () => {
  it("is deterministic for the same today", () => {
    expect(generateDemoData(TODAY)).toEqual(DEMO);
    expect(JSON.stringify(generateDemoData(TODAY))).toBe(JSON.stringify(DEMO));
  });

  it("starts at 111.5 kg on 2025-10-20 and ends at exactly 101 kg today", () => {
    for (const today of [TODAY, ...OTHER_TODAYS]) {
      const demo = generateDemoData(today);
      expect(demo.days[0]).toMatchObject({
        date: "2025-10-20",
        weightKg: 111.5,
      });
      expect(demo.days.at(-1)).toMatchObject({
        date: formatCalendarDate(today),
        weightKg: 101,
      });
    }
  });

  it("writes each date once, in order, never after today", () => {
    for (const today of [TODAY, ...OTHER_TODAYS]) {
      const dates = generateDemoData(today).days.map(dateOf);
      for (const [index, date] of dates.entries()) {
        expect(compareCalendarDates(date, today)).toBeLessThanOrEqual(0);
        const previous = dates[index - 1];
        if (previous !== undefined) {
          expect(compareCalendarDates(previous, date)).toBeLessThan(0);
        }
      }
    }
  });

  it("logs every one of the last 12 days, so the current streak is at least 12", () => {
    for (const today of [TODAY, ...OTHER_TODAYS]) {
      const dates = new Set(
        generateDemoData(today).days.map((day) => day.date),
      );
      for (let offset = 0; offset < 12; offset += 1) {
        expect(dates.has(formatCalendarDate(addDays(today, -offset)))).toBe(
          true,
        );
      }
    }
  });

  it("leaves about 5 % of the days unlogged", () => {
    const unlogged = 1 - DEMO.days.length / totalDays();
    expect(unlogged).toBeGreaterThan(0.02);
    expect(unlogged).toBeLessThan(0.08);
  });

  it("produces days and goals the domain rules accept", () => {
    for (const today of [TODAY, ...OTHER_TODAYS]) {
      const demo = generateDemoData(today);
      for (const day of demo.days) {
        const created = createDayLog(
          { ...day, date: dateOf(day) },
          new Date("2027-01-01T00:00:00Z"),
        );
        expect(created.ok, `${day.date} is rejected`).toBe(true);
      }
      expect(createGoals(demo.goals).ok).toBe(true);
    }
  });

  it('names the profile "Alex", a fictional name the domain rules accept', () => {
    expect(DEMO.profile).toEqual({
      displayName: "Alex",
      birthDate: null,
      heightCm: null,
    });
    expect(createProfile({ ...DEMO.profile, birthDate: null }, TODAY).ok).toBe(
      true,
    );
  });

  it("sets the goals around today", () => {
    expect(DEMO.goals).toEqual({
      weeklyDrinkLimit: 7,
      weeklyAlcoholFreeDays: 5,
      weeklyRunningKm: 20,
      weeklyEnglishEpisodes: 5,
      weeklyEnglishHours: 5,
      weeklyPagesRead: 100,
      weeklyNewSenses: 30,
      weeklyOutings: 2,
      weeklyGymSessions: 3,
      nightlySleepMinutes: 480,
      bedtime: "23:30",
      planStartDate: "2026-11-13",
      planStartWeightKg: 101,
      targetWeightKg: 80,
      targetWeightDate: "2027-11-13",
      weeklyWeightChangeKg: -0.4,
    });
  });

  it("refuses a today too close to the start of the demo", () => {
    expect(() => generateDemoData(unsafeCalendarDate(2025, 11, 24))).toThrow(
      "Demo data needs a today after 2025-11-24",
    );
  });
});

describe("the demo weight", () => {
  const weights = weightsOf(DEMO);

  it("is weighed on about 5 days out of 7", () => {
    const weighed = fractionOf(DEMO.days, (day) => day.weightKg !== null);
    expect(weighed).toBeGreaterThan(0.64);
    expect(weighed).toBeLessThan(0.79);
  });

  it.each([TODAY, ...OTHER_TODAYS])(
    "weighs every one of the last 7 days up to %o",
    (today) => {
      const finalWeek =
        generateDemoData(today).days.slice(-FINAL_APPROACH_DAYS);
      expect(
        finalWeek.map((day) => compareCalendarDates(today, dateOf(day))),
      ).toEqual([6, 5, 4, 3, 2, 1, 0]);
      expect(finalWeek.every((day) => day.weightKg !== null)).toBe(true);
    },
  );

  it.each([TODAY, ...OTHER_TODAYS])(
    "approaches 101 kg from above over the final week up to %o, without holding flat",
    (today) => {
      const finalWeights = generateDemoData(today)
        .days.slice(-FINAL_APPROACH_DAYS)
        .map((day) => day.weightKg ?? Number.NaN);
      const beforeToday = finalWeights.slice(0, -1);
      expect(finalWeights.at(-1)).toBe(101);
      for (const weightKg of beforeToday) {
        expect(weightKg).toBeGreaterThan(101);
      }
      expect(average(beforeToday.slice(0, 3))).toBeGreaterThan(
        average(beforeToday.slice(3)),
      );
      expect(new Set(beforeToday).size).toBeGreaterThanOrEqual(4);
    },
  );

  it("stays within about 0.4 kg of the trend", () => {
    const timeline = createDemoTimeline(TODAY);
    for (const { day, weightKg } of weights) {
      const index = timeline.lastIndex - daysAgo(day);
      expect(
        Math.abs(weightKg - trendWeightKg(index, timeline)),
      ).toBeLessThanOrEqual(0.46);
    }
  });

  it("drops faster over the last five weeks, by about 3.5 kg", () => {
    const fastPhaseStart = average(
      weights
        .filter(({ day }) => daysAgo(day) >= 35 && daysAgo(day) < 42)
        .map(({ weightKg }) => weightKg),
    );
    const yearStart = average(
      weights
        .filter(({ day }) => daysAgo(day) >= totalDays() - 7)
        .map(({ weightKg }) => weightKg),
    );
    const lastWeek = average(
      weights
        .filter(({ day }) => daysAgo(day) < 7)
        .map(({ weightKg }) => weightKg),
    );
    const fastLossPerDay = (fastPhaseStart - lastWeek) / 35;
    const slowLossPerDay = (yearStart - fastPhaseStart) / (totalDays() - 42);
    expect(fastPhaseStart - 101).toBeGreaterThan(3);
    expect(fastPhaseStart - 101).toBeLessThan(4.2);
    expect(fastLossPerDay).toBeGreaterThan(3 * slowLossPerDay);
    expect(slowLossPerDay).toBeGreaterThan(0);
  });
});

describe("the demo drinks", () => {
  it("has 4 to 10 glasses of 250 ml of water on every logged day", () => {
    for (const day of DEMO.days) {
      const water = day.drinks.filter((serving) => serving.type === "water");
      expect(water).toHaveLength(1);
      expect(water[0]?.sizeMl).toBe(250);
      expect(water[0]?.quantity).toBeGreaterThanOrEqual(4);
      expect(water[0]?.quantity).toBeLessThanOrEqual(10);
    }
  });

  it("has 1 to 4 cups of coffee on most days", () => {
    const coffees = DEMO.days.flatMap((day) =>
      day.drinks.filter((serving) => serving.type === "coffee"),
    );
    expect(coffees.length / DEMO.days.length).toBeGreaterThan(0.75);
    for (const coffee of coffees) {
      expect(coffee.quantity).toBeGreaterThanOrEqual(1);
      expect(coffee.quantity).toBeLessThanOrEqual(4);
    }
  });

  it("has soda, wine and spirits only occasionally", () => {
    for (const type of ["soda", "wine", "spirits"] as const) {
      const share = fractionOf(DEMO.days, (day) =>
        day.drinks.some((serving) => serving.type === type),
      );
      expect(share, type).toBeGreaterThan(0);
      expect(share, type).toBeLessThan(0.25);
    }
    const sodaSizes = new Set(
      DEMO.days.flatMap((day) =>
        day.drinks
          .filter((serving) => serving.type === "soda")
          .map((serving) => serving.sizeMl),
      ),
    );
    expect([...sodaSizes].sort()).toEqual([250, 330]);
  });

  it("has more beer on Friday and Saturday than on weekdays, on average", () => {
    const weekend = average(DEMO.days.filter(isWeekendNight).map(beerMlOf));
    const weekdays = average(
      DEMO.days.filter((day) => !isWeekendNight(day)).map(beerMlOf),
    );
    expect(weekend).toBeGreaterThan(3 * weekdays);
    expect(weekdays).toBeGreaterThan(0);
  });

  it("serves beer in 500 ml, sometimes 330 ml, 2 to 5 at a time on weekend nights", () => {
    const weekendBeers = DEMO.days
      .filter(isWeekendNight)
      .flatMap((day) =>
        day.drinks.filter((serving) => serving.type === "beer"),
      );
    for (const beer of weekendBeers) {
      expect([500, 330]).toContain(beer.sizeMl);
      expect(beer.quantity).toBeGreaterThanOrEqual(2);
      expect(beer.quantity).toBeLessThanOrEqual(5);
    }
    expect(
      fractionOf(weekendBeers, (beer) => beer.sizeMl === 500),
    ).toBeGreaterThan(0.6);
  });

  it("trends alcohol down, lowest over the last five weeks", () => {
    const weeklyUnits = (days: readonly ReplaceDayInput[]) =>
      (days.reduce((total, day) => total + unitsOf(day), 0) / days.length) * 7;
    const firstQuarter = weeklyUnits(
      DEMO.days.filter((day) => daysAgo(day) >= totalDays() * 0.75),
    );
    const beforeFastPhase = weeklyUnits(
      DEMO.days.filter((day) => daysAgo(day) >= 35 && daysAgo(day) < 126),
    );
    const lastFiveWeeks = weeklyUnits(
      DEMO.days.filter((day) => daysAgo(day) < 35),
    );
    expect(firstQuarter).toBeGreaterThan(beforeFastPhase);
    expect(beforeFastPhase).toBeGreaterThan(lastFiveWeeks);
  });
});

describe("the demo evenings out", () => {
  const evenings = DEMO.days.flatMap((day) =>
    day.outings.filter(isDemoEvening).map((evening) => ({ day, evening })),
  );

  it("happen about once a week, mostly on Friday or Saturday", () => {
    const perWeek = evenings.length / (totalDays() / 7);
    expect(perWeek).toBeGreaterThan(0.7);
    expect(perWeek).toBeLessThan(1.3);
    expect(
      fractionOf(evenings, ({ day }) => isWeekendNight(day)),
    ).toBeGreaterThan(0.7);
  });

  it("start between 19:00 and 22:00 and end after midnight about half the time", () => {
    for (const { evening } of evenings) {
      const start = parseMinuteOfDay(evening.start ?? "");
      expect(start.ok && start.value >= 19 * 60 && start.value <= 22 * 60).toBe(
        true,
      );
    }
    const afterMidnight = fractionOf(
      evenings,
      ({ evening }) => (evening.end ?? "") < (evening.start ?? ""),
    );
    expect(afterMidnight).toBeGreaterThan(0.3);
    expect(afterMidnight).toBeLessThan(0.7);
  });

  it("are described from a list of at least 15 fictional evenings", () => {
    expect(new Set(DEMO_EVENING_DESCRIPTIONS).size).toBeGreaterThanOrEqual(15);
    for (const { evening } of evenings) {
      expect(DEMO_EVENING_DESCRIPTIONS).toContain(evening.description);
    }
  });

  it("are at most one a day and name the people of their description", () => {
    for (const day of DEMO.days) {
      expect(day.outings.filter(isDemoEvening).length).toBeLessThanOrEqual(1);
    }
    for (const { evening } of evenings) {
      for (const name of evening.people) {
        expect(evening.description).toContain(name);
      }
    }
    expect(evenings.some(({ evening }) => evening.people.length > 1)).toBe(
      true,
    );
  });
});

describe("the demo daytime outings", () => {
  const daytime = DEMO.days.flatMap((day) =>
    day.outings
      .filter((outing) => !isDemoEvening(outing))
      .map((outing) => ({ day, outing })),
  );

  it("happen about once a week, mostly at the weekend", () => {
    const perWeek = daytime.length / (totalDays() / 7);
    expect(perWeek).toBeGreaterThan(0.6);
    expect(perWeek).toBeLessThan(1.4);
    expect(
      fractionOf(daytime, ({ day }) => isoWeekday(dateOf(day)) >= 6),
    ).toBeGreaterThan(0.45);
  });

  it("come from a list of fictional outings, before the evening of their day", () => {
    const descriptions = DEMO_DAYTIME_OUTINGS.map((text) => text.description);
    for (const { day, outing } of daytime) {
      expect(descriptions).toContain(outing.description);
      expect(day.outings[0]).toBe(outing);
    }
  });

  it("start between 10:00 and 15:00 and end the same day, when they have times", () => {
    for (const { outing } of daytime) {
      if (outing.start === null) {
        expect(outing.end).toBeNull();
        continue;
      }
      const start = parseMinuteOfDay(outing.start);
      expect(start.ok && start.value >= 10 * 60 && start.value <= 15 * 60).toBe(
        true,
      );
      if (outing.end !== null) {
        expect(outing.end > outing.start).toBe(true);
      }
    }
  });

  it("include outings without times, outings without an end and outings without people", () => {
    expect(daytime.some(({ outing }) => outing.start === null)).toBe(true);
    expect(
      daytime.some(
        ({ outing }) => outing.start !== null && outing.end === null,
      ),
    ).toBe(true);
    expect(daytime.some(({ outing }) => outing.people.length === 0)).toBe(true);
  });

  it("bring the same few people back, so that some are seen several times in a month", () => {
    const lastThirtyDays = new Set(
      Array.from({ length: 30 }, (_, index) =>
        formatCalendarDate(addDays(TODAY, -index)),
      ),
    );
    const counts = new Map<string, number>();
    for (const day of DEMO.days) {
      if (!lastThirtyDays.has(day.date)) {
        continue;
      }
      for (const outing of day.outings) {
        for (const name of outing.people) {
          counts.set(name, (counts.get(name) ?? 0) + 1);
        }
      }
    }
    expect(counts.size).toBeGreaterThanOrEqual(3);
    expect(Math.max(...counts.values())).toBeGreaterThanOrEqual(2);
  });

  it("bring a newcomer in the last weeks only, seen for the first time", () => {
    const named = DEMO.days.filter((day) =>
      day.outings.some((outing) => outing.people.includes(DEMO_NEWCOMER)),
    );

    expect(named.length).toBeGreaterThan(0);
    for (const day of named) {
      expect(daysBetween(dateOf(day), TODAY)).toBeLessThan(NEWCOMER_DAYS);
    }
  });

  it("leave the rest of the demo data as it was without them", () => {
    expect(DEMO.days.every((day) => day.outings.length <= 2)).toBe(true);
  });
});

describe("the demo mood, energy and memo", () => {
  it("scores mood and energy on about 90 % of logged days", () => {
    const scored = fractionOf(
      DEMO.days,
      (day) => day.mood !== null && day.energy !== null,
    );
    expect(scored).toBeGreaterThan(0.85);
    expect(scored).toBeLessThan(0.95);
    expect(
      DEMO.days.every((day) => (day.mood === null) === (day.energy === null)),
    ).toBe(true);
  });

  it("lowers energy the day after an evening with more than 4 units", () => {
    const afterHeavyEvening = new Set(
      DEMO.days
        .filter((day) => day.outings.some(isDemoEvening) && unitsOf(day) > 4)
        .map((day) => formatCalendarDate(addDays(dateOf(day), 1))),
    );
    const energies = (heavy: boolean) =>
      DEMO.days
        .filter((day) => afterHeavyEvening.has(day.date) === heavy)
        .flatMap((day) => (day.energy === null ? [] : [day.energy]));
    expect(energies(true).length).toBeGreaterThan(10);
    expect(average(energies(true))).toBeLessThan(
      average(energies(false)) - 0.5,
    );
  });

  it("lifts mood slightly on days with an evening out", () => {
    const moods = (out: boolean) =>
      DEMO.days
        .filter((day) => day.outings.some(isDemoEvening) === out)
        .flatMap((day) => (day.mood === null ? [] : [day.mood]));
    expect(average(moods(true))).toBeGreaterThan(average(moods(false)));
  });

  it("adds a memo on about 10 % of days, from a list of at least 15", () => {
    expect(new Set(DEMO_MEMOS).size).toBeGreaterThanOrEqual(15);
    const memos = DEMO.days.flatMap((day) =>
      day.memo === null ? [] : [day.memo],
    );
    expect(memos.length / DEMO.days.length).toBeGreaterThan(0.06);
    expect(memos.length / DEMO.days.length).toBeLessThan(0.14);
    for (const memo of memos) {
      expect(DEMO_MEMOS).toContain(memo);
    }
  });
});

describe("oneYearAfter", () => {
  it("keeps the day and month, or ends February on the 28th", () => {
    expect(oneYearAfter(unsafeCalendarDate(2026, 11, 13))).toEqual(
      unsafeCalendarDate(2027, 11, 13),
    );
    expect(oneYearAfter(unsafeCalendarDate(2028, 2, 29))).toEqual(
      unsafeCalendarDate(2029, 2, 28),
    );
  });
});
