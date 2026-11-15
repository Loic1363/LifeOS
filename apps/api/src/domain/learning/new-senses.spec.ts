import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { firstMetOn, newSenseDays } from "./new-senses.js";
import type { Sense, Sighting, Word } from "./vocabulary.js";

const MONDAY = unsafeCalendarDate(2026, 11, 9);
const TUESDAY = unsafeCalendarDate(2026, 11, 10);
const FRIDAY = unsafeCalendarDate(2026, 11, 13);

let lastId = 0;

function nextId(): number {
  lastId += 1;
  return lastId;
}

function sighting(day: CalendarDate): Sighting {
  return {
    id: nextId(),
    place: { kind: "book", bookId: 1, title: "Project Hail Mary", page: null },
    day,
    line: null,
    contextNote: null,
  };
}

function sense(...days: CalendarDate[]): Sense {
  return {
    id: nextId(),
    partOfSpeech: "verb",
    definition: null,
    translation: "calculer",
    example: null,
    source: "own",
    ownNote: null,
    sightings: days.map(sighting),
  };
}

function word(...senses: Sense[]): Word {
  return {
    id: nextId(),
    term: "work out",
    phonetic: null,
    audioId: null,
    sourceUrl: null,
    senses,
  };
}

function days(words: readonly Word[]): readonly string[] {
  return newSenseDays(words).map(formatCalendarDate);
}

describe("firstMetOn", () => {
  it("is the log day of the earliest sighting of a sense, whatever their order", () => {
    expect(firstMetOn(sense(FRIDAY, MONDAY, TUESDAY))).toEqual(MONDAY);
  });

  it("is nothing for a sense without a sighting", () => {
    expect(firstMetOn(sense())).toBeNull();
  });
});

describe("newSenseDays", () => {
  it("gives one day per sense: a new word counts once", () => {
    expect(days([word(sense(MONDAY))])).toEqual(["2026-11-09"]);
  });

  it("counts a new meaning of a known word on its own day", () => {
    expect(days([word(sense(MONDAY), sense(FRIDAY))])).toEqual([
      "2026-11-09",
      "2026-11-13",
    ]);
  });

  it("does not count a sense again when it is met again", () => {
    expect(days([word(sense(MONDAY, TUESDAY, FRIDAY))])).toEqual([
      "2026-11-09",
    ]);
  });

  it("counts the senses of every word and leaves out a sense never met", () => {
    expect(
      days([word(sense(TUESDAY)), word(sense()), word(sense(TUESDAY))]),
    ).toEqual(["2026-11-10", "2026-11-10"]);
  });

  it("gives nothing without a word", () => {
    expect(days([])).toEqual([]);
  });
});
