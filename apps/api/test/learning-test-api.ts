import { apiErrorResponseSchema } from "@lifeos/contracts";
import type { Response } from "supertest";
import {
  OPEN_LIBRARY_API_URL,
  OPEN_LIBRARY_COVERS_URL,
  TVMAZE_API_URL,
} from "../src/infrastructure/catalogs/create-catalogs.js";
import {
  BOOK_SEARCH_FIELDS,
  BOOK_SEARCH_LIMIT,
  WORK_EDITIONS_LIMIT,
} from "../src/infrastructure/catalogs/open-library-client.js";
import {
  FREE_DICTIONARY_URL,
  KAIKKI_URL,
  MY_MEMORY_URL,
} from "../src/infrastructure/dictionary/create-dictionary-services.js";
import { freeDictionaryEntryUrl } from "../src/infrastructure/dictionary/free-dictionary-client.js";
import { kaikkiWordUrl } from "../src/infrastructure/dictionary/kaikki-client.js";
import { myMemoryUrl } from "../src/infrastructure/dictionary/my-memory-translator.js";
import {
  FakeCatalogServer,
  audioReply,
  catalogFixture,
  dictionaryFixture,
  dictionaryFixtureText,
  imageReply,
  jsonLinesReply,
  jsonReply,
} from "./fake-catalog-server.js";
import { FakeDayLogRepository } from "./fake-day-log-repository.js";
import { FakeGoalsRepository } from "./fake-goals-repository.js";
import {
  type FakeLearningStore,
  createFakeLearningStore,
} from "./fake-learning-repositories.js";
import { FixedClock } from "./fixed-clock.js";
import { parseBody } from "./response-body.js";
import { type TestApi, startTestApi } from "./start-test-api.js";

export const THE_OFFICE_TVMAZE_ID = 526;
export const THE_OFFICE_SHOW_URL = `${TVMAZE_API_URL}/shows/526?embed[]=episodes`;
export const THE_OFFICE_POSTER_URL =
  "https://static.tvmaze.com/uploads/images/original_untouched/481/1204342.jpg";
export const THE_OFFICE_SMALL_POSTER_URL =
  "https://static.tvmaze.com/uploads/images/medium_portrait/481/1204342.jpg";
export const SMALL_POSTER_BYTES = new Uint8Array([255, 216, 255, 219, 2, 1]);
export const BIRD_BOX_WORK = "OL26500168W";
export const BIRD_BOX_EDITION_WITHOUT_COVER = "OL44150686M";
export const BIRD_BOX_OTHER_EDITION_COVER_ID = 12825467;
export const OTHER_EDITION_COVER_BYTES = new Uint8Array([
  255, 216, 255, 226, 4, 4,
]);
export const POSTER_BYTES = new Uint8Array([255, 216, 255, 224, 0, 16, 74, 70]);
export const COVER_BYTES = new Uint8Array([255, 216, 255, 225, 7, 7, 7]);
export const ATOMIC_HABITS_EDITION = "OL27918581M";
export const ATOMIC_HABITS_COVER_ID = 15267567;

export const WORK_OUT_AUDIO_URL =
  "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/ec/LL-Q1860_%28eng%29-Persent101-work_out.wav/LL-Q1860_%28eng%29-Persent101-work_out.wav.mp3";
export const MP3_BYTES = new Uint8Array([73, 68, 51, 4, 0, 0, 0, 0, 0, 35]);
export const MACHINE_TRANSLATION_PREFIX = "FR: ";
export const SUCCEED_DEFINITION =
  "(intransitive) To succeed; to result in a satisfactory situation.";
export const SUCCEED_WITHOUT_LABEL =
  "To succeed; to result in a satisfactory situation.";

export function dictionaryEntryUrl(term: string): string {
  return freeDictionaryEntryUrl(FREE_DICTIONARY_URL, term);
}

export function pronunciationUrl(term: string): string {
  return kaikkiWordUrl(KAIKKI_URL, term);
}

export function translationUrl(text: string): string {
  return myMemoryUrl(MY_MEMORY_URL, text, null);
}

function machineTranslationOf(url: string) {
  const text = new URL(url).searchParams.get("q") ?? "";
  return jsonReply({
    responseData: {
      translatedText: `${MACHINE_TRANSLATION_PREFIX}${text}`,
      match: 0.85,
    },
    quotaFinished: false,
    responseStatus: 200,
    matches: [],
  });
}

const RECORDED_ENTRIES: Readonly<Record<string, string>> = {
  "work out": "free-dictionary-work-out",
  "working out": "free-dictionary-working-out",
  awkward: "free-dictionary-awkward",
  bummer: "free-dictionary-bummer",
  "that's what she said": "free-dictionary-thats-what-she-said",
  "pull a prank": "free-dictionary-pull-a-prank",
  "to pull a prank": "free-dictionary-pull-a-prank",
};

export function withRecordedDictionary(
  server: FakeCatalogServer,
): FakeCatalogServer {
  for (const [term, fixture] of Object.entries(RECORDED_ENTRIES)) {
    server.on(dictionaryEntryUrl(term), jsonReply(dictionaryFixture(fixture)));
  }
  return server
    .on(
      pronunciationUrl("work out"),
      jsonLinesReply(dictionaryFixtureText("kaikki-work-out.jsonl")),
    )
    .on(
      pronunciationUrl("awkward"),
      jsonLinesReply(dictionaryFixtureText("kaikki-awkward.jsonl")),
    )
    .on(WORK_OUT_AUDIO_URL, audioReply(MP3_BYTES))
    .onUrlsStarting(`${KAIKKI_URL}/`, () => jsonReply({}, 404))
    .onUrlsStarting(`${FREE_DICTIONARY_URL}/`, () =>
      jsonReply({ word: "", entries: [] }),
    )
    .onUrlsStarting(`${MY_MEMORY_URL}/get?`, machineTranslationOf)
    .on(
      translationUrl("pull a prank"),
      jsonReply(dictionaryFixture("my-memory-pull-a-prank")),
    );
}

export function tvmazeSearchUrl(text: string): string {
  return `${TVMAZE_API_URL}/search/shows?q=${encodeURIComponent(text)}`;
}

export function openLibrarySearchUrl(sent: string, lang: "fr" | "en"): string {
  const parameters = new URLSearchParams({
    q: sent,
    lang,
    limit: String(BOOK_SEARCH_LIMIT),
    fields: BOOK_SEARCH_FIELDS,
  });
  return `${OPEN_LIBRARY_API_URL}/search.json?${parameters.toString()}`;
}

export function openLibraryEditionUrl(editionKey: string): string {
  return `${OPEN_LIBRARY_API_URL}/books/${editionKey}.json`;
}

export function openLibraryEditionsUrl(workKey: string): string {
  return `${OPEN_LIBRARY_API_URL}/works/${workKey}/editions.json?limit=${String(WORK_EDITIONS_LIMIT)}`;
}

export function openLibraryCoverUrl(coverId: number): string {
  return `${OPEN_LIBRARY_COVERS_URL}/b/id/${String(coverId)}-L.jpg?default=false`;
}

export function recordedCatalogs(): FakeCatalogServer {
  return new FakeCatalogServer()
    .on(
      tvmazeSearchUrl("the office"),
      jsonReply(catalogFixture("tvmaze-search-the-office")),
    )
    .on(tvmazeSearchUrl("the"), jsonReply([]))
    .on(
      THE_OFFICE_SHOW_URL,
      jsonReply(catalogFixture("tvmaze-show-the-office")),
    )
    .on(
      `${TVMAZE_API_URL}/shows/999999999?embed[]=episodes`,
      jsonReply(catalogFixture("tvmaze-show-missing"), 404),
    )
    .on(THE_OFFICE_POSTER_URL, imageReply(POSTER_BYTES))
    .on(
      openLibrarySearchUrl("atomic (habits OR habits*)", "fr"),
      jsonReply(catalogFixture("open-library-search-atomic-habits-french")),
    )
    .on(
      openLibrarySearchUrl("atomic (habits OR habits*)", "en"),
      jsonReply(catalogFixture("open-library-search-atomic-habits-english")),
    )
    .on(
      openLibraryEditionUrl(ATOMIC_HABITS_EDITION),
      jsonReply(catalogFixture("open-library-edition-with-pages")),
    )
    .on(openLibraryCoverUrl(ATOMIC_HABITS_COVER_ID), imageReply(COVER_BYTES))
    .on(
      openLibraryEditionsUrl(BIRD_BOX_WORK),
      jsonReply(catalogFixture("open-library-work-editions")),
    )
    .on(
      openLibraryCoverUrl(BIRD_BOX_OTHER_EDITION_COVER_ID),
      imageReply(OTHER_EDITION_COVER_BYTES),
    )
    .onUrlsStarting(`${OPEN_LIBRARY_API_URL}/works/`, () =>
      jsonReply({ error: "notfound" }, 404),
    );
}

export interface LearningTestApi {
  readonly api: TestApi;
  readonly clock: FixedClock;
  readonly catalogs: FakeCatalogServer;
  readonly store: FakeLearningStore;
  readonly goals: FakeGoalsRepository;
  readonly metadataWarnings: string[];
}

export interface LearningTestSettings {
  readonly youtubeApiKey?: string | null;
}

export async function startLearningTestApi(
  now: Date,
  settings: LearningTestSettings = {},
): Promise<LearningTestApi> {
  const clock = new FixedClock(now);
  const catalogs = withRecordedDictionary(recordedCatalogs());
  const store = createFakeLearningStore();
  const goals = new FakeGoalsRepository();
  const metadataWarnings: string[] = [];
  const api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals,
    clock,
    learning: store,
    catalogServer: catalogs,
    youtubeApiKey: settings.youtubeApiKey ?? null,
    metadataWarnings,
  });
  return { api, clock, catalogs, store, goals, metadataWarnings };
}

export function errorOf(response: Response) {
  return parseBody(response, apiErrorResponseSchema).error;
}
