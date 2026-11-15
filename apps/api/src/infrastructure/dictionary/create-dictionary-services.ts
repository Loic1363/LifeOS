import type { DictionaryService } from "../../application/learning/catalogs.js";
import type {
  Dictionary,
  PronunciationSource,
  Translator,
} from "../../application/learning/dictionary.js";
import {
  CatalogHttp,
  type FetchFunction,
  type Now,
  type Pause,
  waitFor,
} from "../catalogs/catalog-http.js";
import {
  APPLICATION_USER_AGENT,
  SEARCH_CACHE_CAPACITY,
  SEARCH_CACHE_MILLISECONDS,
} from "../catalogs/create-catalogs.js";
import { TimedCache } from "../catalogs/timed-cache.js";
import { DeepLTranslator } from "./deepl-translator.js";
import { FreeDictionaryClient } from "./free-dictionary-client.js";
import { KaikkiClient } from "./kaikki-client.js";
import { MyMemoryTranslator } from "./my-memory-translator.js";

export const FREE_DICTIONARY_URL = "https://freedictionaryapi.com";
export const KAIKKI_URL = "https://kaikki.org";
export const MY_MEMORY_URL = "https://api.mymemory.translated.net";
export const DEEPL_FREE_URL = "https://api-free.deepl.com";
export const DEEPL_PAID_URL = "https://api.deepl.com";
export const DEEPL_FREE_KEY_SUFFIX = ":fx";

export const FREE_DICTIONARY_PAUSE_MILLISECONDS = 250;
export const FREE_DICTIONARY_TIMEOUT_MILLISECONDS = 6000;
export const KAIKKI_PAUSE_MILLISECONDS = 250;
export const KAIKKI_TIMEOUT_MILLISECONDS = 4000;
export const MY_MEMORY_TIMEOUT_MILLISECONDS = 6000;
export const MY_MEMORY_LANES = 4;
export const DEEPL_TIMEOUT_MILLISECONDS = 8000;
export const AUDIO_TIMEOUT_MILLISECONDS = 10_000;

export interface DictionarySettings {
  readonly deeplApiKey: string | null;
  readonly myMemoryContact: string | null;
  readonly fetch?: FetchFunction;
  readonly pause?: Pause;
  readonly now?: Now;
}

export interface DictionaryServices {
  readonly dictionary: Dictionary;
  readonly translator: Translator;
  readonly pronunciations: PronunciationSource;
}

interface Transport {
  readonly fetch: FetchFunction;
  readonly pause: Pause;
  readonly now: Now;
}

interface Line {
  readonly catalog: DictionaryService;
  readonly serviceName: string;
  readonly pauseMilliseconds: number;
  readonly timeoutMilliseconds: number;
  readonly headers?: Readonly<Record<string, string>>;
}

function transportOf(settings: DictionarySettings): Transport {
  return {
    fetch: settings.fetch ?? ((url, init) => fetch(url, init)),
    pause: settings.pause ?? waitFor,
    now: settings.now ?? (() => Date.now()),
  };
}

function httpOf(transport: Transport, line: Line): CatalogHttp {
  return new CatalogHttp({
    ...transport,
    ...line,
    imageTimeoutMilliseconds: AUDIO_TIMEOUT_MILLISECONDS,
    userAgent: APPLICATION_USER_AGENT,
  });
}

function cacheOf<Value>(transport: Transport): TimedCache<Value> {
  return new TimedCache(
    SEARCH_CACHE_MILLISECONDS,
    SEARCH_CACHE_CAPACITY,
    transport.now,
  );
}

export function deeplUrlOf(apiKey: string): string {
  return apiKey.endsWith(DEEPL_FREE_KEY_SUFFIX)
    ? DEEPL_FREE_URL
    : DEEPL_PAID_URL;
}

function translatorOf(
  settings: DictionarySettings,
  transport: Transport,
): Translator {
  if (settings.deeplApiKey !== null) {
    return new DeepLTranslator(
      httpOf(transport, {
        catalog: "deepl",
        serviceName: "DeepL",
        pauseMilliseconds: 0,
        timeoutMilliseconds: DEEPL_TIMEOUT_MILLISECONDS,
        headers: { Authorization: `DeepL-Auth-Key ${settings.deeplApiKey}` },
      }),
      deeplUrlOf(settings.deeplApiKey),
      cacheOf(transport),
    );
  }
  return new MyMemoryTranslator(
    Array.from({ length: MY_MEMORY_LANES }, () =>
      httpOf(transport, {
        catalog: "my_memory",
        serviceName: "MyMemory",
        pauseMilliseconds: 0,
        timeoutMilliseconds: MY_MEMORY_TIMEOUT_MILLISECONDS,
      }),
    ),
    MY_MEMORY_URL,
    settings.myMemoryContact,
    cacheOf(transport),
  );
}

export function createDictionaryServices(
  settings: DictionarySettings,
): DictionaryServices {
  const transport = transportOf(settings);
  return {
    dictionary: new FreeDictionaryClient(
      httpOf(transport, {
        catalog: "free_dictionary",
        serviceName: "The dictionary",
        pauseMilliseconds: FREE_DICTIONARY_PAUSE_MILLISECONDS,
        timeoutMilliseconds: FREE_DICTIONARY_TIMEOUT_MILLISECONDS,
      }),
      FREE_DICTIONARY_URL,
      cacheOf(transport),
    ),
    translator: translatorOf(settings, transport),
    pronunciations: new KaikkiClient(
      httpOf(transport, {
        catalog: "kaikki",
        serviceName: "kaikki.org",
        pauseMilliseconds: KAIKKI_PAUSE_MILLISECONDS,
        timeoutMilliseconds: KAIKKI_TIMEOUT_MILLISECONDS,
      }),
      KAIKKI_URL,
    ),
  };
}
