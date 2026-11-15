import type { PartOfSpeech } from "../../domain/learning/vocabulary.js";
import {
  displayTerm,
  lookupCandidates,
  sameTerm,
} from "../../domain/learning/vocabulary-term.js";
import type {
  Dictionary,
  DictionaryEntry,
  DictionarySense,
  PronunciationSource,
  TranslationOutcome,
  Translator,
} from "./dictionary.js";

export const MACHINE_TRANSLATIONS_MAX = 12;

export type TranslationOrigin = "dictionary" | "machine";

export interface LookupSense {
  readonly partOfSpeech: PartOfSpeech;
  readonly definition: string;
  readonly translation: string | null;
  readonly translationOrigin: TranslationOrigin | null;
  readonly example: string | null;
}

export interface WordLookup {
  readonly term: string;
  readonly headword: string;
  readonly found: boolean;
  readonly phonetic: string | null;
  readonly pronunciationSource: string | null;
  readonly sourceUrl: string | null;
  readonly senses: readonly LookupSense[];
  readonly termTranslation: string | null;
  readonly translation: TranslationOutcome;
}

interface TranslatedSenses {
  readonly senses: readonly LookupSense[];
  readonly outcome: TranslationOutcome;
}

const LEADING_USAGE_LABELS = /^(?:\([^()]*\)\s*)+/;

export function withoutUsageLabels(definition: string): string {
  const bare = definition.replace(LEADING_USAGE_LABELS, "").trim();
  return bare === "" ? definition : bare;
}

export function dictionaryFrenchFirst(
  senses: readonly LookupSense[],
): readonly LookupSense[] {
  return [
    ...senses.filter((sense) => sense.translationOrigin === "dictionary"),
    ...senses.filter((sense) => sense.translationOrigin !== "dictionary"),
  ];
}

function fromDictionary(sense: DictionarySense): LookupSense {
  return {
    partOfSpeech: sense.partOfSpeech,
    definition: sense.definition,
    translation: sense.translation,
    translationOrigin: sense.translation === null ? null : "dictionary",
    example: sense.example,
  };
}

export class LookUpWord {
  constructor(
    private readonly dictionary: Dictionary,
    private readonly translator: Translator,
    private readonly pronunciations: PronunciationSource,
  ) {}

  async execute(text: string): Promise<WordLookup> {
    const term = displayTerm(text);
    const entry = await this.entryOf(term);
    return entry === null ? this.suggestion(term) : this.offer(term, entry);
  }

  private async entryOf(term: string): Promise<DictionaryEntry | null> {
    for (const candidate of lookupCandidates(term)) {
      const entry = await this.dictionary.entry(candidate);
      if (entry !== null) {
        return this.baseEntryOf(entry);
      }
    }
    return null;
  }

  private async baseEntryOf(entry: DictionaryEntry): Promise<DictionaryEntry> {
    if (entry.baseForm === null || sameTerm(entry.baseForm, entry.headword)) {
      return entry;
    }
    return (await this.dictionary.entry(entry.baseForm)) ?? entry;
  }

  private async suggestion(term: string): Promise<WordLookup> {
    const batch = await this.translator.translate([term], term);
    return {
      term,
      headword: term,
      found: false,
      phonetic: null,
      pronunciationSource: null,
      sourceUrl: null,
      senses: [],
      termTranslation: batch.translations[0] ?? null,
      translation: batch.outcome,
    };
  }

  private async offer(
    term: string,
    entry: DictionaryEntry,
  ): Promise<WordLookup> {
    const [pronunciation, translated] = await Promise.all([
      this.pronunciations.find(entry.headword),
      this.withMachineTranslations(entry),
    ]);
    return {
      term,
      headword: entry.headword,
      found: true,
      phonetic: entry.phonetic ?? pronunciation?.phonetic ?? null,
      pronunciationSource: pronunciation?.audioAddress ?? null,
      sourceUrl: entry.sourceUrl,
      senses: dictionaryFrenchFirst(translated.senses),
      termTranslation: null,
      translation: translated.outcome,
    };
  }

  private async withMachineTranslations(
    entry: DictionaryEntry,
  ): Promise<TranslatedSenses> {
    const senses = entry.senses.map(fromDictionary);
    const missing = senses
      .filter((sense) => sense.translation === null)
      .slice(0, MACHINE_TRANSLATIONS_MAX)
      .map((sense) => sense.definition);
    if (missing.length === 0) {
      return { senses, outcome: "complete" };
    }
    const batch = await this.translator.translate(
      missing.map(withoutUsageLabels),
      entry.headword,
    );
    const machine = new Map(
      missing.map((definition, position) => [
        definition,
        batch.translations[position] ?? null,
      ]),
    );
    return {
      outcome: batch.outcome,
      senses: senses.map((sense) => {
        const translation =
          sense.translation === null
            ? (machine.get(sense.definition) ?? null)
            : null;
        return translation === null
          ? sense
          : { ...sense, translation, translationOrigin: "machine" };
      }),
    };
  }
}
