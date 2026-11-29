import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../src/domain/calendar/calendar-date.js";
import { EMPTY_GOALS } from "../src/domain/goals/goals.js";
import type { Workout, WorkoutSet } from "../src/domain/gym/workout.js";
import type { Viewing } from "../src/domain/learning/viewings.js";
import type {
  Sighting,
  SightingPlace,
  Word,
} from "../src/domain/learning/vocabulary.js";
import type { AchievementFamily } from "../src/domain/milestones/achievements/achievement.js";
import { FAMILY_RULES } from "../src/domain/milestones/achievements/family-rules.js";
import type {
  AchievementHistory,
  ReadBook,
} from "../src/domain/milestones/achievements/history.js";
import type { Parameters } from "../src/domain/milestones/achievements/parameters.js";
import { BUILT_IN_ROWS } from "./gym-records.js";

export const HISTORY_TODAY = unsafeCalendarDate(2026, 11, 17);

export function daysAgo(days: number): CalendarDate {
  return addDays(HISTORY_TODAY, -days);
}

export function historyWith(
  parts: Partial<AchievementHistory> = {},
): AchievementHistory {
  return {
    today: HISTORY_TODAY,
    days: [],
    sleeps: [],
    activities: [],
    workouts: [],
    exercises: BUILT_IN_ROWS,
    series: [],
    books: [],
    words: [],
    plans: [],
    goals: EMPTY_GOALS,
    scores: [],
    birthday: null,
    ...parts,
  };
}

export function pointsOf(
  family: AchievementFamily,
  history: AchievementHistory,
  parameters: Parameters = {},
): readonly (readonly [string, number])[] {
  return FAMILY_RULES[family]
    .series(history, parameters)
    .map((point) => [formatCalendarDate(point.date), point.value] as const);
}

export function historyWorkout(
  id: number,
  day: CalendarDate,
  sets: readonly WorkoutSet[],
): Workout {
  return {
    id,
    day,
    routineId: null,
    startMinute: null,
    durationSeconds: null,
    notes: null,
    sets,
  };
}

export function historyViewing(
  id: number,
  episodeId: number,
  day: CalendarDate,
  languages: Partial<Pick<Viewing, "audioLanguage" | "subtitles">> = {},
): Viewing {
  return {
    id,
    episodeId,
    day,
    audioLanguage: "english",
    subtitles: "english",
    ...languages,
  };
}

export function historyBook(
  id: number,
  parts: Partial<ReadBook> = {},
): ReadBook {
  return {
    id,
    language: "english",
    pageCount: 300,
    status: "in_progress",
    finishedOn: null,
    marks: [],
    ...parts,
  };
}

export function episodePlace(seriesId: number, episodeId = 1): SightingPlace {
  return {
    kind: "episode",
    seriesId,
    seriesName: "The Office",
    episodeId,
    season: 1,
    number: episodeId,
    title: "Pilot",
  };
}

export function bookPlace(bookId: number): SightingPlace {
  return { kind: "book", bookId, title: "Atomic Habits", page: null };
}

let nextSightingId = 1;

export function historyWord(
  id: number,
  sightings: readonly (readonly [SightingPlace, CalendarDate])[],
): Word {
  return {
    id,
    term: `word-${String(id)}`,
    phonetic: null,
    audioId: null,
    sourceUrl: null,
    senses: [
      {
        id,
        partOfSpeech: "noun",
        definition: "a meaning",
        translation: "un sens",
        example: null,
        ownNote: null,
        source: "dictionary",
        sightings: sightings.map(([place, day]): Sighting => {
          nextSightingId += 1;
          return {
            id: nextSightingId,
            place,
            day,
            line: null,
            contextNote: null,
          };
        }),
      },
    ],
  };
}
