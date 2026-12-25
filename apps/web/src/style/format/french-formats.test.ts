import { describe, expect, it } from "vitest";
import { wordingOf } from "./wording";

const french = wordingOf("fr").formats;
const SATURDAY = new Date(2026, 11, 19);

function withPlainSpaces(text: string): string {
  return text.replace(/[\u00a0\u202f]/g, " ");
}

describe("French dates and times", () => {
  it.each([
    [french.formatDate(SATURDAY), "sam. 19 déc."],
    [french.formatDayMonth(SATURDAY), "19 déc."],
    [french.formatDayMonth(new Date(2026, 11, 1)), "1er déc."],
    [french.formatLongDate(SATURDAY), "sam. 19 déc. 2026"],
    [french.formatShortDate(SATURDAY), "19/12/2026"],
    [french.formatFullMonthYear(SATURDAY), "décembre 2026"],
    [french.formatFullDate(SATURDAY), "samedi 19 décembre 2026"],
    [french.formatDayInFull(new Date(2026, 11, 1)), "mardi 1er décembre"],
    [french.formatTime(new Date(2026, 11, 19, 7, 5)), "07:05"],
    [french.formatWeekNumber("2026-W46"), "S46"],
    [french.formatWeekName("2027-W01"), "Semaine 1"],
    [french.formatDayDistance(0), "Aujourd’hui"],
    [french.formatDayDistance(2), "Il y a 2 jours"],
    [
      french.formatTimeAgo(
        new Date(2026, 11, 18, 9, 5),
        new Date(2026, 11, 19, 14, 0),
      ),
      "le 18 déc. à 09:05",
    ],
    [
      french.formatCalendarRange(new Date(2026, 11, 1), SATURDAY),
      "1er – 19 déc. 2026",
    ],
  ])("writes %s", (text, expected) => {
    expect(text).toBe(expected);
  });
});

describe("French quantities", () => {
  it.each([
    [french.formatKilometres(1234.5), "1 234,5 km"],
    [french.formatWeight(81.25), "81,25 kg"],
    [french.formatWeightChange(-0.4), "−0,4 kg"],
    [french.formatWeightImpact(2), "2,0 kg"],
    [french.formatWeeklyWeightChange(-0.5), "−0,5 kg/semaine"],
    [french.formatSteps(9842), "9 842 pas"],
    [french.formatSteps(1), "1 pas"],
    [french.formatDrinks(1.5), "1,5 verre"],
    [french.formatDrinks(0), "0 verre"],
    [french.formatDrinks(3), "3 verres"],
    [french.formatDrinksOfMax(3, 10), "3 sur 10 max"],
    [french.formatStandardUnits(2.2), "≈ 2,2 unités standard"],
    [french.formatPercentage(0.445), "44,5 %"],
    [french.formatDuration(7 * 3600 + 12 * 60), "7 h 12 min"],
    [french.formatDateDifference(-3), "3 jours d’avance"],
    [french.formatDateDifference(30), "4 semaines de retard"],
    [french.formatTimeSpan("22:10", "07:05"), "22:10 à 07:05"],
    [french.formatBytes(1536), "1,5 Ko"],
    [french.formatOrdinal(1), "1er"],
    [french.formatOrdinal(12), "12e"],
  ])("writes %s", (text, expected) => {
    expect(withPlainSpaces(text)).toBe(expected);
  });

  it("keeps a figure and its unit on one line", () => {
    expect(french.formatKilometres(1234.5)).toBe("1\u202f234,5\u00a0km");
    expect(french.formatPercentage(0.44)).toBe("44\u00a0%");
  });

  it("agrees the kilograms lost, and leaves the kilograms gained", () => {
    expect(french.weightJourneyParts(3.2, 12, "lost")).toEqual({
      value: "3,2\u00a0kg perdus",
      valueRest: "sur 12",
    });
    expect(french.weightJourneyParts(1, 12, "lost").value).toBe(
      "1\u00a0kg perdu",
    );
    expect(french.weightJourneyParts(3, 12, "gained").value).toBe(
      "3\u00a0kg pris",
    );
  });
});

describe("French statistics", () => {
  it.each([
    [french.formatStatistic(12345, "steps"), "12 345 pas"],
    [french.formatStatistic(1.5, "drinks"), "1,5 verre"],
    [french.formatStatistic(3.4, "outOfFive"), "3,4 / 5"],
    [french.formatStatisticRange(1, 3, "drinks"), "1 à 3 verres"],
    [french.formatStatisticRange(4000, 12345, "steps"), "4 000 à 12 345 pas"],
    [french.formatStatisticRange(400, 2500, "metres"), "400 m à 2,5 km"],
    [french.formatShortStatistic(12345, "steps"), "12 345"],
  ])("writes %s", (text, expected) => {
    expect(withPlainSpaces(text)).toBe(expected);
  });
});

describe("French gym, learning, outings and routines", () => {
  it.each([
    [french.formatSessions(2, 3), "2 séances sur 3"],
    [
      french.formatGymDay({ exercises: 3, sets: 9, workouts: 2 }),
      "3 exercices · 9 séries · 2 séances",
    ],
    [french.formatRepsPerSide(10, "bras"), "20 rép. · 10 par bras"],
    [french.formatLoad(1392), "1 392 kg"],
    [french.formatEpisodesWatched(112, 201), "112 épisodes sur 201"],
    [french.formatBookProgress(142, 320), "142 pages sur 320"],
    [french.formatTimesMet(3), "Rencontré 3 fois"],
    [french.formatOutingCount(0), "Aucune sortie"],
    [french.formatWeeklyTarget("outings", 2), "2 sorties par semaine"],
    [
      french.formatWeeklyHabit("gym", 12, 3, 30),
      "12 séances en 30 jours · 3 par semaine",
    ],
    [french.formatEnglishWeekTotal(5400, 3), "1 h 30 min sur 3 h"],
    [french.formatDaysLeft(1), "expire demain"],
    [french.formatDaysLeft(-3), "a expiré il y a 3 jours"],
    [
      french.formatRoutineSentence("Yoga", {
        kind: "weekdays",
        weekdays: [2, 5],
        everyWeeks: 1,
        startTime: "19:00",
        endTime: null,
        endsOn: null,
      }),
      "Yoga, tous les mardis et vendredis à 19:00",
    ],
    [
      french.formatPlanRhythm({
        kind: "weekdays",
        weekdays: [1],
        everyWeeks: 2,
        startTime: null,
        endTime: null,
        endsOn: "2027-01-01",
      }),
      "Toutes les 2 semaines, le lundi, jusqu’au ven. 1er janv.",
    ],
    [
      french.formatPlanRhythm({
        kind: "frequency",
        period: "week",
        everyWeeks: 1,
        unit: "times",
        amount: 3,
      }),
      "3 fois par semaine",
    ],
  ])("writes %s", (text, expected) => {
    expect(withPlainSpaces(text)).toBe(expected);
  });
});

describe("one decimal", () => {
  it("keeps one decimal, a whole number included, with the sign of each language", () => {
    const english = wordingOf("en").formats;

    expect(
      [7, 7.25, 9.46].map((value) => english.formatOneDecimal(value)),
    ).toEqual(["7.0", "7.3", "9.5"]);
    expect([7, 9.46].map((value) => french.formatOneDecimal(value))).toEqual([
      "7,0",
      "9,5",
    ]);
  });
});
