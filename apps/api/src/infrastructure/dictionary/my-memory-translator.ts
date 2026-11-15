import { isCatalogUnavailableError } from "../../application/learning/catalogs.js";
import type {
  TranslationBatch,
  TranslationOutcome,
  Translator,
} from "../../application/learning/dictionary.js";
import { type CatalogHttp, NOT_IN_CATALOG } from "../catalogs/catalog-http.js";
import type { TimedCache } from "../catalogs/timed-cache.js";
import { asObject, readNumber, readString } from "../garmin/json-reader.js";
import { decodeEntities, worstOutcome } from "./translation-text.js";

export const MY_MEMORY_TEXT_MAX_BYTES = 500;
export const MY_MEMORY_LANGUAGE_PAIR = "en|fr";
export const MY_MEMORY_TRANSLATION_MAX_LENGTH = 300;

const REQUEST = "translation";
const ALLOWANCE_STATUS = 429;
const ALLOWANCE_WARNING = /^MYMEMORY WARNING/i;

interface Answer {
  readonly translation: string | null;
  readonly outcome: TranslationOutcome;
}

const NOTHING_TRANSLATED: Answer = { translation: null, outcome: "complete" };
const ALLOWANCE_USED_UP: Answer = {
  translation: null,
  outcome: "allowance_used_up",
};
const UNAVAILABLE: Answer = { translation: null, outcome: "unavailable" };

export function myMemoryUrl(
  baseUrl: string,
  text: string,
  contact: string | null,
): string {
  const parameters = new URLSearchParams({
    q: text,
    langpair: MY_MEMORY_LANGUAGE_PAIR,
    ...(contact === null ? {} : { de: contact }),
  });
  return `${baseUrl}/get?${parameters.toString()}`;
}

function readAnswer(answer: unknown): Answer {
  const body = answer === NOT_IN_CATALOG ? null : asObject(answer);
  if (body === null) {
    return UNAVAILABLE;
  }
  const translated = readString(body, "responseData", "translatedText");
  if (
    body["quotaFinished"] === true ||
    readNumber(body, "responseStatus") === ALLOWANCE_STATUS ||
    (translated !== null && ALLOWANCE_WARNING.test(translated))
  ) {
    return ALLOWANCE_USED_UP;
  }
  if (translated === null) {
    return UNAVAILABLE;
  }
  const translation = decodeEntities(translated).trim();
  return translation === "" ||
    translation.length > MY_MEMORY_TRANSLATION_MAX_LENGTH
    ? NOTHING_TRANSLATED
    : { translation, outcome: "complete" };
}

export class MyMemoryTranslator implements Translator {
  constructor(
    private readonly lanes: readonly CatalogHttp[],
    private readonly baseUrl: string,
    private readonly contact: string | null,
    private readonly translations: TimedCache<string>,
  ) {}

  async translate(texts: readonly string[]): Promise<TranslationBatch> {
    const answers = await Promise.all(
      texts.map((text, position) => this.translateOne(text, position)),
    );
    return {
      translations: answers.map((answer) => answer.translation),
      outcome: worstOutcome(answers.map((answer) => answer.outcome)),
    };
  }

  private async translateOne(text: string, position: number): Promise<Answer> {
    const cached = this.translations.get(text);
    if (cached !== undefined) {
      return { translation: cached, outcome: "complete" };
    }
    const lane = this.lanes[position % this.lanes.length];
    if (
      lane === undefined ||
      Buffer.byteLength(text) > MY_MEMORY_TEXT_MAX_BYTES
    ) {
      return NOTHING_TRANSLATED;
    }
    const answer = await this.ask(lane, text);
    if (answer.translation !== null) {
      this.translations.set(text, answer.translation);
    }
    return answer;
  }

  private async ask(lane: CatalogHttp, text: string): Promise<Answer> {
    try {
      return readAnswer(
        await lane.getJson(
          myMemoryUrl(this.baseUrl, text, this.contact),
          REQUEST,
        ),
      );
    } catch (error) {
      if (!isCatalogUnavailableError(error)) {
        throw error;
      }
      return error.failure === "rate_limited" ? ALLOWANCE_USED_UP : UNAVAILABLE;
    }
  }
}
