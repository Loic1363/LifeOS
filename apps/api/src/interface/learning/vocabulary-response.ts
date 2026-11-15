import {
  type Sense as SenseResponse,
  type Sighting as SightingResponse,
  type VocabularyLookupResponse,
  type WordDetail,
  type WordListResponse,
  type WordMatchResponse,
  type WordSummary,
  vocabularyLookupResponseSchema,
  wordDetailSchema,
  wordListResponseSchema,
  wordMatchResponseSchema,
} from "@lifeos/contracts";
import type { WordLookup } from "../../application/learning/look-up-word.js";
import type { VocabularyList } from "../../application/learning/manage-vocabulary.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import { meaningsOf } from "../../domain/learning/vocabulary-list.js";
import {
  type Sense,
  type Sighting,
  type Word,
  latestSighting,
  newestSightingFirst,
  sightingCount,
} from "../../domain/learning/vocabulary.js";
import { API_PREFIX } from "../api-prefix.js";

export function pronunciationUrlOf(audioId: number | null): string | null {
  return audioId === null
    ? null
    : `/${API_PREFIX}/learning/pronunciations/${String(audioId)}`;
}

function toSighting(sighting: Sighting): SightingResponse {
  return {
    id: sighting.id,
    place: sighting.place,
    day: formatCalendarDate(sighting.day),
    line: sighting.line,
    contextNote: sighting.contextNote,
  };
}

function toSense(sense: Sense): SenseResponse {
  return {
    id: sense.id,
    partOfSpeech: sense.partOfSpeech,
    definition: sense.definition,
    translation: sense.translation,
    example: sense.example,
    source: sense.source,
    ownNote: sense.ownNote,
    sightings: [...sense.sightings].sort(newestSightingFirst).map(toSighting),
  };
}

function wordDetailOf(word: Word): WordDetail {
  return {
    id: word.id,
    term: word.term,
    phonetic: word.phonetic,
    audioUrl: pronunciationUrlOf(word.audioId),
    sourceUrl: word.sourceUrl,
    senses: word.senses.map(toSense),
    sightingCount: sightingCount(word),
  };
}

function toWordSummary(word: Word): WordSummary {
  const latest = latestSighting(word);
  return {
    id: word.id,
    term: word.term,
    phonetic: word.phonetic,
    meanings: [...meaningsOf(word)],
    sightingCount: sightingCount(word),
    latest:
      latest === null
        ? null
        : {
            place: latest.place,
            day: formatCalendarDate(latest.day),
            line: latest.line,
          },
  };
}

export function toWordDetail(word: Word): WordDetail {
  return wordDetailSchema.parse(wordDetailOf(word));
}

export function toWordMatchResponse(word: Word | null): WordMatchResponse {
  return wordMatchResponseSchema.parse({
    word: word === null ? null : wordDetailOf(word),
  });
}

export function toWordListResponse(list: VocabularyList): WordListResponse {
  return wordListResponseSchema.parse({
    words: list.words.map(toWordSummary),
    wordCount: list.wordCount,
    filters: list.filters,
  });
}

export function toLookupResponse(lookup: WordLookup): VocabularyLookupResponse {
  return vocabularyLookupResponseSchema.parse({
    ...lookup,
    senses: lookup.senses.map((sense) => ({ ...sense })),
  });
}
