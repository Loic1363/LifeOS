import {
  type BookDetail,
  type BookVocabulary,
  type SeriesDetail,
  type SeriesVocabulary,
  type WordDetail,
  bookDetailSchema,
  bookVocabularySchema,
  seriesDetailSchema,
  seriesListResponseSchema,
  seriesVocabularySchema,
  wordDetailSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  type LearningTestApi,
  THE_OFFICE_TVMAZE_ID,
  WORK_OUT_AUDIO_URL,
  startLearningTestApi,
} from "../../../test/learning-test-api.js";
import { parseBody } from "../../../test/response-body.js";

const NOW = new Date("2026-11-14T10:00:00Z");

let context: LearningTestApi;

beforeEach(async () => {
  context = await startLearningTestApi(NOW);
});

afterEach(async () => {
  await context.api.app.close();
});

function server() {
  return context.api.server;
}

async function addTheOffice(): Promise<SeriesDetail> {
  const response = await request(server())
    .post("/api/learning/series")
    .send({ tvmazeId: THE_OFFICE_TVMAZE_ID })
    .expect(201);
  return parseBody(response, seriesDetailSchema);
}

async function addBirdBox(): Promise<BookDetail> {
  const response = await request(server())
    .post("/api/learning/books")
    .send({
      source: "manual",
      title: "Bird Box",
      authors: ["Josh Malerman"],
      language: "english",
      pageCount: 305,
    })
    .expect(201);
  return parseBody(response, bookDetailSchema);
}

function episodeId(series: SeriesDetail, season: number, number: number) {
  return (
    series.seasons
      .find((candidate) => candidate.number === season)
      ?.episodes.find((episode) => episode.number === number)?.id ?? 0
  );
}

interface SightingTexts {
  readonly day?: string;
  readonly line?: string;
  readonly contextNote?: string;
}

function inEpisode(id: number, texts: SightingTexts = {}) {
  return {
    place: { kind: "episode", episodeId: id },
    line: null,
    contextNote: null,
    ...texts,
  };
}

function inBook(
  bookId: number,
  page: number | null,
  texts: SightingTexts = {},
) {
  return {
    place: { kind: "book", bookId, page },
    line: null,
    contextNote: null,
    ...texts,
  };
}

function ownWord(
  term: string,
  translation: string,
  sighting: Record<string, unknown>,
  ownNote: string | null = null,
) {
  return {
    term,
    phonetic: null,
    pronunciationSource: null,
    sourceUrl: null,
    sense: {
      partOfSpeech: "adjective",
      definition: null,
      translation,
      example: null,
      ownNote,
      source: "own",
    },
    sighting,
  };
}

function workOut(sighting: Record<string, unknown>) {
  return {
    term: "work out",
    phonetic: "/ˌwɝk ˈaʊt/",
    pronunciationSource: WORK_OUT_AUDIO_URL,
    sourceUrl: "https://en.wiktionary.org/wiki/work%20out",
    sense: {
      partOfSpeech: "verb",
      definition: "(intransitive) To exercise, especially by lifting weights.",
      translation: "s'entraîner",
      example: null,
      ownNote: "à la salle",
      source: "dictionary",
    },
    sighting,
  };
}

async function addWord(body: Record<string, unknown>): Promise<WordDetail> {
  const response = await request(server())
    .post("/api/learning/vocabulary/words")
    .send(body)
    .expect(201);
  return parseBody(response, wordDetailSchema);
}

async function meetAgain(
  word: WordDetail,
  sighting: Record<string, unknown>,
): Promise<void> {
  await request(server())
    .post(
      `/api/learning/vocabulary/senses/${String(word.senses[0]?.id ?? 0)}/sightings`,
    )
    .send(sighting)
    .expect(201);
}

async function seriesVocabularyOf(id: number): Promise<SeriesVocabulary> {
  const response = await request(server())
    .get(`/api/learning/series/${String(id)}/vocabulary`)
    .expect(200);
  return parseBody(response, seriesVocabularySchema);
}

async function bookVocabularyOf(id: number): Promise<BookVocabulary> {
  const response = await request(server())
    .get(`/api/learning/books/${String(id)}/vocabulary`)
    .expect(200);
  return parseBody(response, bookVocabularySchema);
}

describe("GET /api/learning/series/:id/vocabulary", () => {
  it("groups the sightings by season and episode, each with its word and the sense met there", async () => {
    const office = await addTheOffice();
    const salesmen = episodeId(office, 3, 13);
    const word = await addWord(
      workOut(
        inEpisode(salesmen, {
          day: "2026-11-12",
          line: "I'm working out today",
          contextNote: "Dwight, about the gym of the office park",
        }),
      ),
    );
    const awkward = await addWord(
      ownWord("Awkward", "gênant", inEpisode(salesmen, { day: "2026-11-10" })),
    );

    const vocabulary = await seriesVocabularyOf(office.id);
    const thirdSeason = vocabulary.seasons.find(
      (season) => season.number === 3,
    );
    const episode = thirdSeason?.episodes.find(
      (candidate) => candidate.id === salesmen,
    );

    expect(vocabulary).toMatchObject({
      seriesId: office.id,
      name: "The Office",
      coverUrl: office.coverUrl,
      totals: { words: 2, sightings: 2, episodes: 1 },
      latestViewingSeason: null,
    });
    expect(thirdSeason?.wordCount).toBe(2);
    expect(episode).toEqual({
      id: salesmen,
      number: 13,
      title: "Traveling Salesmen",
      wordCount: 2,
      entries: [
        {
          sightingId: awkward.senses[0]?.sightings[0]?.id,
          day: "2026-11-10",
          line: null,
          contextNote: null,
          word: {
            id: awkward.id,
            term: "Awkward",
            phonetic: null,
            audioUrl: null,
          },
          sense: {
            id: awkward.senses[0]?.id,
            partOfSpeech: "adjective",
            translation: "gênant",
            ownNote: null,
          },
        },
        {
          sightingId: word.senses[0]?.sightings[0]?.id,
          day: "2026-11-12",
          line: "I'm working out today",
          contextNote: "Dwight, about the gym of the office park",
          word: {
            id: word.id,
            term: "work out",
            phonetic: "/ˌwɝk ˈaʊt/",
            audioUrl: word.audioUrl,
          },
          sense: {
            id: word.senses[0]?.id,
            partOfSpeech: "verb",
            translation: "s'entraîner",
            ownNote: "à la salle",
          },
        },
      ],
    });
    expect(word.audioUrl).not.toBeNull();
  });

  it("lists every episode of every season, those without words included", async () => {
    const office = await addTheOffice();
    await addWord(
      ownWord("bummer", "déception", inEpisode(episodeId(office, 2, 1))),
    );

    const vocabulary = await seriesVocabularyOf(office.id);

    expect(vocabulary.seasons.map((season) => season.episodes.length)).toEqual([
      6, 22, 25, 19, 28, 26, 27, 24, 25,
    ]);
    expect(vocabulary.seasons.map((season) => season.wordCount)).toEqual([
      0, 1, 0, 0, 0, 0, 0, 0, 0,
    ]);
    expect(vocabulary.seasons[0]?.episodes[0]).toEqual({
      id: episodeId(office, 1, 1),
      number: 1,
      title: "Pilot",
      wordCount: 0,
      entries: [],
    });
  });

  it("counts a word met twice once, and both sightings", async () => {
    const office = await addTheOffice();
    const pilot = episodeId(office, 1, 1);
    const word = await addWord(workOut(inEpisode(pilot)));
    await meetAgain(word, inEpisode(pilot));
    await meetAgain(word, inEpisode(episodeId(office, 1, 2)));

    const vocabulary = await seriesVocabularyOf(office.id);
    const [firstSeason] = vocabulary.seasons;

    expect(vocabulary.totals).toEqual({ words: 1, sightings: 3, episodes: 2 });
    expect(firstSeason?.wordCount).toBe(1);
    expect(firstSeason?.episodes[0]?.wordCount).toBe(1);
    expect(firstSeason?.episodes[0]?.entries).toHaveLength(2);
  });

  it("names the season of the latest viewing", async () => {
    const office = await addTheOffice();
    await request(server())
      .post(`/api/learning/series/${String(office.id)}/viewings`)
      .send({ episodeId: episodeId(office, 4, 2), day: "2026-11-12" })
      .expect(201);
    await request(server())
      .post(`/api/learning/series/${String(office.id)}/viewings`)
      .send({ episodeId: episodeId(office, 2, 5), day: "2026-11-13" })
      .expect(201);

    expect((await seriesVocabularyOf(office.id)).latestViewingSeason).toBe(2);
  });

  it("leaves out the words met in a book", async () => {
    const office = await addTheOffice();
    const book = await addBirdBox();
    const word = await addWord(workOut(inEpisode(episodeId(office, 1, 1))));
    await meetAgain(word, inBook(book.id, 12));
    await addWord(ownWord("blindfold", "bandeau", inBook(book.id, 3)));

    expect((await seriesVocabularyOf(office.id)).totals).toEqual({
      words: 1,
      sightings: 1,
      episodes: 1,
    });
  });

  it("answers 404 for an unknown series and 400 for a malformed identifier", async () => {
    await request(server())
      .get("/api/learning/series/99/vocabulary")
      .expect(404);
    await request(server())
      .get("/api/learning/series/abc/vocabulary")
      .expect(400);
  });
});

describe("GET /api/learning/books/:id/vocabulary", () => {
  it("lists the sightings by page, those without a page last, with word and sense", async () => {
    const book = await addBirdBox();
    const late = await addWord(
      ownWord(
        "dread",
        "effroi",
        inBook(book.id, 80, { day: "2026-11-10", line: "A dread she knew." }),
      ),
    );
    await addWord(ownWord("oar", "rame", inBook(book.id, null)));
    await addWord(ownWord("blindfold", "bandeau", inBook(book.id, 12)));
    await meetAgain(late, inBook(book.id, 12, { day: "2026-11-09" }));

    const vocabulary = await bookVocabularyOf(book.id);

    expect(vocabulary).toMatchObject({
      bookId: book.id,
      title: "Bird Box",
      authors: ["Josh Malerman"],
      coverUrl: null,
      totals: { words: 3, sightings: 4 },
    });
    expect(
      vocabulary.entries.map((entry) => [entry.page, entry.word.term]),
    ).toEqual([
      [12, "dread"],
      [12, "blindfold"],
      [80, "dread"],
      [null, "oar"],
    ]);
    expect(vocabulary.entries[2]).toEqual({
      sightingId: late.senses[0]?.sightings[0]?.id,
      day: "2026-11-10",
      line: "A dread she knew.",
      contextNote: null,
      page: 80,
      word: { id: late.id, term: "dread", phonetic: null, audioUrl: null },
      sense: {
        id: late.senses[0]?.id,
        partOfSpeech: "adjective",
        translation: "effroi",
        ownNote: null,
      },
    });
  });

  it("is empty for a book without words and leaves out the words of a series", async () => {
    const office = await addTheOffice();
    const book = await addBirdBox();
    await addWord(workOut(inEpisode(episodeId(office, 1, 1))));

    expect(await bookVocabularyOf(book.id)).toEqual({
      bookId: book.id,
      title: "Bird Box",
      authors: ["Josh Malerman"],
      coverUrl: null,
      totals: { words: 0, sightings: 0 },
      entries: [],
    });
  });

  it("answers 404 for an unknown book and 400 for a malformed identifier", async () => {
    await request(server())
      .get("/api/learning/books/99/vocabulary")
      .expect(404);
    await request(server()).get("/api/learning/books/0/vocabulary").expect(400);
  });
});

describe("the series of the library", () => {
  it("carry the number of distinct words met in them", async () => {
    const office = await addTheOffice();
    const book = await addBirdBox();
    const word = await addWord(workOut(inEpisode(episodeId(office, 1, 1))));
    await meetAgain(word, inEpisode(episodeId(office, 1, 2)));
    await addWord(
      ownWord("Awkward", "gênant", inEpisode(episodeId(office, 3, 13))),
    );
    await addWord(ownWord("blindfold", "bandeau", inBook(book.id, 3)));

    const list = await request(server())
      .get("/api/learning/series")
      .expect(200);
    const detail = await request(server())
      .get(`/api/learning/series/${String(office.id)}`)
      .expect(200);

    expect(
      parseBody(list, seriesListResponseSchema).series.map((series) => [
        series.name,
        series.wordCount,
      ]),
    ).toEqual([["The Office", 2]]);
    expect(parseBody(detail, seriesDetailSchema).wordCount).toBe(2);
  });

  it("carry no word before one is noted", async () => {
    await addTheOffice();

    const list = await request(server())
      .get("/api/learning/series")
      .expect(200);

    expect(parseBody(list, seriesListResponseSchema).series[0]?.wordCount).toBe(
      0,
    );
  });
});
