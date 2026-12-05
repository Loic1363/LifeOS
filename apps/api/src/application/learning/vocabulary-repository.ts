import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  Sense,
  SenseDetails,
  Sighting,
  SightingEdit,
  SightingPlace,
  Word,
} from "../../domain/learning/vocabulary.js";

export interface WordAudio {
  readonly mediaType: string;
  readonly content: Uint8Array;
}

export type PlaceReference =
  | { readonly kind: "episode"; readonly episodeId: number }
  | {
      readonly kind: "book";
      readonly bookId: number;
      readonly page: number | null;
    }
  | { readonly kind: "video"; readonly videoId: number };

export interface NewSighting {
  readonly place: PlaceReference;
  readonly day: CalendarDate;
  readonly line: string | null;
  readonly contextNote: string | null;
}

export interface NewWord {
  readonly term: string;
  readonly normalizedTerm: string;
  readonly phonetic: string | null;
  readonly sourceUrl: string | null;
  readonly audio: WordAudio | null;
  readonly sense: SenseDetails;
  readonly sighting: NewSighting;
}

export interface VocabularyScope {
  readonly seriesId?: number;
  readonly bookId?: number;
  readonly videoId?: number;
  readonly episodeIds?: readonly number[];
}

export interface SenseOfWord {
  readonly wordId: number;
  readonly sense: Sense;
}

export interface SightingOfWord {
  readonly wordId: number;
  readonly sighting: Sighting;
}

export interface VocabularyRepository {
  list(scope?: VocabularyScope): Promise<readonly Word[]>;
  find(id: number): Promise<Word | null>;
  findByNormalizedTerm(normalizedTerm: string): Promise<Word | null>;
  findSense(senseId: number): Promise<SenseOfWord | null>;
  findSighting(sightingId: number): Promise<SightingOfWord | null>;
  resolvePlace(place: PlaceReference): Promise<SightingPlace | null>;
  add(word: NewWord): Promise<Word>;
  addSense(
    wordId: number,
    sense: SenseDetails,
    sighting: NewSighting,
  ): Promise<boolean>;
  updateSense(senseId: number, sense: SenseDetails): Promise<boolean>;
  addSighting(senseId: number, sighting: NewSighting): Promise<boolean>;
  updateSighting(sightingId: number, edit: SightingEdit): Promise<boolean>;
  removeSighting(sightingId: number): Promise<boolean>;
  removeSense(senseId: number): Promise<boolean>;
  remove(wordId: number): Promise<boolean>;
  removeAll(): Promise<void>;
  findAudio(audioId: number): Promise<WordAudio | null>;
}

export const VOCABULARY_REPOSITORY = Symbol("VocabularyRepository");
