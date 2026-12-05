import { describe, expect, it } from "vitest";
import { outingDay, soberDay } from "../../../test/score-days.js";
import {
  type CalendarDate,
  addDays,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import type { LearningLanguage } from "../learning/learning-values.js";
import type { ReadingMark } from "../learning/reading-progress.js";
import {
  type EpisodeViewing,
  englishEpisodesCriterion,
} from "./english-episodes-criterion.js";
import { outingsCriterion } from "./outings-criterion.js";
import { readingCriterion } from "./reading-criterion.js";
import { scoreWindowEndingOn } from "./score-window.js";
import { vocabularyCriterion } from "./vocabulary-criterion.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);
const WINDOW = scoreWindowEndingOn(SUNDAY);
const BEFORE_WINDOW = addDays(WINDOW.from, -1);
const FIRST_MONDAY = unsafeCalendarDate(2026, 10, 19);
const SECOND_MONDAY = unsafeCalendarDate(2026, 10, 26);
const THIRD_MONDAY = unsafeCalendarDate(2026, 11, 2);
const FOURTH_MONDAY = unsafeCalendarDate(2026, 11, 9);
const FULL_MONDAYS = [FIRST_MONDAY, SECOND_MONDAY, THIRD_MONDAY, FOURTH_MONDAY];

function viewing(
  day: CalendarDate,
  audioLanguage: LearningLanguage = "english",
): EpisodeViewing {
  return { day, audioLanguage };
}

function times<Item>(count: number, build: (index: number) => Item): Item[] {
  return Array.from({ length: count }, (_, index) => build(index));
}

function mark(day: CalendarDate, page: number): ReadingMark {
  return { day, page };
}

describe("the English episodes criterion", () => {
  it("scores nothing without a viewing and asks for 5 a week by default", () => {
    const criterion = englishEpisodesCriterion([], [], WINDOW, null);

    expect(criterion).toMatchObject({
      key: "englishEpisodes",
      points: 0,
      maximum: 120,
      inputs: { count: 0, weeklyTarget: 5, cappedCount: 0 },
    });
    expect(criterion.inputs.windowTarget).toBeCloseTo(150 / 7, 10);
  });

  it("counts the viewings with English audio and leaves the French ones out", () => {
    const criterion = englishEpisodesCriterion(
      [
        viewing(FOURTH_MONDAY),
        viewing(addDays(FOURTH_MONDAY, 1)),
        viewing(addDays(FOURTH_MONDAY, 2), "french"),
        viewing(addDays(FOURTH_MONDAY, 3), "french"),
      ],
      [],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(2);
    expect(criterion.points).toBeCloseTo((120 * 2) / (150 / 7), 10);
  });

  it("counts every rewatch, also on the same day", () => {
    const criterion = englishEpisodesCriterion(
      [
        viewing(THIRD_MONDAY),
        viewing(THIRD_MONDAY),
        viewing(addDays(THIRD_MONDAY, 4)),
      ],
      [],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(3);
    expect(criterion.inputs.cappedCount).toBe(3);
  });

  it("caps a week of binge watching at the weekly target", () => {
    const criterion = englishEpisodesCriterion(
      times(12, () => viewing(SECOND_MONDAY)),
      [],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(12);
    expect(criterion.inputs.cappedCount).toBe(5);
    expect(criterion.points).toBeCloseTo(28, 10);
  });

  it("reaches 120 with five episodes every week, the edge week prorated", () => {
    const criterion = englishEpisodesCriterion(
      [
        ...times(2, () => viewing(WINDOW.from)),
        ...FULL_MONDAYS.flatMap((monday) =>
          times(5, (index) => viewing(addDays(monday, index))),
        ),
      ],
      [],
      WINDOW,
      null,
    );

    expect(criterion.points).toBeCloseTo(120, 10);
  });

  it("ignores the viewings before the window and after its end", () => {
    const criterion = englishEpisodesCriterion(
      [viewing(BEFORE_WINDOW), viewing(addDays(SUNDAY, 1))],
      [],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(0);
  });

  it("adds a video as its duration over 40 minutes, on its day", () => {
    const criterion = englishEpisodesCriterion(
      [],
      [{ day: FOURTH_MONDAY, durationSeconds: 1200 }],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(0.5);
    expect(criterion.inputs.cappedCount).toBe(0.5);
    expect(criterion.points).toBeCloseTo((120 * 0.5) / (150 / 7), 10);
  });

  it("gives 40 minutes of video the points of one episode", () => {
    const episode = englishEpisodesCriterion(
      [viewing(THIRD_MONDAY)],
      [],
      WINDOW,
      null,
    );
    const video = englishEpisodesCriterion(
      [],
      [{ day: THIRD_MONDAY, durationSeconds: 40 * 60 }],
      WINDOW,
      null,
    );
    const twoShortVideos = englishEpisodesCriterion(
      [],
      [
        { day: THIRD_MONDAY, durationSeconds: 25 * 60 },
        { day: addDays(THIRD_MONDAY, 2), durationSeconds: 15 * 60 },
      ],
      WINDOW,
      null,
    );

    expect(video.points).toBe(episode.points);
    expect(twoShortVideos.points).toBeCloseTo(episode.points, 10);
  });

  it("caps the episodes and the videos of a week together", () => {
    const criterion = englishEpisodesCriterion(
      times(4, () => viewing(SECOND_MONDAY)),
      [{ day: addDays(SECOND_MONDAY, 3), durationSeconds: 2 * 60 * 60 }],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(7);
    expect(criterion.inputs.cappedCount).toBe(5);
  });

  it("only adds the time of the videos to the weeks that hold them", () => {
    const viewings = FULL_MONDAYS.flatMap((monday) =>
      times(2, () => viewing(monday)),
    );
    const before = englishEpisodesCriterion(viewings, [], WINDOW, null);
    const after = englishEpisodesCriterion(
      viewings,
      [{ day: addDays(FOURTH_MONDAY, 1), durationSeconds: 60 * 60 }],
      WINDOW,
      null,
    );

    expect(before.inputs.cappedCount).toBe(8);
    expect(after.inputs.cappedCount).toBe(9.5);
    expect(after.inputs.windowTarget).toBe(before.inputs.windowTarget);
    expect(after.inputs.weeklyTarget).toBe(before.inputs.weeklyTarget);
    expect(after.maximum).toBe(before.maximum);
  });

  it("counts a video watched twice twice, and leaves out one before the window", () => {
    const criterion = englishEpisodesCriterion(
      [],
      [
        { day: FIRST_MONDAY, durationSeconds: 1200 },
        { day: SECOND_MONDAY, durationSeconds: 1200 },
        { day: BEFORE_WINDOW, durationSeconds: 1200 },
      ],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(1);
  });

  it("follows an edited weekly target", () => {
    const viewings = FULL_MONDAYS.flatMap((monday) =>
      times(3, () => viewing(monday)),
    );
    const three = englishEpisodesCriterion(viewings, [], WINDOW, 3);
    const six = englishEpisodesCriterion(viewings, [], WINDOW, 6);

    expect(three.points).toBeCloseTo((120 * 12) / (90 / 7), 10);
    expect(six.points).toBeCloseTo((120 * 12) / (180 / 7), 10);
    expect(six.inputs.weeklyTarget).toBe(6);
  });
});

describe("the reading criterion", () => {
  it("scores nothing without a book and asks for 100 pages a week by default", () => {
    const criterion = readingCriterion([], WINDOW, null);

    expect(criterion).toMatchObject({
      key: "reading",
      points: 0,
      maximum: 120,
      inputs: { count: 0, weeklyTarget: 100, cappedCount: 0 },
    });
    expect(criterion.inputs.windowTarget).toBeCloseTo(3000 / 7, 10);
  });

  it("derives the pages read from the previous entry of the book", () => {
    const criterion = readingCriterion(
      [
        [
          mark(unsafeCalendarDate(2026, 10, 20), 40),
          mark(unsafeCalendarDate(2026, 10, 27), 70),
          mark(unsafeCalendarDate(2026, 11, 3), 95),
        ],
      ],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(95);
    expect(criterion.inputs.cappedCount).toBe(95);
    expect(criterion.points).toBeCloseTo((120 * 95) / (3000 / 7), 10);
  });

  it("derives from an entry made before the window without counting its pages", () => {
    const criterion = readingCriterion(
      [[mark(BEFORE_WINDOW, 200), mark(unsafeCalendarDate(2026, 10, 21), 230)]],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(30);
  });

  it("counts the first entry of a book from its first page, the week capped at the target", () => {
    const criterion = readingCriterion(
      [[mark(unsafeCalendarDate(2026, 11, 10), 300)]],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(300);
    expect(criterion.inputs.cappedCount).toBe(100);
    expect(criterion.points).toBeCloseTo(28, 10);
  });

  it("adds the pages of several books, whatever the order of their entries", () => {
    const tuesday = unsafeCalendarDate(2026, 11, 3);
    const criterion = readingCriterion(
      [[mark(addDays(tuesday, 2), 60), mark(tuesday, 20)], [mark(tuesday, 15)]],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(75);
  });

  it("reaches 120 with a hundred pages every week, the edge week prorated", () => {
    const criterion = readingCriterion(
      [
        [
          mark(BEFORE_WINDOW, 10),
          mark(WINDOW.from, 40),
          ...FULL_MONDAYS.map((monday, index) =>
            mark(monday, 140 + index * 100),
          ),
        ],
      ],
      WINDOW,
      null,
    );

    expect(criterion.points).toBeCloseTo(120, 10);
  });

  it("follows an edited weekly target", () => {
    const books = [[mark(unsafeCalendarDate(2026, 11, 10), 50)]];

    expect(readingCriterion(books, WINDOW, 50).points).toBeCloseTo(
      (120 * 50) / (1500 / 7),
      10,
    );
    expect(readingCriterion(books, WINDOW, 200).points).toBeCloseTo(
      (120 * 50) / (6000 / 7),
      10,
    );
  });
});

describe("the vocabulary criterion", () => {
  it("scores nothing without a new sense and asks for 30 a week by default", () => {
    const criterion = vocabularyCriterion([], WINDOW, null);

    expect(criterion).toMatchObject({
      key: "vocabulary",
      points: 0,
      maximum: 60,
      inputs: { count: 0, weeklyTarget: 30, cappedCount: 0 },
    });
    expect(criterion.inputs.windowTarget).toBeCloseTo(900 / 7, 10);
  });

  it("counts each new sense on its day", () => {
    const criterion = vocabularyCriterion(
      [
        unsafeCalendarDate(2026, 11, 3),
        unsafeCalendarDate(2026, 11, 3),
        unsafeCalendarDate(2026, 11, 12),
        BEFORE_WINDOW,
      ],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(3);
    expect(criterion.points).toBeCloseTo((60 * 3) / (900 / 7), 10);
  });

  it("caps a week at thirty senses and reaches 60 with thirty every week", () => {
    const burst = vocabularyCriterion(
      times(80, () => unsafeCalendarDate(2026, 11, 4)),
      WINDOW,
      null,
    );
    const regular = vocabularyCriterion(
      [
        ...times(9, () => WINDOW.from),
        ...FULL_MONDAYS.flatMap((monday) => times(30, () => monday)),
      ],
      WINDOW,
      null,
    );

    expect(burst.inputs.cappedCount).toBe(30);
    expect(burst.points).toBeCloseTo(14, 10);
    expect(regular.points).toBeCloseTo(60, 10);
  });

  it("follows an edited weekly target", () => {
    const days = times(10, () => unsafeCalendarDate(2026, 11, 4));

    expect(vocabularyCriterion(days, WINDOW, 10).points).toBeCloseTo(14, 10);
    expect(vocabularyCriterion(days, WINDOW, 20).points).toBeCloseTo(7, 10);
  });
});

describe("the outings criterion", () => {
  it("scores nothing without an outing and asks for 2 a week by default", () => {
    const criterion = outingsCriterion([soberDay(SUNDAY)], WINDOW, null);

    expect(criterion).toMatchObject({
      key: "outings",
      points: 0,
      maximum: 300,
      inputs: { count: 0, weeklyTarget: 2, cappedCount: 0 },
    });
    expect(criterion.inputs.windowTarget).toBeCloseTo(60 / 7, 10);
  });

  it("counts every outing of a day", () => {
    const criterion = outingsCriterion(
      [outingDay(unsafeCalendarDate(2026, 11, 7), 2)],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(2);
    expect(criterion.points).toBeCloseTo(70, 10);
  });

  it("gives 35 points for one outing in a full week", () => {
    const criterion = outingsCriterion(
      [outingDay(unsafeCalendarDate(2026, 11, 7))],
      WINDOW,
      null,
    );

    expect(criterion.points).toBeCloseTo(35, 10);
  });

  it("caps a week of six outings at two", () => {
    const criterion = outingsCriterion(
      times(6, (index) => outingDay(addDays(THIRD_MONDAY, index))),
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(6);
    expect(criterion.inputs.cappedCount).toBe(2);
    expect(criterion.points).toBeCloseTo(70, 10);
  });

  it("reaches 300 with two outings every week, the edge week prorated", () => {
    const criterion = outingsCriterion(
      [
        outingDay(WINDOW.from),
        ...FULL_MONDAYS.flatMap((monday) => [
          outingDay(monday),
          outingDay(addDays(monday, 5)),
        ]),
      ],
      WINDOW,
      null,
    );

    expect(criterion.points).toBeCloseTo(300, 10);
  });

  it("counts the first day of the window and ignores the days outside", () => {
    const criterion = outingsCriterion(
      [
        outingDay(WINDOW.from),
        outingDay(BEFORE_WINDOW),
        outingDay(addDays(SUNDAY, 1)),
      ],
      WINDOW,
      null,
    );

    expect(criterion.inputs.count).toBe(1);
  });

  it("follows an edited weekly target", () => {
    const days = [outingDay(unsafeCalendarDate(2026, 11, 7), 2)];

    expect(outingsCriterion(days, WINDOW, 1).points).toBeCloseTo(70, 10);
    expect(outingsCriterion(days, WINDOW, 2).points).toBeCloseTo(70, 10);
    expect(outingsCriterion(days, WINDOW, 4).points).toBeCloseTo(35, 10);
    expect(outingsCriterion(days, WINDOW, 4).inputs.weeklyTarget).toBe(4);
  });
});
