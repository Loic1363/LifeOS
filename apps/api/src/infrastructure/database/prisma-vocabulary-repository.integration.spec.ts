import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import type {
  NewSighting,
  NewWord,
  PlaceReference,
} from "../../application/learning/vocabulary-repository.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import type { SenseDetails } from "../../domain/learning/vocabulary.js";
import { PrismaBookRepository } from "./prisma-book-repository.js";
import { PrismaSeriesRepository } from "./prisma-series-repository.js";
import { PrismaVocabularyRepository } from "./prisma-vocabulary-repository.js";

const prisma = createTestPrismaClient();
const series = new PrismaSeriesRepository(prisma);
const books = new PrismaBookRepository(prisma);
const vocabulary = new PrismaVocabularyRepository(prisma);

const AUDIO = {
  mediaType: "audio/mpeg",
  content: new Uint8Array([73, 68, 51, 4, 0]),
};

const EXERCISE: SenseDetails = {
  partOfSpeech: "verb",
  definition: "To exercise, especially by lifting weights.",
  translation: "s'entraîner",
  example: "Do you work out?",
  source: "dictionary",
  ownNote: null,
};

const TURN_OUT_WELL: SenseDetails = {
  partOfSpeech: "verb",
  definition: null,
  translation: "bien se passer",
  example: null,
  source: "own",
  ownNote: "Said of a plan",
};

interface Places {
  readonly seriesId: number;
  readonly pilot: number;
  readonly diversityDay: number;
  readonly bookId: number;
}

async function addPlaces(): Promise<Places> {
  const office = await series.add({
    tvmazeId: 526,
    name: "The Office",
    premiered: null,
    ended: null,
    network: "NBC",
    tvmazeUrl: null,
    status: "in_progress",
    episodes: [
      { tvmazeId: 101, season: 1, number: 1, title: "Pilot", airDate: null },
      {
        tvmazeId: 102,
        season: 1,
        number: 2,
        title: "Diversity Day",
        airDate: null,
      },
    ],
    cover: null,
    takenAt: new Date("2026-11-14T10:00:00.000Z"),
  });
  const book = await books.add({
    openLibraryWorkKey: null,
    openLibraryEditionKey: null,
    title: "Bird Box",
    authors: ["Josh Malerman"],
    language: "english",
    pageCount: 305,
    status: "in_progress",
    finishedOn: null,
    cover: null,
  });
  const episodeId = (title: string): number =>
    office.episodes.find((episode) => episode.title === title)?.id ?? 0;
  return {
    seriesId: office.id,
    pilot: episodeId("Pilot"),
    diversityDay: episodeId("Diversity Day"),
    bookId: book.id,
  };
}

function sightingAt(
  place: PlaceReference,
  dayOfMonth: number,
  texts: Partial<NewSighting> = {},
): NewSighting {
  return {
    place,
    day: unsafeCalendarDate(2026, 11, dayOfMonth),
    line: null,
    contextNote: null,
    ...texts,
  };
}

function workOut(sighting: NewSighting): NewWord {
  return {
    term: "work out",
    normalizedTerm: "work out",
    phonetic: "/ˌwɝk ˈaʊt/",
    sourceUrl: "https://en.wiktionary.org/wiki/work out",
    audio: AUDIO,
    sense: EXERCISE,
    sighting,
  };
}

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaVocabularyRepository", () => {
  it("stores a word with its sense, its sighting in an episode and its pronunciation", async () => {
    const places = await addPlaces();

    const added = await vocabulary.add(
      workOut(
        sightingAt({ kind: "episode", episodeId: places.pilot }, 14, {
          line: "I'm working out today",
          contextNote: "Dwight at the gym",
        }),
      ),
    );

    expect(added).toMatchObject({
      term: "work out",
      phonetic: "/ˌwɝk ˈaʊt/",
      sourceUrl: "https://en.wiktionary.org/wiki/work out",
      senses: [
        {
          ...EXERCISE,
          sightings: [
            {
              place: {
                kind: "episode",
                seriesId: places.seriesId,
                seriesName: "The Office",
                episodeId: places.pilot,
                season: 1,
                number: 1,
                title: "Pilot",
              },
              day: unsafeCalendarDate(2026, 11, 14),
              line: "I'm working out today",
              contextNote: "Dwight at the gym",
            },
          ],
        },
      ],
    });
    expect(added.audioId).not.toBeNull();
    const audio = await vocabulary.findAudio(added.audioId ?? 0);
    expect(audio?.mediaType).toBe("audio/mpeg");
    expect([...(audio?.content ?? [])]).toEqual([73, 68, 51, 4, 0]);
    expect(await vocabulary.find(added.id)).toEqual(added);
    expect(await vocabulary.findByNormalizedTerm("work out")).toEqual(added);
    expect(await vocabulary.findByNormalizedTerm("workout")).toBeNull();
    expect(await vocabulary.find(added.id + 1)).toBeNull();
    expect(await vocabulary.findAudio(999)).toBeNull();
  });

  it("stores a word met in a book with a page, without pronunciation", async () => {
    const places = await addPlaces();

    const added = await vocabulary.add({
      ...workOut(
        sightingAt({ kind: "book", bookId: places.bookId, page: 54 }, 12),
      ),
      audio: null,
      phonetic: null,
      sourceUrl: null,
      sense: TURN_OUT_WELL,
    });

    expect(added.audioId).toBeNull();
    expect(added.senses[0]).toMatchObject({
      ...TURN_OUT_WELL,
      sightings: [
        {
          place: {
            kind: "book",
            bookId: places.bookId,
            title: "Bird Box",
            page: 54,
          },
        },
      ],
    });
  });

  it("refuses the same normalised term twice", async () => {
    const places = await addPlaces();
    const sighting = sightingAt(
      { kind: "episode", episodeId: places.pilot },
      14,
    );
    await vocabulary.add(workOut(sighting));

    await expect(
      vocabulary.add({ ...workOut(sighting), term: "Work Out" }),
    ).rejects.toThrow();
  });

  it("adds another meaning and another sighting to a stored word", async () => {
    const places = await addPlaces();
    const added = await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );
    const firstSense = added.senses[0]?.id ?? 0;

    expect(
      await vocabulary.addSense(
        added.id,
        TURN_OUT_WELL,
        sightingAt({ kind: "episode", episodeId: places.diversityDay }, 12),
      ),
    ).toBe(true);
    expect(
      await vocabulary.addSighting(
        firstSense,
        sightingAt({ kind: "book", bookId: places.bookId, page: null }, 13),
      ),
    ).toBe(true);
    expect(
      await vocabulary.addSense(
        added.id + 1,
        TURN_OUT_WELL,
        sightingAt({ kind: "episode", episodeId: places.pilot }, 12),
      ),
    ).toBe(false);
    expect(
      await vocabulary.addSighting(
        999,
        sightingAt({ kind: "episode", episodeId: places.pilot }, 12),
      ),
    ).toBe(false);

    const word = await vocabulary.find(added.id);
    expect(word?.senses.map((sense) => sense.translation)).toEqual([
      "s'entraîner",
      "bien se passer",
    ]);
    expect(word?.senses[0]?.sightings.map(({ place }) => place.kind)).toEqual([
      "episode",
      "book",
    ]);
    const found = await vocabulary.findSense(firstSense);
    expect(found?.wordId).toBe(added.id);
    expect(found?.sense.sightings).toHaveLength(2);
    expect(await vocabulary.findSense(999)).toBeNull();
  });

  it("rewrites a sense", async () => {
    const places = await addPlaces();
    const added = await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );
    const senseId = added.senses[0]?.id ?? 0;

    expect(
      await vocabulary.updateSense(senseId, {
        ...EXERCISE,
        translation: "faire du sport",
        ownNote: "à la salle",
        source: "own",
      }),
    ).toBe(true);
    expect(await vocabulary.updateSense(999, EXERCISE)).toBe(false);

    expect((await vocabulary.find(added.id))?.senses[0]).toMatchObject({
      translation: "faire du sport",
      ownNote: "à la salle",
      source: "own",
      definition: EXERCISE.definition,
    });
  });

  it("finds a sighting with its word, and rewrites its day, texts and page", async () => {
    const places = await addPlaces();
    const added = await vocabulary.add(
      workOut(
        sightingAt({ kind: "book", bookId: places.bookId, page: 54 }, 12, {
          line: "She ties the blindfold tighter.",
        }),
      ),
    );
    const sightingId = added.senses[0]?.sightings[0]?.id ?? 0;

    expect(await vocabulary.findSighting(sightingId)).toEqual({
      wordId: added.id,
      sighting: added.senses[0]?.sightings[0],
    });
    expect(await vocabulary.findSighting(999)).toBeNull();

    const edit = {
      day: unsafeCalendarDate(2026, 11, 3),
      line: null,
      contextNote: "Malorie, before the river",
      page: 61,
    };
    expect(await vocabulary.updateSighting(sightingId, edit)).toBe(true);
    expect(await vocabulary.updateSighting(999, edit)).toBe(false);

    expect((await vocabulary.find(added.id))?.senses[0]?.sightings).toEqual([
      {
        id: sightingId,
        place: {
          kind: "book",
          bookId: places.bookId,
          title: "Bird Box",
          page: 61,
        },
        day: edit.day,
        line: null,
        contextNote: "Malorie, before the river",
      },
    ]);
  });

  it("keeps the episode of a rewritten sighting", async () => {
    const places = await addPlaces();
    const added = await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );
    const sightingId = added.senses[0]?.sightings[0]?.id ?? 0;

    await vocabulary.updateSighting(sightingId, {
      day: unsafeCalendarDate(2026, 11, 4),
      line: "I'm working out today",
      contextNote: null,
      page: null,
    });

    expect((await vocabulary.findSighting(sightingId))?.sighting).toMatchObject(
      {
        place: { kind: "episode", episodeId: places.pilot },
        day: unsafeCalendarDate(2026, 11, 4),
        line: "I'm working out today",
      },
    );
  });

  it("lists every word, or the words met in a series, some episodes or a book", async () => {
    const places = await addPlaces();
    await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );
    await vocabulary.add({
      ...workOut(
        sightingAt({ kind: "book", bookId: places.bookId, page: 3 }, 11),
      ),
      term: "bummer",
      normalizedTerm: "bummer",
      audio: null,
    });

    const terms = async (
      scope?: Parameters<typeof vocabulary.list>[0],
    ): Promise<readonly string[]> =>
      (await vocabulary.list(scope)).map((word) => word.term);

    expect(await terms()).toEqual(["work out", "bummer"]);
    expect(await terms({ seriesId: places.seriesId })).toEqual(["work out"]);
    expect(await terms({ seriesId: places.seriesId + 1 })).toEqual([]);
    expect(await terms({ episodeIds: [places.pilot] })).toEqual(["work out"]);
    expect(await terms({ episodeIds: [places.diversityDay] })).toEqual([]);
    expect(await terms({ bookId: places.bookId })).toEqual(["bummer"]);
  });

  it("resolves an episode or a book, and nothing for an unknown place", async () => {
    const places = await addPlaces();

    expect(
      await vocabulary.resolvePlace({
        kind: "episode",
        episodeId: places.pilot,
      }),
    ).toMatchObject({
      kind: "episode",
      seriesName: "The Office",
      title: "Pilot",
    });
    expect(
      await vocabulary.resolvePlace({
        kind: "book",
        bookId: places.bookId,
        page: 9,
      }),
    ).toEqual({
      kind: "book",
      bookId: places.bookId,
      title: "Bird Box",
      page: 9,
    });
    expect(
      await vocabulary.resolvePlace({ kind: "episode", episodeId: 99_999 }),
    ).toBeNull();
    expect(
      await vocabulary.resolvePlace({
        kind: "book",
        bookId: 99_999,
        page: null,
      }),
    ).toBeNull();
  });

  it("deletes a sighting, a sense with its sightings, and a word with everything", async () => {
    const places = await addPlaces();
    const added = await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );
    await vocabulary.addSense(
      added.id,
      TURN_OUT_WELL,
      sightingAt({ kind: "episode", episodeId: places.diversityDay }, 12),
    );
    const stored = await vocabulary.find(added.id);
    const firstSighting = stored?.senses[0]?.sightings[0]?.id ?? 0;
    const secondSense = stored?.senses[1]?.id ?? 0;

    expect(await vocabulary.removeSighting(firstSighting)).toBe(true);
    expect(await vocabulary.removeSighting(firstSighting)).toBe(false);
    expect((await vocabulary.find(added.id))?.senses[0]?.sightings).toEqual([]);

    expect(await vocabulary.removeSense(secondSense)).toBe(true);
    expect(await vocabulary.removeSense(secondSense)).toBe(false);
    expect(await prisma.learningSighting.count()).toBe(0);

    expect(await vocabulary.remove(added.id)).toBe(true);
    expect(await vocabulary.remove(added.id)).toBe(false);
    expect(await prisma.learningWord.count()).toBe(0);
    expect(await prisma.learningSense.count()).toBe(0);
    expect(await prisma.learningWordAudio.count()).toBe(0);
  });

  it("removes every word with its pronunciation", async () => {
    const places = await addPlaces();
    await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );

    await vocabulary.removeAll();

    expect(await vocabulary.list()).toEqual([]);
    expect(await prisma.learningWordAudio.count()).toBe(0);
    expect(await prisma.learningSighting.count()).toBe(0);
  });
});

describe("sightings and the places they point to", () => {
  it("go with a removed series, and the word stays", async () => {
    const places = await addPlaces();
    const added = await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );
    await vocabulary.addSighting(
      added.senses[0]?.id ?? 0,
      sightingAt({ kind: "book", bookId: places.bookId, page: 7 }, 11),
    );

    expect(await series.remove(places.seriesId)).toBe(true);

    const word = await vocabulary.find(added.id);
    expect(word?.senses).toHaveLength(1);
    expect(word?.senses[0]?.sightings.map(({ place }) => place.kind)).toEqual([
      "book",
    ]);
  });

  it("go with a removed book, and the word stays", async () => {
    const places = await addPlaces();
    const added = await vocabulary.add(
      workOut(sightingAt({ kind: "book", bookId: places.bookId, page: 7 }, 11)),
    );

    expect(await books.remove(places.bookId)).toBe(true);

    expect((await vocabulary.find(added.id))?.senses[0]?.sightings).toEqual([]);
  });

  it("keep their episode through a refresh that no longer lists it", async () => {
    const places = await addPlaces();
    await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );

    await series.refresh(places.seriesId, {
      tvmazeId: 526,
      name: "The Office",
      premiered: null,
      ended: null,
      network: "NBC",
      tvmazeUrl: null,
      episodes: [],
      cover: null,
      takenAt: new Date("2026-11-20T08:30:00.000Z"),
    });

    const refreshed = await series.find(places.seriesId);
    expect(refreshed?.episodes.map((episode) => episode.title)).toEqual([
      "Pilot",
    ]);
  });

  it("are left alone when every series is removed for a new seeding", async () => {
    const places = await addPlaces();
    const added = await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );

    await series.removeAll();

    expect((await vocabulary.find(added.id))?.senses[0]?.sightings).toEqual([]);
  });

  it("are refused by the database without a place, with two places, or with a page outside a book", async () => {
    const places = await addPlaces();
    const added = await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );
    const senseId = added.senses[0]?.id ?? 0;
    const logDay = new Date("2026-11-14T00:00:00.000Z");

    await expect(
      prisma.learningSighting.create({ data: { senseId, logDay } }),
    ).rejects.toThrow();
    await expect(
      prisma.learningSighting.create({
        data: {
          senseId,
          logDay,
          episodeId: places.pilot,
          bookId: places.bookId,
        },
      }),
    ).rejects.toThrow();
    await expect(
      prisma.learningSighting.create({
        data: { senseId, logDay, episodeId: places.pilot, page: 3 },
      }),
    ).rejects.toThrow();
    await expect(
      prisma.learningSighting.create({
        data: { senseId, logDay, bookId: places.bookId, page: 0 },
      }),
    ).rejects.toThrow();
  });

  it("belong to senses the database refuses without a meaning or, for the dictionary, a definition", async () => {
    const places = await addPlaces();
    const added = await vocabulary.add(
      workOut(sightingAt({ kind: "episode", episodeId: places.pilot }, 10)),
    );

    await expect(
      prisma.learningSense.create({
        data: { wordId: added.id, partOfSpeech: "noun", source: "own" },
      }),
    ).rejects.toThrow();
    await expect(
      prisma.learningSense.create({
        data: {
          wordId: added.id,
          partOfSpeech: "noun",
          source: "dictionary",
          translation: "entraînement",
        },
      }),
    ).rejects.toThrow();
  });
});
