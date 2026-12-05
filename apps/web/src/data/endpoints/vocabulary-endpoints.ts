import {
  vocabularyLookupResponseSchema,
  wordDetailSchema,
  wordListResponseSchema,
  wordMatchResponseSchema,
  type NewSenseInput,
  type NewWordInput,
  type SenseUpdateInput,
  type SightingInput,
  type SightingUpdateInput,
  type VocabularyLookupResponse,
  type VocabularySort,
  type WordDetail,
  type WordListResponse,
  type WordMatchResponse,
} from "@lifeos/contracts";
import {
  DELETE_REQUEST,
  jsonBody,
  requestJson,
  requestNothing,
} from "../http/request";

const VOCABULARY = "/learning/vocabulary";
const WORDS = `${VOCABULARY}/words`;
const SENSES = `${VOCABULARY}/senses`;
const SIGHTINGS = `${VOCABULARY}/sightings`;

export interface VocabularyQuery {
  readonly text?: string | undefined;
  readonly seriesId?: number | undefined;
  readonly season?: number | undefined;
  readonly episodeId?: number | undefined;
  readonly bookId?: number | undefined;
  readonly videoId?: number | undefined;
  readonly sort: VocabularySort;
}

function numberParameter(
  name: string,
  value: number | undefined,
): Record<string, string> {
  return value === undefined ? {} : { [name]: String(value) };
}

export function vocabularyParameters(query: VocabularyQuery): URLSearchParams {
  const text = query.text?.trim() ?? "";
  return new URLSearchParams({
    ...(text === "" ? {} : { q: text }),
    ...numberParameter("seriesId", query.seriesId),
    ...numberParameter("season", query.season),
    ...numberParameter("episodeId", query.episodeId),
    ...numberParameter("bookId", query.bookId),
    ...numberParameter("videoId", query.videoId),
    sort: query.sort,
  });
}

export function lookUpTerm(term: string): Promise<VocabularyLookupResponse> {
  const query = new URLSearchParams({ term });
  return requestJson(
    vocabularyLookupResponseSchema,
    `${VOCABULARY}/lookup?${query.toString()}`,
  );
}

export function fetchWordMatch(term: string): Promise<WordMatchResponse> {
  const query = new URLSearchParams({ term });
  return requestJson(
    wordMatchResponseSchema,
    `${WORDS}/match?${query.toString()}`,
  );
}

export function fetchWords(query: VocabularyQuery): Promise<WordListResponse> {
  return requestJson(
    wordListResponseSchema,
    `${WORDS}?${vocabularyParameters(query).toString()}`,
  );
}

export function fetchWord(id: number): Promise<WordDetail> {
  return requestJson(wordDetailSchema, `${WORDS}/${String(id)}`);
}

export function postWord(input: NewWordInput): Promise<WordDetail> {
  return requestJson(wordDetailSchema, WORDS, jsonBody("POST", input));
}

export function postSense(
  wordId: number,
  input: NewSenseInput,
): Promise<WordDetail> {
  return requestJson(
    wordDetailSchema,
    `${WORDS}/${String(wordId)}/senses`,
    jsonBody("POST", input),
  );
}

export function postSighting(
  senseId: number,
  input: SightingInput,
): Promise<WordDetail> {
  return requestJson(
    wordDetailSchema,
    `${SENSES}/${String(senseId)}/sightings`,
    jsonBody("POST", input),
  );
}

export function putSense(
  senseId: number,
  input: SenseUpdateInput,
): Promise<WordDetail> {
  return requestJson(
    wordDetailSchema,
    `${SENSES}/${String(senseId)}`,
    jsonBody("PUT", input),
  );
}

export function putSighting(
  sightingId: number,
  input: SightingUpdateInput,
): Promise<WordDetail> {
  return requestJson(
    wordDetailSchema,
    `${SIGHTINGS}/${String(sightingId)}`,
    jsonBody("PUT", input),
  );
}

export function deleteSighting(sightingId: number): Promise<void> {
  return requestNothing(`${SIGHTINGS}/${String(sightingId)}`, DELETE_REQUEST);
}

export function deleteSense(senseId: number): Promise<void> {
  return requestNothing(`${SENSES}/${String(senseId)}`, DELETE_REQUEST);
}

export function deleteWord(wordId: number): Promise<void> {
  return requestNothing(`${WORDS}/${String(wordId)}`, DELETE_REQUEST);
}
