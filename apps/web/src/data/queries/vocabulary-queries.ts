import type {
  NewSenseInput,
  NewWordInput,
  SenseUpdateInput,
  SightingInput,
  SightingUpdateInput,
  VocabularyLookupResponse,
  WordDetail,
  WordListResponse,
  WordMatchResponse,
} from "@lifeos/contracts";
import {
  skipToken,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import {
  deleteSense,
  deleteSighting,
  deleteWord,
  fetchWord,
  fetchWordMatch,
  fetchWords,
  lookUpTerm,
  postSense,
  postSighting,
  postWord,
  putSense,
  putSighting,
  type VocabularyQuery,
} from "../endpoints/vocabulary-endpoints";
import { ApiError } from "../http/api-error";
import type { ServerState } from "./day-queries";
import { CATALOG_SEARCH_STALE_MILLISECONDS } from "./learning-queries";
import { queryKeys } from "./query-keys";

export function isDictionaryUnavailable(error: unknown): boolean {
  return error instanceof ApiError && error.code === "dictionary_unavailable";
}

export function isWordAlreadyAdded(error: unknown): boolean {
  return error instanceof ApiError && error.code === "conflict";
}

export function useVocabulary(
  query: VocabularyQuery,
): ServerState<WordListResponse> {
  return useQuery({
    queryKey: queryKeys.vocabularyWords(query),
    queryFn: () => fetchWords(query),
    placeholderData: (previous) => previous,
  });
}

export function useWordDetail(id: number | undefined): ServerState<WordDetail> {
  return useQuery({
    queryKey: queryKeys.vocabularyWord(id ?? 0),
    queryFn: id === undefined ? skipToken : () => fetchWord(id),
  });
}

export function useWordMatch(term: string): ServerState<WordMatchResponse> {
  const typed = term.trim();
  return useQuery({
    queryKey: queryKeys.vocabularyMatch(typed),
    queryFn: typed === "" ? skipToken : () => fetchWordMatch(typed),
  });
}

export function useWordLookup(
  term: string,
): ServerState<VocabularyLookupResponse> {
  const typed = term.trim();
  return useQuery({
    queryKey: queryKeys.vocabularyLookup(typed),
    queryFn: typed === "" ? skipToken : () => lookUpTerm(typed),
    staleTime: CATALOG_SEARCH_STALE_MILLISECONDS,
    retry: false,
  });
}

export interface VocabularyActions {
  readonly addWord: (input: NewWordInput) => Promise<WordDetail>;
  readonly addSense: (
    wordId: number,
    input: NewSenseInput,
  ) => Promise<WordDetail>;
  readonly addSighting: (
    senseId: number,
    input: SightingInput,
  ) => Promise<WordDetail>;
  readonly updateSense: (
    senseId: number,
    input: SenseUpdateInput,
  ) => Promise<WordDetail>;
  readonly updateSighting: (
    sightingId: number,
    input: SightingUpdateInput,
  ) => Promise<WordDetail>;
  readonly removeSighting: (sightingId: number) => Promise<void>;
  readonly removeSense: (senseId: number) => Promise<void>;
  readonly removeLastSense: (wordId: number, senseId: number) => Promise<void>;
  readonly removeWord: (wordId: number) => Promise<void>;
}

async function reloadLearning(client: QueryClient): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.allLearning }),
    client.invalidateQueries({ queryKey: queryKeys.allScores }),
    client.invalidateQueries({ queryKey: queryKeys.allMilestones }),
    client.invalidateQueries({ queryKey: queryKeys.allStatistics }),
  ]);
}

async function showWord(
  client: QueryClient,
  saved: Promise<WordDetail>,
): Promise<WordDetail> {
  const word = await saved;
  client.setQueryData(queryKeys.vocabularyWord(word.id), word);
  await reloadLearning(client);
  return word;
}

export function vocabularyActions(client: QueryClient): VocabularyActions {
  return {
    addWord: (input) => showWord(client, postWord(input)),
    addSense: (wordId, input) => showWord(client, postSense(wordId, input)),
    addSighting: (senseId, input) =>
      showWord(client, postSighting(senseId, input)),
    updateSense: (senseId, input) => showWord(client, putSense(senseId, input)),
    updateSighting: (sightingId, input) =>
      showWord(client, putSighting(sightingId, input)),
    removeSighting: async (sightingId) => {
      await deleteSighting(sightingId);
      await reloadLearning(client);
    },
    removeSense: async (senseId) => {
      await deleteSense(senseId);
      await reloadLearning(client);
    },
    removeLastSense: async (wordId, senseId) => {
      await deleteSense(senseId);
      client.removeQueries({ queryKey: queryKeys.vocabularyWord(wordId) });
      await reloadLearning(client);
    },
    removeWord: async (wordId) => {
      await deleteWord(wordId);
      client.removeQueries({ queryKey: queryKeys.vocabularyWord(wordId) });
      await reloadLearning(client);
    },
  };
}

export function useVocabularyActions(): VocabularyActions {
  const client = useQueryClient();
  return useMemo(() => vocabularyActions(client), [client]);
}
