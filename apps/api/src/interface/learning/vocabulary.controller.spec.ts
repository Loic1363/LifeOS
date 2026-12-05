import {
  type BookDetail,
  type LookupSense,
  type VocabularyLookupResponse,
  type SeriesDetail,
  type WordDetail,
  bookDetailSchema,
  learningDayResponseSchema,
  seriesDetailSchema,
  vocabularyLookupResponseSchema,
  wordDetailSchema,
  wordListResponseSchema,
  wordMatchResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { jsonReply } from "../../../test/fake-catalog-server.js";
import {
  type LearningTestApi,
  MACHINE_TRANSLATION_PREFIX,
  MP3_BYTES,
  SUCCEED_DEFINITION,
  SUCCEED_WITHOUT_LABEL,
  THE_OFFICE_TVMAZE_ID,
  WORK_OUT_AUDIO_URL,
  dictionaryEntryUrl,
  errorOf,
  startLearningTestApi,
} from "../../../test/learning-test-api.js";
import { parseBody } from "../../../test/response-body.js";
import { UNKNOWN_PLACE_MESSAGE } from "../../application/learning/manage-vocabulary.js";
import {
  DEFINITION_REQUIRED_MESSAGE,
  MEANING_REQUIRED_MESSAGE,
} from "../../domain/learning/vocabulary.js";
import { MY_MEMORY_URL } from "../../infrastructure/dictionary/create-dictionary-services.js";
import { DICTIONARY_UNAVAILABLE_MESSAGE } from "../validation/api-exception.filter.js";
import {
  PRONUNCIATION_CACHE_CONTROL,
  WORD_ALREADY_ADDED_MESSAGE,
} from "./vocabulary.controller.js";

const NOW = new Date("2026-11-14T10:00:00Z");
const TODAY = "2026-11-14";
const YESTERDAY = "2026-11-13";
const EXERCISE_DEFINITION =
  "(intransitive) To exercise, especially by lifting weights.";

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

function episodeSighting(id: number, texts: Record<string, unknown> = {}) {
  return {
    place: { kind: "episode", episodeId: id },
    line: null,
    contextNote: null,
    ...texts,
  };
}

const EXERCISE_SENSE = {
  partOfSpeech: "verb",
  definition: EXERCISE_DEFINITION,
  translation: "s'entraîner",
  example: "John won't be here for a while because he's working out.",
  ownNote: null,
  source: "dictionary",
};

const TURN_OUT_WELL_SENSE = {
  partOfSpeech: "verb",
  definition: null,
  translation: "bien se passer",
  example: null,
  ownNote: "Said of a plan or a relationship",
  source: "own",
};

function workOut(sighting: Record<string, unknown>) {
  return {
    term: "work out",
    phonetic: "/ˌwɝk ˈaʊt/",
    pronunciationSource: WORK_OUT_AUDIO_URL,
    sourceUrl: "https://en.wiktionary.org/wiki/work%20out",
    sense: EXERCISE_SENSE,
    sighting,
  };
}

function byHand(term: string, sighting: Record<string, unknown>) {
  return {
    term,
    phonetic: null,
    pronunciationSource: null,
    sourceUrl: null,
    sense: TURN_OUT_WELL_SENSE,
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

async function lookup(term: string) {
  const response = await request(server())
    .get("/api/learning/vocabulary/lookup")
    .query({ term })
    .expect(200);
  return parseBody(response, vocabularyLookupResponseSchema);
}

function senseOf(
  found: VocabularyLookupResponse,
  definition: string,
): LookupSense | undefined {
  return found.senses.find((sense) => sense.definition === definition);
}

async function listWords(query: Record<string, string> = {}) {
  const response = await request(server())
    .get("/api/learning/vocabulary/words")
    .query(query)
    .expect(200);
  return parseBody(response, wordListResponseSchema);
}

async function getWord(id: number): Promise<WordDetail> {
  const response = await request(server())
    .get(`/api/learning/vocabulary/words/${String(id)}`)
    .expect(200);
  return parseBody(response, wordDetailSchema);
}

async function getSeries(id: number): Promise<SeriesDetail> {
  const response = await request(server())
    .get(`/api/learning/series/${String(id)}`)
    .expect(200);
  return parseBody(response, seriesDetailSchema);
}

describe("GET /api/learning/vocabulary/lookup", () => {
  it("offers the senses of work out with their French, from the dictionary or by machine", async () => {
    const found = await lookup("work out");

    expect(found).toMatchObject({
      term: "work out",
      headword: "work out",
      found: true,
      phonetic: "/ˌwɝk ˈaʊt/",
      pronunciationSource: WORK_OUT_AUDIO_URL,
      sourceUrl: "https://en.wiktionary.org/wiki/work%20out",
      termTranslation: null,
      translation: "complete",
    });
    expect(found.senses).toHaveLength(14);
    expect(
      found.senses.slice(0, 3).map((sense) => sense.translationOrigin),
    ).toEqual(["dictionary", "dictionary", "machine"]);
    expect(found.senses[1]?.definition).toBe(EXERCISE_DEFINITION);
    expect(senseOf(found, EXERCISE_DEFINITION)).toEqual({
      partOfSpeech: "verb",
      definition: EXERCISE_DEFINITION,
      translation: "s'entraîner",
      translationOrigin: "dictionary",
      example: "John won't be here for a while because he's working out.",
    });
    expect(senseOf(found, SUCCEED_DEFINITION)).toMatchObject({
      definition: SUCCEED_DEFINITION,
      translation: `${MACHINE_TRANSLATION_PREFIX}${SUCCEED_WITHOUT_LABEL}`,
      translationOrigin: "machine",
    });
    expect(found.senses.every((sense) => sense.translation !== null)).toBe(
      true,
    );
  });

  it("finds a term whatever its case, its spaces and its apostrophe", async () => {
    expect((await lookup("  Work   Out ")).headword).toBe("work out");
    expect((await lookup("That’s what she said")).senses).toHaveLength(1);
  });

  it("offers the base form for an inflected form", async () => {
    const found = await lookup("working out");

    expect(found.term).toBe("working out");
    expect(found.headword).toBe("work out");
    expect(found.senses).toHaveLength(14);
  });

  it("suggests a machine translation for a term no dictionary knows", async () => {
    expect(await lookup("pull a prank")).toEqual({
      term: "pull a prank",
      headword: "pull a prank",
      found: false,
      phonetic: null,
      pronunciationSource: null,
      sourceUrl: null,
      senses: [],
      termTranslation: "faire une farce",
      translation: "complete",
    });
  });

  it("still shows the senses, without machine French, when the allowance is used up", async () => {
    context.catalogs.onUrlsStarting(`${MY_MEMORY_URL}/get?`, () =>
      jsonReply({
        quotaFinished: true,
        responseStatus: 200,
        responseData: { translatedText: "" },
      }),
    );

    const found = await lookup("work out");

    expect(found.translation).toBe("allowance_used_up");
    expect(found.senses).toHaveLength(14);
    expect(senseOf(found, EXERCISE_DEFINITION)?.translation).toBe(
      "s'entraîner",
    );
    expect(senseOf(found, SUCCEED_DEFINITION)).toMatchObject({
      translation: null,
      translationOrigin: null,
    });
  });

  it("still shows the senses when only the translator cannot be reached", async () => {
    context.catalogs.onUrlsStarting(`${MY_MEMORY_URL}/get?`, () => "timeout");

    const found = await lookup("work out");

    expect(found.translation).toBe("unavailable");
    expect(found.senses).toHaveLength(14);
    expect(found.pronunciationSource).toBe(WORK_OUT_AUDIO_URL);
  });

  it("answers 503 when the dictionary cannot be reached", async () => {
    context.catalogs.networkCut = true;

    const response = await request(server())
      .get("/api/learning/vocabulary/lookup")
      .query({ term: "work out" })
      .expect(503);

    expect(errorOf(response)).toEqual({
      code: "dictionary_unavailable",
      message: DICTIONARY_UNAVAILABLE_MESSAGE,
      issues: [],
    });
  });

  it("answers 503 when the dictionary answers too many requests", async () => {
    context.catalogs.on(dictionaryEntryUrl("awkward"), jsonReply({}, 429));

    const response = await request(server())
      .get("/api/learning/vocabulary/lookup")
      .query({ term: "awkward" })
      .expect(503);

    expect(errorOf(response).code).toBe("dictionary_unavailable");
  });

  it("refuses an empty term", async () => {
    await request(server())
      .get("/api/learning/vocabulary/lookup")
      .query({ term: "  " })
      .expect(400);
  });
});

describe("POST /api/learning/vocabulary/words", () => {
  it("stores a word, its chosen sense and a sighting on the episode, with its pronunciation", async () => {
    const office = await addTheOffice();
    const salesmen = episodeId(office, 3, 13);

    const word = await addWord(
      workOut(
        episodeSighting(salesmen, {
          line: "I'm working out today",
          contextNote: "Dwight, about the gym of the office park",
        }),
      ),
    );

    expect(word).toEqual({
      id: expect.any(Number) as number,
      term: "work out",
      phonetic: "/ˌwɝk ˈaʊt/",
      audioUrl: expect.stringMatching(
        /^\/api\/learning\/pronunciations\/\d+$/,
      ) as string,
      sourceUrl: "https://en.wiktionary.org/wiki/work%20out",
      sightingCount: 1,
      senses: [
        {
          id: expect.any(Number) as number,
          partOfSpeech: "verb",
          definition: EXERCISE_DEFINITION,
          translation: "s'entraîner",
          example: "John won't be here for a while because he's working out.",
          source: "dictionary",
          ownNote: null,
          sightings: [
            {
              id: expect.any(Number) as number,
              place: {
                kind: "episode",
                seriesId: office.id,
                seriesName: "The Office",
                episodeId: salesmen,
                season: 3,
                number: 13,
                title: "Traveling Salesmen",
              },
              day: TODAY,
              line: "I'm working out today",
              contextNote: "Dwight, about the gym of the office park",
            },
          ],
        },
      ],
    });
  });

  it("serves the stored pronunciation with its type and a long cache", async () => {
    const office = await addTheOffice();
    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 13))),
    );

    const response = await request(server())
      .get(word.audioUrl ?? "")
      .buffer(true)
      .parse((incoming, done) => {
        const chunks: Buffer[] = [];
        incoming.on("data", (chunk: Buffer) => chunks.push(chunk));
        incoming.on("end", () => {
          done(null, Buffer.concat(chunks));
        });
      })
      .expect(200);

    expect(response.headers["content-type"]).toBe("audio/mpeg");
    expect(response.headers["cache-control"]).toBe(PRONUNCIATION_CACHE_CONTROL);
    expect([...(response.body as Buffer)]).toEqual([...MP3_BYTES]);
    await request(server()).get("/api/learning/pronunciations/999").expect(404);
  });

  it("uses the log day: before 05:00 the sighting belongs to the previous day", async () => {
    const office = await addTheOffice();
    context.clock.moveTo(new Date("2026-11-14T03:30:00Z"));

    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 13))),
    );

    expect(word.senses[0]?.sightings[0]?.day).toBe(YESTERDAY);
  });

  it("takes the day it is given and refuses a day in the future", async () => {
    const office = await addTheOffice();
    const salesmen = episodeId(office, 3, 13);

    const word = await addWord(
      workOut(episodeSighting(salesmen, { day: "2026-11-02" })),
    );
    expect(word.senses[0]?.sightings[0]?.day).toBe("2026-11-02");

    const response = await request(server())
      .post("/api/learning/vocabulary/words")
      .send(byHand("bummer", episodeSighting(salesmen, { day: "2026-11-15" })))
      .expect(400);
    expect(errorOf(response).issues[0]?.path).toBe("day");
  });

  it("stores a sighting in a book with its page", async () => {
    const book = await addBirdBox();

    const word = await addWord(
      byHand("blindfold", {
        place: { kind: "book", bookId: book.id, page: 54 },
        line: "She ties the blindfold tighter.",
        contextNote: null,
      }),
    );

    expect(word.senses[0]?.sightings[0]?.place).toEqual({
      kind: "book",
      bookId: book.id,
      title: "Bird Box",
      page: 54,
    });
  });

  it("stores the term as typed, cleaned, and matches it whatever the case", async () => {
    const office = await addTheOffice();
    const salesmen = episodeId(office, 3, 13);

    const word = await addWord(
      byHand("  That’s  what She said ", episodeSighting(salesmen)),
    );
    expect(word.term).toBe("That's what She said");

    const response = await request(server())
      .post("/api/learning/vocabulary/words")
      .send(byHand("that's what she said", episodeSighting(salesmen)))
      .expect(409);
    expect(errorOf(response)).toMatchObject({
      code: "conflict",
      message: WORD_ALREADY_ADDED_MESSAGE,
    });
  });

  it("refuses a dictionary sense without definition and a sense without meaning", async () => {
    const office = await addTheOffice();
    const sighting = episodeSighting(episodeId(office, 3, 13));

    const withoutDefinition = await request(server())
      .post("/api/learning/vocabulary/words")
      .send({
        ...workOut(sighting),
        sense: { ...EXERCISE_SENSE, definition: " " },
      })
      .expect(400);
    expect(errorOf(withoutDefinition).issues).toEqual([
      { path: "sense.definition", message: DEFINITION_REQUIRED_MESSAGE },
    ]);

    const withoutMeaning = await request(server())
      .post("/api/learning/vocabulary/words")
      .send({
        ...byHand("bummer", sighting),
        sense: { ...TURN_OUT_WELL_SENSE, translation: null, ownNote: "" },
      })
      .expect(400);
    expect(errorOf(withoutMeaning).issues).toEqual([
      { path: "sense.translation", message: MEANING_REQUIRED_MESSAGE },
    ]);
  });

  it("accepts an own sense with an own note alone", async () => {
    const office = await addTheOffice();

    const word = await addWord({
      ...byHand("bummer", episodeSighting(episodeId(office, 3, 13))),
      sense: { ...TURN_OUT_WELL_SENSE, translation: null },
    });

    expect(word.senses[0]).toMatchObject({
      definition: null,
      translation: null,
      ownNote: "Said of a plan or a relationship",
      source: "own",
    });
  });

  it("refuses an episode or a book that is not in the library", async () => {
    for (const place of [
      { kind: "episode", episodeId: 99_999 },
      { kind: "book", bookId: 99_999, page: null },
    ]) {
      const response = await request(server())
        .post("/api/learning/vocabulary/words")
        .send(byHand("bummer", { place, line: null, contextNote: null }))
        .expect(400);
      expect(errorOf(response).issues).toEqual([
        { path: "sighting.place", message: UNKNOWN_PLACE_MESSAGE },
      ]);
    }
  });
});

describe("a word that already exists", () => {
  it("is found by its term, with its senses, for the Same meaning or Other meaning choice", async () => {
    const office = await addTheOffice();
    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 13))),
    );

    const match = await request(server())
      .get("/api/learning/vocabulary/words/match")
      .query({ term: " WORK  out " })
      .expect(200);
    expect(parseBody(match, wordMatchResponseSchema).word).toEqual(word);

    const none = await request(server())
      .get("/api/learning/vocabulary/words/match")
      .query({ term: "workout" })
      .expect(200);
    expect(parseBody(none, wordMatchResponseSchema)).toEqual({ word: null });
  });

  it("gains a sighting with Same meaning", async () => {
    const office = await addTheOffice();
    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 12), { day: YESTERDAY })),
    );
    const senseId = word.senses[0]?.id ?? 0;

    const response = await request(server())
      .post(`/api/learning/vocabulary/senses/${String(senseId)}/sightings`)
      .send(
        episodeSighting(episodeId(office, 3, 13), {
          line: "Do you work out?",
        }),
      )
      .expect(201);

    const updated = parseBody(response, wordDetailSchema);
    expect(updated.senses).toHaveLength(1);
    expect(updated.sightingCount).toBe(2);
    expect(
      updated.senses[0]?.sightings.map((sighting) => [
        sighting.day,
        sighting.place.kind === "episode" ? sighting.place.number : null,
        sighting.line,
      ]),
    ).toEqual([
      [TODAY, 13, "Do you work out?"],
      [YESTERDAY, 12, null],
    ]);
  });

  it("gains a sense with Other meaning, from the dictionary or by hand", async () => {
    const office = await addTheOffice();
    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 12))),
    );
    const path = `/api/learning/vocabulary/words/${String(word.id)}/senses`;

    await request(server())
      .post(path)
      .send({
        sense: {
          partOfSpeech: "verb",
          definition: SUCCEED_DEFINITION,
          translation: "réussir, bien se passer",
          example: null,
          ownNote: null,
          source: "dictionary",
        },
        sighting: episodeSighting(episodeId(office, 3, 13)),
      })
      .expect(201);
    const response = await request(server())
      .post(path)
      .send({
        sense: TURN_OUT_WELL_SENSE,
        sighting: episodeSighting(episodeId(office, 1, 1)),
      })
      .expect(201);

    const updated = parseBody(response, wordDetailSchema);
    expect(updated.senses.map((sense) => sense.source)).toEqual([
      "dictionary",
      "dictionary",
      "own",
    ]);
    expect(updated.sightingCount).toBe(3);
  });

  it("answers 404 for an unknown word or sense", async () => {
    const office = await addTheOffice();
    const sighting = episodeSighting(episodeId(office, 3, 13));

    await request(server())
      .post("/api/learning/vocabulary/words/999/senses")
      .send({ sense: TURN_OUT_WELL_SENSE, sighting })
      .expect(404);
    await request(server())
      .post("/api/learning/vocabulary/senses/999/sightings")
      .send(sighting)
      .expect(404);
    await request(server())
      .put("/api/learning/vocabulary/senses/999")
      .send({
        partOfSpeech: "verb",
        definition: null,
        translation: "x",
        example: null,
        ownNote: null,
      })
      .expect(404);
    await request(server())
      .get("/api/learning/vocabulary/words/999")
      .expect(404);
  });
});

describe("without network", () => {
  it("stores a word entered entirely by hand", async () => {
    const office = await addTheOffice();
    context.catalogs.networkCut = true;

    const word = await addWord(
      byHand(
        "work out",
        episodeSighting(episodeId(office, 3, 13), {
          line: "It didn't work out between us",
        }),
      ),
    );

    expect(word).toMatchObject({
      term: "work out",
      phonetic: null,
      audioUrl: null,
      senses: [{ ...TURN_OUT_WELL_SENSE, sightings: [{ day: TODAY }] }],
    });
  });

  it("stores a looked-up word without its pronunciation when the file cannot be fetched", async () => {
    const office = await addTheOffice();
    context.catalogs.networkCut = true;

    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 13))),
    );

    expect(word.audioUrl).toBeNull();
    expect(word.phonetic).toBe("/ˌwɝk ˈaʊt/");
    expect(context.store.vocabulary.audioCount()).toBe(0);
  });

  it("shows stored words, senses and pronunciation without one request to a service", async () => {
    const office = await addTheOffice();
    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 13))),
    );
    context.catalogs.networkCut = true;
    const requestsBefore = context.catalogs.requests.length;

    expect((await listWords()).words.map((entry) => entry.term)).toEqual([
      "work out",
    ]);
    expect(await getWord(word.id)).toEqual(word);
    await request(server())
      .get("/api/learning/vocabulary/words/match")
      .query({ term: "work out" })
      .expect(200);
    await request(server())
      .get(word.audioUrl ?? "")
      .expect(200);
    expect((await getSeries(office.id)).sightingCount).toBe(1);

    expect(context.catalogs.requests).toHaveLength(requestsBefore);
  });
});

describe("PUT /api/learning/vocabulary/senses/:id", () => {
  it("keeps a dictionary sense when only an own note is added", async () => {
    const office = await addTheOffice();
    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 13))),
    );
    const senseId = word.senses[0]?.id ?? 0;

    const response = await request(server())
      .put(`/api/learning/vocabulary/senses/${String(senseId)}`)
      .send({
        partOfSpeech: "verb",
        definition: EXERCISE_DEFINITION,
        translation: "s'entraîner",
        example: EXERCISE_SENSE.example,
        ownNote: "à la salle, pas en général",
      })
      .expect(200);

    expect(parseBody(response, wordDetailSchema).senses[0]).toMatchObject({
      source: "dictionary",
      ownNote: "à la salle, pas en général",
    });
  });

  it("turns a rewritten sense into an own sense, which may lose its definition", async () => {
    const office = await addTheOffice();
    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 13))),
    );
    const senseId = word.senses[0]?.id ?? 0;

    const response = await request(server())
      .put(`/api/learning/vocabulary/senses/${String(senseId)}`)
      .send({
        partOfSpeech: "phrase",
        definition: "",
        translation: "faire du sport",
        example: null,
        ownNote: null,
      })
      .expect(200);

    expect(parseBody(response, wordDetailSchema).senses[0]).toMatchObject({
      partOfSpeech: "phrase",
      definition: null,
      translation: "faire du sport",
      source: "own",
      sightings: [{ day: TODAY }],
    });
  });

  it("refuses a sense left without translation and without note", async () => {
    const office = await addTheOffice();
    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 13))),
    );

    const response = await request(server())
      .put(`/api/learning/vocabulary/senses/${String(word.senses[0]?.id ?? 0)}`)
      .send({
        partOfSpeech: "verb",
        definition: EXERCISE_DEFINITION,
        translation: null,
        example: null,
        ownNote: null,
      })
      .expect(400);

    expect(errorOf(response).issues).toEqual([
      { path: "translation", message: MEANING_REQUIRED_MESSAGE },
    ]);
  });
});

describe("PUT /api/learning/vocabulary/sightings/:id", () => {
  const NO_CHANGE = { line: null, contextNote: null, page: null };

  function sightingPath(id: number | undefined): string {
    return `/api/learning/vocabulary/sightings/${String(id ?? 0)}`;
  }

  it("changes the day, the line and the context note, and keeps the episode", async () => {
    const office = await addTheOffice();
    const word = await addWord(
      workOut(
        episodeSighting(episodeId(office, 3, 13), {
          day: "2026-11-10",
          line: "I'm working out today",
        }),
      ),
    );
    const before = word.senses[0]?.sightings[0];

    const response = await request(server())
      .put(sightingPath(before?.id))
      .send({
        day: "2026-11-02",
        line: "  I worked out this morning ",
        contextNote: "Dwight, in the gym of the office park",
        page: null,
      })
      .expect(200);

    const after = parseBody(response, wordDetailSchema);
    expect(after.senses[0]?.sightings).toEqual([
      {
        id: before?.id,
        place: before?.place,
        day: "2026-11-02",
        line: "I worked out this morning",
        contextNote: "Dwight, in the gym of the office park",
      },
    ]);
    expect(await getWord(word.id)).toEqual(after);
  });

  it("changes or clears the page of a sighting in a book", async () => {
    const book = await addBirdBox();
    const word = await addWord(
      byHand("blindfold", {
        place: { kind: "book", bookId: book.id, page: 54 },
        line: "She ties the blindfold tighter.",
        contextNote: null,
      }),
    );
    const sighting = word.senses[0]?.sightings[0];
    const edit = {
      day: sighting?.day,
      line: sighting?.line,
      contextNote: null,
    };

    const moved = await request(server())
      .put(sightingPath(sighting?.id))
      .send({ ...edit, page: 61 })
      .expect(200);
    expect(
      parseBody(moved, wordDetailSchema).senses[0]?.sightings[0],
    ).toMatchObject({
      place: { kind: "book", bookId: book.id, title: "Bird Box", page: 61 },
      line: "She ties the blindfold tighter.",
    });

    const cleared = await request(server())
      .put(sightingPath(sighting?.id))
      .send({ ...edit, page: null })
      .expect(200);
    expect(
      parseBody(cleared, wordDetailSchema).senses[0]?.sightings[0]?.place,
    ).toMatchObject({ page: null });
  });

  it("refuses a page for an episode, a day in the future and a place", async () => {
    const office = await addTheOffice();
    const salesmen = episodeId(office, 3, 13);
    const word = await addWord(
      workOut(episodeSighting(salesmen, { day: "2026-11-10" })),
    );
    const path = sightingPath(word.senses[0]?.sightings[0]?.id);

    const paged = await request(server())
      .put(path)
      .send({ ...NO_CHANGE, day: "2026-11-10", page: 12 })
      .expect(400);
    expect(errorOf(paged).issues[0]?.path).toBe("page");

    const future = await request(server())
      .put(path)
      .send({ ...NO_CHANGE, day: "2026-11-15" })
      .expect(400);
    expect(errorOf(future).issues[0]?.path).toBe("day");

    await request(server())
      .put(path)
      .send({
        ...NO_CHANGE,
        day: "2026-11-10",
        place: { kind: "episode", episodeId: salesmen },
      })
      .expect(400);

    expect((await getWord(word.id)).senses[0]?.sightings[0]?.day).toBe(
      "2026-11-10",
    );
  });

  it("answers 404 for an unknown sighting", async () => {
    await request(server())
      .put(sightingPath(999))
      .send({ ...NO_CHANGE, day: "2026-11-10" })
      .expect(404);
  });
});

describe("deleting", () => {
  async function wordWithTwoSenses(): Promise<WordDetail> {
    const office = await addTheOffice();
    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 12))),
    );
    const response = await request(server())
      .post(`/api/learning/vocabulary/words/${String(word.id)}/senses`)
      .send({
        sense: TURN_OUT_WELL_SENSE,
        sighting: episodeSighting(episodeId(office, 3, 13)),
      })
      .expect(201);
    return parseBody(response, wordDetailSchema);
  }

  it("removes a sighting and keeps its sense", async () => {
    const word = await wordWithTwoSenses();
    const sightingId = word.senses[0]?.sightings[0]?.id ?? 0;
    const path = `/api/learning/vocabulary/sightings/${String(sightingId)}`;

    await request(server()).delete(path).expect(204);
    await request(server()).delete(path).expect(404);

    const after = await getWord(word.id);
    expect(after.senses).toHaveLength(2);
    expect(after.senses[0]?.sightings).toEqual([]);
    expect(after.sightingCount).toBe(1);
  });

  it("removes a sense with its sightings", async () => {
    const word = await wordWithTwoSenses();
    const path = `/api/learning/vocabulary/senses/${String(word.senses[1]?.id ?? 0)}`;

    await request(server()).delete(path).expect(204);
    await request(server()).delete(path).expect(404);

    const after = await getWord(word.id);
    expect(after.senses.map((sense) => sense.translation)).toEqual([
      "s'entraîner",
    ]);
    expect(context.store.vocabulary.sightingCount()).toBe(1);
  });

  it("removes the word with its last sense, pronunciation included", async () => {
    const word = await wordWithTwoSenses();
    const sensePath = (index: number) =>
      `/api/learning/vocabulary/senses/${String(word.senses[index]?.id ?? 0)}`;

    await request(server()).delete(sensePath(1)).expect(204);
    expect((await getWord(word.id)).senses).toHaveLength(1);
    expect(context.store.vocabulary.audioCount()).toBe(1);

    await request(server()).delete(sensePath(0)).expect(204);

    await request(server())
      .get(`/api/learning/vocabulary/words/${String(word.id)}`)
      .expect(404);
    expect((await listWords()).wordCount).toBe(0);
    expect(context.store.vocabulary.sightingCount()).toBe(0);
    expect(context.store.vocabulary.audioCount()).toBe(0);
    await request(server()).delete(sensePath(0)).expect(404);
  });

  it("removes a word with its senses, sightings and pronunciation", async () => {
    const word = await wordWithTwoSenses();
    const path = `/api/learning/vocabulary/words/${String(word.id)}`;

    await request(server()).delete(path).expect(204);
    await request(server()).delete(path).expect(404);

    expect((await listWords()).wordCount).toBe(0);
    expect(context.store.vocabulary.sightingCount()).toBe(0);
    expect(context.store.vocabulary.audioCount()).toBe(0);
    await request(server())
      .get(word.audioUrl ?? "")
      .expect(404);
  });
});

describe("GET /api/learning/vocabulary/words", () => {
  async function fillVocabulary() {
    const office = await addTheOffice();
    const book = await addBirdBox();
    const pilot = episodeId(office, 1, 1);
    const salesmen = episodeId(office, 3, 13);
    const workOutWord = await addWord(
      workOut(
        episodeSighting(pilot, { day: "2026-11-10", line: "Do you work out?" }),
      ),
    );
    await request(server())
      .post(
        `/api/learning/vocabulary/senses/${String(workOutWord.senses[0]?.id ?? 0)}/sightings`,
      )
      .send(
        episodeSighting(salesmen, {
          day: "2026-11-12",
          line: "I'm working out today",
        }),
      )
      .expect(201);
    await addWord(
      byHand("Awkward", episodeSighting(salesmen, { day: "2026-11-13" })),
    );
    await addWord(
      byHand("blindfold", {
        place: { kind: "book", bookId: book.id, page: 12 },
        day: "2026-11-11",
        line: null,
        contextNote: null,
      }),
    );
    return { office, book, pilot, salesmen };
  }

  it("lists every word with its meanings, its count and its latest sighting, the most recent first", async () => {
    const { office, salesmen } = await fillVocabulary();

    const list = await listWords();

    expect(list.wordCount).toBe(3);
    expect(list.words.map((word) => word.term)).toEqual([
      "Awkward",
      "work out",
      "blindfold",
    ]);
    expect(list.words[1]).toEqual({
      id: expect.any(Number) as number,
      term: "work out",
      phonetic: "/ˌwɝk ˈaʊt/",
      meanings: ["s'entraîner"],
      sightingCount: 2,
      latest: {
        place: {
          kind: "episode",
          seriesId: office.id,
          seriesName: "The Office",
          episodeId: salesmen,
          season: 3,
          number: 13,
          title: "Traveling Salesmen",
        },
        day: "2026-11-12",
        line: "I'm working out today",
      },
    });
  });

  it("sorts alphabetically or by number of sightings", async () => {
    await fillVocabulary();

    expect(
      (await listWords({ sort: "alphabetical" })).words.map(
        (word) => word.term,
      ),
    ).toEqual(["Awkward", "blindfold", "work out"]);
    expect(
      (await listWords({ sort: "most_met" })).words.map((word) => word.term),
    ).toEqual(["work out", "Awkward", "blindfold"]);
  });

  it("filters by series, season, episode or book, and searches", async () => {
    const { office, book, pilot } = await fillVocabulary();
    const terms = async (query: Record<string, string>) =>
      (await listWords({ sort: "alphabetical", ...query })).words.map(
        (word) => word.term,
      );

    expect(await terms({ seriesId: String(office.id) })).toEqual([
      "Awkward",
      "work out",
    ]);
    expect(await terms({ seriesId: String(office.id), season: "1" })).toEqual([
      "work out",
    ]);
    expect(await terms({ episodeId: String(pilot) })).toEqual(["work out"]);
    expect(await terms({ bookId: String(book.id) })).toEqual(["blindfold"]);
    expect(await terms({ q: "entrain" })).toEqual(["work out"]);
    expect(await terms({ q: "passer", seriesId: String(office.id) })).toEqual([
      "Awkward",
    ]);
    expect(await terms({ q: "zzz" })).toEqual([]);
    expect((await listWords({ q: "zzz" })).wordCount).toBe(3);
  });

  it("gives the filters: series with seasons and episodes met, and books", async () => {
    const { office, book, pilot, salesmen } = await fillVocabulary();

    expect((await listWords()).filters).toEqual({
      series: [
        {
          seriesId: office.id,
          name: "The Office",
          seasons: [
            {
              number: 1,
              episodes: [{ episodeId: pilot, number: 1, title: "Pilot" }],
            },
            {
              number: 3,
              episodes: [
                {
                  episodeId: salesmen,
                  number: 13,
                  title: "Traveling Salesmen",
                },
              ],
            },
          ],
        },
      ],
      books: [{ bookId: book.id, title: "Bird Box" }],
      videos: [],
    });
  });

  it("refuses an unknown sort or a malformed identifier", async () => {
    await request(server())
      .get("/api/learning/vocabulary/words")
      .query({ sort: "oldest" })
      .expect(400);
    await request(server())
      .get("/api/learning/vocabulary/words")
      .query({ seriesId: "abc" })
      .expect(400);
  });
});

describe("words in a series, a book and a day", () => {
  it("are listed per episode, counted per season, and counted as sightings", async () => {
    const office = await addTheOffice();
    const salesmen = episodeId(office, 3, 13);
    const word = await addWord(workOut(episodeSighting(salesmen)));
    await request(server())
      .post(
        `/api/learning/vocabulary/senses/${String(word.senses[0]?.id ?? 0)}/sightings`,
      )
      .send(episodeSighting(salesmen))
      .expect(201);
    await addWord(byHand("Awkward", episodeSighting(salesmen)));
    await addWord(byHand("bummer", episodeSighting(episodeId(office, 3, 12))));

    const detail = await getSeries(office.id);
    const thirdSeason = detail.seasons.find((season) => season.number === 3);

    expect(detail.sightingCount).toBe(4);
    expect(thirdSeason?.wordCount).toBe(3);
    expect(
      thirdSeason?.episodes.find((episode) => episode.number === 13)?.words,
    ).toEqual([
      {
        wordId: expect.any(Number) as number,
        term: "Awkward",
        meaning: "bien se passer",
      },
      { wordId: word.id, term: "work out", meaning: "s'entraîner" },
    ]);
    expect(
      detail.seasons.find((season) => season.number === 1)?.wordCount,
    ).toBe(0);
  });

  it("are listed for a book with their page", async () => {
    const book = await addBirdBox();
    await addWord(
      byHand("blindfold", {
        place: { kind: "book", bookId: book.id, page: 54 },
        line: null,
        contextNote: null,
      }),
    );

    const response = await request(server())
      .get(`/api/learning/books/${String(book.id)}`)
      .expect(200);
    const detail = parseBody(response, bookDetailSchema);

    expect(detail.sightingCount).toBe(1);
    expect(detail.words).toEqual([
      {
        wordId: expect.any(Number) as number,
        term: "blindfold",
        meaning: "bien se passer",
        page: 54,
      },
    ]);
  });

  it("are counted on the episodes of a day", async () => {
    const office = await addTheOffice();
    await request(server())
      .post(`/api/learning/series/${String(office.id)}/viewings/next`)
      .send({})
      .expect(201);
    const pilot = episodeId(office, 1, 1);
    await addWord(workOut(episodeSighting(pilot)));
    await addWord(byHand("Awkward", episodeSighting(pilot)));

    const response = await request(server())
      .get(`/api/learning/days/${TODAY}`)
      .expect(200);

    expect(
      parseBody(response, learningDayResponseSchema).viewings.map((viewing) => [
        viewing.title,
        viewing.wordCount,
      ]),
    ).toEqual([["Pilot", 2]]);
  });

  it("lose their sightings with a removed series or book, and stay in the vocabulary", async () => {
    const office = await addTheOffice();
    const book = await addBirdBox();
    const word = await addWord(
      workOut(episodeSighting(episodeId(office, 3, 13))),
    );
    await request(server())
      .post(
        `/api/learning/vocabulary/senses/${String(word.senses[0]?.id ?? 0)}/sightings`,
      )
      .send({
        place: { kind: "book", bookId: book.id, page: 3 },
        line: null,
        contextNote: null,
      })
      .expect(201);

    await request(server())
      .delete(`/api/learning/series/${String(office.id)}`)
      .expect(204);
    expect((await getWord(word.id)).sightingCount).toBe(1);

    await request(server())
      .delete(`/api/learning/books/${String(book.id)}`)
      .expect(204);
    const after = await getWord(word.id);
    expect(after.sightingCount).toBe(0);
    expect(after.senses).toHaveLength(1);
    expect((await listWords()).words[0]?.latest).toBeNull();
  });
});
