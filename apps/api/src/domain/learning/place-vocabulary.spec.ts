import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import type { Episode } from "./episodes.js";
import {
  type MetSighting,
  bookVocabulary,
  seriesVocabulary,
  wordsMetInSeries,
} from "./place-vocabulary.js";
import type {
  BookPlace,
  EpisodePlace,
  Sense,
  Sighting,
  SightingPlace,
  Word,
} from "./vocabulary.js";

const OFFICE = 1;
const FRIENDS = 2;
const BIRD_BOX = 7;

function episode(id: number, season: number, number: number): Episode {
  return {
    id,
    season,
    number,
    title: `S${String(season)} E${String(number)}`,
    airDate: null,
  };
}

const PILOT = episode(101, 1, 1);
const DIVERSITY_DAY = episode(102, 1, 2);
const THE_DUNDIES = episode(201, 2, 1);
const SPECIAL = episode(901, 0, 1);
const OFFICE_EPISODES = [THE_DUNDIES, PILOT, SPECIAL, DIVERSITY_DAY];

function inOffice(of: Episode): EpisodePlace {
  return {
    kind: "episode",
    seriesId: OFFICE,
    seriesName: "The Office",
    episodeId: of.id,
    season: of.season,
    number: of.number,
    title: of.title,
  };
}

const FRIENDS_PILOT: EpisodePlace = {
  kind: "episode",
  seriesId: FRIENDS,
  seriesName: "Friends",
  episodeId: 900,
  season: 1,
  number: 1,
  title: "The Pilot",
};

function birdBox(page: number | null): BookPlace {
  return { kind: "book", bookId: BIRD_BOX, title: "Bird Box", page };
}

function sighting(id: number, place: SightingPlace, day: number): Sighting {
  return {
    id,
    place,
    day: unsafeCalendarDate(2026, 11, day),
    line: null,
    contextNote: null,
  };
}

function sense(
  id: number,
  translation: string,
  sightings: readonly Sighting[],
): Sense {
  return {
    id,
    partOfSpeech: "verb",
    definition: "A definition.",
    translation,
    example: null,
    ownNote: null,
    source: "dictionary",
    sightings,
  };
}

function word(id: number, term: string, senses: readonly Sense[]): Word {
  return { id, term, phonetic: null, audioId: null, sourceUrl: null, senses };
}

const WORK_OUT = word(1, "work out", [
  sense(11, "s'entraîner", [
    sighting(301, inOffice(PILOT), 12),
    sighting(305, FRIENDS_PILOT, 12),
  ]),
  sense(12, "bien se passer", [
    sighting(302, inOffice(PILOT), 10),
    sighting(306, inOffice(THE_DUNDIES), 13),
  ]),
]);
const AWKWARD = word(2, "awkward", [
  sense(21, "gênant", [
    sighting(303, inOffice(PILOT), 12),
    sighting(307, birdBox(null), 9),
  ]),
]);
const BUMMER = word(3, "bummer", [
  sense(31, "déception", [
    sighting(304, inOffice(DIVERSITY_DAY), 11),
    sighting(308, birdBox(80), 8),
    sighting(309, birdBox(12), 14),
  ]),
]);
const DREAD = word(4, "dread", [
  sense(41, "effroi", [
    sighting(310, birdBox(12), 9),
    sighting(311, birdBox(null), 8),
  ]),
]);
const NEVERTHELESS = word(5, "nevertheless", [sense(51, "néanmoins", [])]);
const WORDS = [WORK_OUT, AWKWARD, BUMMER, DREAD, NEVERTHELESS];

function sightingIds(met: readonly MetSighting[]): readonly number[] {
  return met.map((entry) => entry.sighting.id);
}

describe("the vocabulary of a series", () => {
  const vocabulary = seriesVocabulary(OFFICE_EPISODES, WORDS);

  it("lists every season and every episode in order, with or without words", () => {
    expect(
      vocabulary.seasons.map((season) => [
        season.number,
        season.episodes.map(({ episode }) => episode.id),
      ]),
    ).toEqual([
      [0, [901]],
      [1, [101, 102]],
      [2, [201]],
    ]);
    expect(vocabulary.seasons[0]?.episodes[0]).toEqual({
      episode: SPECIAL,
      wordCount: 0,
      met: [],
    });
  });

  it("lists the sightings of an episode from the oldest to the newest, each with its word and sense", () => {
    const pilot = vocabulary.seasons[1]?.episodes[0];

    expect(sightingIds(pilot?.met ?? [])).toEqual([302, 301, 303]);
    expect(pilot?.met[0]).toEqual({
      word: WORK_OUT,
      sense: WORK_OUT.senses[1],
      sighting: WORK_OUT.senses[1]?.sightings[0],
    });
  });

  it("counts a word once per episode and once per season, whatever its sightings", () => {
    const [, first, second] = vocabulary.seasons;

    expect(first?.episodes.map((entry) => entry.wordCount)).toEqual([2, 1]);
    expect(first?.wordCount).toBe(3);
    expect(second?.wordCount).toBe(1);
  });

  it("totals the distinct words, the sightings and the episodes with words", () => {
    expect(vocabulary.totals).toEqual({ words: 3, sightings: 5, episodes: 3 });
  });

  it("leaves out the sightings of other series and of books", () => {
    const everySighting = vocabulary.seasons.flatMap((season) =>
      season.episodes.flatMap(({ met }) => sightingIds(met)),
    );

    expect(everySighting).not.toContain(305);
    expect(everySighting).not.toContain(307);
  });

  it("is empty for a series without words or without episodes", () => {
    expect(seriesVocabulary(OFFICE_EPISODES, [NEVERTHELESS]).totals).toEqual({
      words: 0,
      sightings: 0,
      episodes: 0,
    });
    expect(seriesVocabulary([], WORDS)).toEqual({
      totals: { words: 0, sightings: 0, episodes: 0 },
      seasons: [],
    });
  });
});

describe("the vocabulary of a book", () => {
  it("is ordered by page, then from the oldest sighting, with unknown pages last", () => {
    expect(sightingIds(bookVocabulary(WORDS, BIRD_BOX).met)).toEqual([
      310, 309, 308, 311, 307,
    ]);
  });

  it("totals the distinct words and the sightings", () => {
    expect(bookVocabulary(WORDS, BIRD_BOX).totals).toEqual({
      words: 3,
      sightings: 5,
    });
  });

  it("is empty for another book", () => {
    expect(bookVocabulary(WORDS, 8)).toEqual({
      totals: { words: 0, sightings: 0 },
      met: [],
    });
  });
});

describe("the words met in a series", () => {
  it("are counted once each", () => {
    expect(wordsMetInSeries(WORDS, OFFICE)).toBe(3);
    expect(wordsMetInSeries(WORDS, FRIENDS)).toBe(1);
    expect(wordsMetInSeries(WORDS, 3)).toBe(0);
  });
});
