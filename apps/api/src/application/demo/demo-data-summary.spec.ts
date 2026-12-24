import { generateDemoLearning } from "./demo-learning.js";
import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { DEFAULT_CALENDAR } from "../../domain/calendars/user-calendar.js";
import type { ReplaceDayInput } from "../day-log/replace-day.js";
import { summarizeDemoData } from "./demo-data-summary.js";
import { demoGoals, generateDemoData } from "./generate-demo-data.js";
import { DEMO_PROFILE } from "./demo-profile.js";

const TODAY = unsafeCalendarDate(2026, 11, 13);
const NO_GARMIN = { dailySummaries: [], sleeps: [], activities: [] };

function day(date: string, weightKg: number | null): ReplaceDayInput {
  return {
    date,
    weightKg,
    drinks: [],
    drinkTimes: { beer: [], wine: [], spirits: [] },
    outings: [],
    mood: 3,
    energy: null,
    memo: null,
  };
}

describe("summarizeDemoData", () => {
  it("counts the days and names the range, the outer weights and the goals", () => {
    const summary = summarizeDemoData({
      today: TODAY,
      days: [
        day("2026-11-10", null),
        day("2026-11-11", 102.4),
        day("2026-11-12", 101.8),
        day("2026-11-13", null),
      ],
      goals: demoGoals(TODAY),
      garmin: NO_GARMIN,
      calendar: { details: DEFAULT_CALENDAR, events: [] },
      learning: generateDemoLearning(TODAY),
      vocabulary: [],
      gym: { routines: [], workouts: [] },
      plans: [],
      profile: DEMO_PROFILE,
    });
    expect(summary).toEqual({
      daysWritten: 4,
      firstDate: "2026-11-10",
      lastDate: "2026-11-13",
      firstWeight: { date: "2026-11-11", weightKg: 102.4 },
      lastWeight: { date: "2026-11-12", weightKg: 101.8 },
      goals: demoGoals(TODAY),
      garmin: { dailySummaries: 0, nights: 0, runs: 0 },
      calendar: { name: "My calendar", events: 0 },
      learning: {
        series: "The Office",
        episodes: 72,
        viewings: 43,
        books: 4,
        videos: 3,
      },
      vocabulary: { words: 0, senses: 0, sightings: 0 },
      gym: { routines: 0, workouts: 0, sets: 0 },
      plans: { plans: 0, occurrences: 0 },
    });
  });

  it("counts the plans and the occurrences that were settled or postponed", () => {
    const { plans } = summarizeDemoData(generateDemoData(TODAY));

    expect(plans.plans).toBe(9);
    expect(plans.occurrences).toBeGreaterThan(plans.plans);
  });

  it("counts the words, senses and sightings of the generated vocabulary", () => {
    expect(summarizeDemoData(generateDemoData(TODAY)).vocabulary).toEqual({
      words: 26,
      senses: 27,
      sightings: 36,
    });
  });

  it("summarizes the generated demo data from 111.5 kg to 101 kg", () => {
    const summary = summarizeDemoData(generateDemoData(TODAY));
    expect(summary.firstDate).toBe("2025-10-20");
    expect(summary.lastDate).toBe("2026-11-13");
    expect(summary.firstWeight).toEqual({
      date: "2025-10-20",
      weightKg: 111.5,
    });
    expect(summary.lastWeight).toEqual({ date: "2026-11-13", weightKg: 101 });
  });

  it("names the one demo calendar and counts its events", () => {
    expect(summarizeDemoData(generateDemoData(TODAY)).calendar).toEqual({
      name: "My calendar",
      events: 17,
    });
  });

  it("refuses demo data without days or weights", () => {
    expect(() =>
      summarizeDemoData({
        today: TODAY,
        days: [],
        goals: demoGoals(TODAY),
        garmin: NO_GARMIN,
        calendar: { details: DEFAULT_CALENDAR, events: [] },
        learning: generateDemoLearning(TODAY),
        vocabulary: [],
        gym: { routines: [], workouts: [] },
        plans: [],
        profile: DEMO_PROFILE,
      }),
    ).toThrow("The demo data has no day");
    expect(() =>
      summarizeDemoData({
        today: TODAY,
        days: [day("2026-11-13", null)],
        goals: demoGoals(TODAY),
        garmin: NO_GARMIN,
        calendar: { details: DEFAULT_CALENDAR, events: [] },
        learning: generateDemoLearning(TODAY),
        vocabulary: [],
        gym: { routines: [], workouts: [] },
        plans: [],
        profile: DEMO_PROFILE,
      }),
    ).toThrow("The demo data has no weight");
  });
});
