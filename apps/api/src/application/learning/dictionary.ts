import type { PartOfSpeech } from "../../domain/learning/vocabulary.js";
import type { WordAudio } from "./vocabulary-repository.js";

export interface DictionarySense {
  readonly partOfSpeech: PartOfSpeech;
  readonly definition: string;
  readonly example: string | null;
  readonly translation: string | null;
}

export interface DictionaryEntry {
  readonly headword: string;
  readonly phonetic: string | null;
  readonly sourceUrl: string | null;
  readonly senses: readonly DictionarySense[];
  readonly baseForm: string | null;
}

export interface Dictionary {
  entry(term: string): Promise<DictionaryEntry | null>;
}

export const TRANSLATION_OUTCOMES = [
  "complete",
  "allowance_used_up",
  "unavailable",
] as const;

export type TranslationOutcome = (typeof TRANSLATION_OUTCOMES)[number];

export interface TranslationBatch {
  readonly translations: readonly (string | null)[];
  readonly outcome: TranslationOutcome;
}

export interface Translator {
  translate(
    texts: readonly string[],
    context: string,
  ): Promise<TranslationBatch>;
}

export interface Pronunciation {
  readonly phonetic: string | null;
  readonly audioAddress: string | null;
}

export interface PronunciationSource {
  find(term: string): Promise<Pronunciation | null>;
  audio(address: string): Promise<WordAudio | null>;
}

export const DICTIONARY = Symbol("Dictionary");
export const TRANSLATOR = Symbol("Translator");
export const PRONUNCIATION_SOURCE = Symbol("PronunciationSource");
