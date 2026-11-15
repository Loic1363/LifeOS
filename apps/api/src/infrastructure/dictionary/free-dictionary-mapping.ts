import type {
  DictionaryEntry,
  DictionarySense,
} from "../../application/learning/dictionary.js";
import type { PartOfSpeech } from "../../domain/learning/vocabulary.js";
import {
  type JsonObject,
  objectsOf,
  readString,
} from "../garmin/json-reader.js";

export const SENSES_MAX = 30;
export const DEFINITION_MAX_LENGTH = 1000;
export const EXAMPLE_MAX_LENGTH = 500;
export const TRANSLATION_MAX_LENGTH = 300;
export const PHONETIC_MAX_LENGTH = 120;
export const SOURCE_URL_MAX_LENGTH = 300;

const FRENCH = "fr";
const FORM_OF_TAG = "form of";
const TRANSLATION_SEPARATOR = ", ";
const SECURE_SCHEME = "https://";
const PREFERRED_ACCENTS = ["US", "General American"];
const RELATED_WORDS_LIST =
  /^(near-)?(synonyms?|antonyms?|hypernyms?|hyponyms?|meronyms?|holonyms?|troponyms?|coordinate terms?|alternative forms?)\b[^:]*:/i;

const PART_OF_SPEECH_BY_NAME: Readonly<Record<string, PartOfSpeech>> = {
  noun: "noun",
  "proper noun": "noun",
  name: "noun",
  verb: "verb",
  adjective: "adjective",
  adverb: "adverb",
  pronoun: "pronoun",
  preposition: "preposition",
  conjunction: "conjunction",
  determiner: "determiner",
  article: "determiner",
  interjection: "interjection",
  phrase: "phrase",
  "prepositional phrase": "phrase",
  proverb: "phrase",
  idiom: "phrase",
};

interface ReadSense extends DictionarySense {
  readonly isForm: boolean;
}

function stringsOf(value: unknown): readonly string[] {
  return Array.isArray(value)
    ? value.filter(
        (item): item is string =>
          typeof item === "string" && item.trim() !== "",
      )
    : [];
}

export function partOfSpeechOf(name: string | null): PartOfSpeech {
  return PART_OF_SPEECH_BY_NAME[name?.trim().toLowerCase() ?? ""] ?? "other";
}

function exampleOf(sense: JsonObject): string | null {
  const example = stringsOf(sense["examples"]).find(
    (candidate) => !RELATED_WORDS_LIST.test(candidate.trim()),
  );
  return example === undefined
    ? null
    : example.trim().slice(0, EXAMPLE_MAX_LENGTH);
}

function frenchWordsOf(sense: JsonObject): readonly string[] {
  const words = objectsOf(sense["translations"]).flatMap((translation) => {
    const word = readString(translation, "word");
    return readString(translation, "language", "code") === FRENCH &&
      word !== null
      ? [word.trim()]
      : [];
  });
  return [...new Set(words)];
}

export function joinWithinLength(
  words: readonly string[],
  maxLength: number,
): string | null {
  let joined = "";
  for (const word of words) {
    const longer =
      joined === "" ? word : `${joined}${TRANSLATION_SEPARATOR}${word}`;
    if (longer.length > maxLength) {
      break;
    }
    joined = longer;
  }
  return joined === "" ? null : joined;
}

function readSense(
  sense: JsonObject,
  partOfSpeech: PartOfSpeech,
): readonly ReadSense[] {
  const definition = readString(sense, "definition");
  const own: readonly ReadSense[] =
    definition === null
      ? []
      : [
          {
            partOfSpeech,
            definition: definition.trim().slice(0, DEFINITION_MAX_LENGTH),
            example: exampleOf(sense),
            translation: joinWithinLength(
              frenchWordsOf(sense),
              TRANSLATION_MAX_LENGTH,
            ),
            isForm: stringsOf(sense["tags"]).includes(FORM_OF_TAG),
          },
        ];
  return [
    ...own,
    ...objectsOf(sense["subsenses"]).flatMap((finer) =>
      readSense(finer, partOfSpeech),
    ),
  ];
}

function readSenses(entries: readonly JsonObject[]): readonly ReadSense[] {
  return entries.flatMap((entry) => {
    const partOfSpeech = partOfSpeechOf(readString(entry, "partOfSpeech"));
    return objectsOf(entry["senses"]).flatMap((sense) =>
      readSense(sense, partOfSpeech),
    );
  });
}

export function baseFormOf(definition: string): string | null {
  const [beforeColon = ""] = definition.split(":");
  const marker = beforeColon.lastIndexOf(" of ");
  if (marker === -1) {
    return null;
  }
  const base = beforeColon
    .slice(marker + " of ".length)
    .replace(/[.;,]+$/, "")
    .trim();
  return base === "" ? null : base;
}

export function phoneticOf(entries: readonly JsonObject[]): string | null {
  const pronunciations = entries
    .flatMap((entry) => objectsOf(entry["pronunciations"]))
    .filter(
      (pronunciation) =>
        readString(pronunciation, "type") === "ipa" &&
        readString(pronunciation, "text") !== null,
    );
  const preferred =
    pronunciations.find((pronunciation) =>
      stringsOf(pronunciation["tags"]).some((tag) =>
        PREFERRED_ACCENTS.includes(tag),
      ),
    ) ?? pronunciations[0];
  const text = preferred === undefined ? null : readString(preferred, "text");
  return text === null || text.trim().length > PHONETIC_MAX_LENGTH
    ? null
    : text.trim();
}

function sourceUrlOf(body: JsonObject): string | null {
  const address = readString(body, "source", "url");
  if (!address?.startsWith(SECURE_SCHEME)) {
    return null;
  }
  const encoded = encodeURI(address.trim());
  return encoded.length > SOURCE_URL_MAX_LENGTH ? null : encoded;
}

function withoutFormMark(sense: ReadSense): DictionarySense {
  return {
    partOfSpeech: sense.partOfSpeech,
    definition: sense.definition,
    example: sense.example,
    translation: sense.translation,
  };
}

export function toDictionaryEntry(
  body: JsonObject,
  askedTerm: string,
): DictionaryEntry | null {
  const entries = objectsOf(body["entries"]);
  const senses = readSenses(entries);
  if (senses.length === 0) {
    return null;
  }
  const meanings = senses.filter((sense) => !sense.isForm);
  const [firstForm] = senses;
  return {
    headword: readString(body, "word")?.trim() ?? askedTerm,
    phonetic: phoneticOf(entries),
    sourceUrl: sourceUrlOf(body),
    senses: (meanings.length === 0 ? senses : meanings)
      .slice(0, SENSES_MAX)
      .map(withoutFormMark),
    baseForm:
      meanings.length === 0 && firstForm !== undefined
        ? baseFormOf(firstForm.definition)
        : null,
  };
}
