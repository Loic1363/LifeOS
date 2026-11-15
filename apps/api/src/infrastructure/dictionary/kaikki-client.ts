import { isCatalogUnavailableError } from "../../application/learning/catalogs.js";
import type {
  Pronunciation,
  PronunciationSource,
} from "../../application/learning/dictionary.js";
import type { WordAudio } from "../../application/learning/vocabulary-repository.js";
import {
  type CatalogHttp,
  type FileRequest,
  NOT_IN_CATALOG,
} from "../catalogs/catalog-http.js";
import {
  type JsonObject,
  asObject,
  objectsOf,
  readString,
} from "../garmin/json-reader.js";

export const PRONUNCIATION_ADDRESS_PREFIX = "https://upload.wikimedia.org/";
export const PRONUNCIATION_ADDRESS_MAX_LENGTH = 400;
export const PRONUNCIATION_MAX_BYTES = 500_000;
export const PHONETIC_MAX_LENGTH = 120;

const REQUEST = "pronunciation";
const PREFERRED_ACCENTS = ["US", "General-American"];
const AUDIO_FILE: FileRequest = {
  accept: "audio/mpeg",
  mediaTypes: /^audio\/(mpeg|mp3)$/,
  maxBytes: PRONUNCIATION_MAX_BYTES,
};

function tagsOf(sound: JsonObject): readonly unknown[] {
  const tags = sound["tags"];
  return Array.isArray(tags) ? tags : [];
}

function preferredFirst(sounds: readonly JsonObject[]): JsonObject | null {
  return (
    sounds.find((sound) =>
      tagsOf(sound).some(
        (tag) => typeof tag === "string" && PREFERRED_ACCENTS.includes(tag),
      ),
    ) ??
    sounds[0] ??
    null
  );
}

export function isPronunciationAddress(address: string): boolean {
  return (
    address.startsWith(PRONUNCIATION_ADDRESS_PREFIX) &&
    address.length <= PRONUNCIATION_ADDRESS_MAX_LENGTH
  );
}

function linesOf(text: string): readonly JsonObject[] {
  return text.split("\n").flatMap((line) => {
    if (line.trim() === "") {
      return [];
    }
    try {
      const entry = asObject(JSON.parse(line) as unknown);
      return entry === null ? [] : [entry];
    } catch {
      return [];
    }
  });
}

export function toPronunciation(text: string): Pronunciation | null {
  const sounds = linesOf(text).flatMap((entry) => objectsOf(entry["sounds"]));
  const spoken = preferredFirst(
    sounds.filter((sound) => {
      const address = readString(sound, "mp3_url");
      return address !== null && isPronunciationAddress(address);
    }),
  );
  const written = preferredFirst(
    sounds.filter((sound) => {
      const ipa = readString(sound, "ipa");
      return ipa !== null && ipa.trim().length <= PHONETIC_MAX_LENGTH;
    }),
  );
  if (spoken === null && written === null) {
    return null;
  }
  return {
    phonetic:
      written === null ? null : (readString(written, "ipa")?.trim() ?? null),
    audioAddress: spoken === null ? null : readString(spoken, "mp3_url"),
  };
}

export function kaikkiWordUrl(baseUrl: string, term: string): string {
  const path = [term.slice(0, 1), term.slice(0, 2), term]
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${baseUrl}/dictionary/English/meaning/${path}.jsonl`;
}

export class KaikkiClient implements PronunciationSource {
  constructor(
    private readonly http: CatalogHttp,
    private readonly baseUrl: string,
  ) {}

  async find(term: string): Promise<Pronunciation | null> {
    try {
      const text = await this.http.getText(
        kaikkiWordUrl(this.baseUrl, term),
        REQUEST,
      );
      return text === NOT_IN_CATALOG ? null : toPronunciation(text);
    } catch (error) {
      if (isCatalogUnavailableError(error)) {
        return null;
      }
      throw error;
    }
  }

  audio(address: string): Promise<WordAudio | null> {
    return isPronunciationAddress(address)
      ? this.http.getFile(address, AUDIO_FILE)
      : Promise.resolve(null);
  }
}
