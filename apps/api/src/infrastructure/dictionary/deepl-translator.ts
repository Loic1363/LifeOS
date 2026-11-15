import { isCatalogUnavailableError } from "../../application/learning/catalogs.js";
import type {
  TranslationBatch,
  TranslationOutcome,
  Translator,
} from "../../application/learning/dictionary.js";
import { type CatalogHttp, NOT_IN_CATALOG } from "../catalogs/catalog-http.js";
import type { TimedCache } from "../catalogs/timed-cache.js";
import { asObject, objectsOf, readString } from "../garmin/json-reader.js";

export const DEEPL_SOURCE_LANGUAGE = "EN";
export const DEEPL_TARGET_LANGUAGE = "FR";
export const DEEPL_TRANSLATION_MAX_LENGTH = 300;

const REQUEST = "translation";

export function deeplTranslateUrl(baseUrl: string): string {
  return `${baseUrl}/v2/translate`;
}

function readTranslations(
  answer: unknown,
  expected: number,
): readonly (string | null)[] | null {
  const body = answer === NOT_IN_CATALOG ? null : asObject(answer);
  const translations = body === null ? [] : objectsOf(body["translations"]);
  if (translations.length !== expected) {
    return null;
  }
  return translations.map((translation) => {
    const text = readString(translation, "text")?.trim() ?? "";
    return text === "" || text.length > DEEPL_TRANSLATION_MAX_LENGTH
      ? null
      : text;
  });
}

export class DeepLTranslator implements Translator {
  constructor(
    private readonly http: CatalogHttp,
    private readonly baseUrl: string,
    private readonly translations: TimedCache<string>,
  ) {}

  async translate(
    texts: readonly string[],
    context: string,
  ): Promise<TranslationBatch> {
    const missing = [
      ...new Set(
        texts.filter((text) => this.translations.get(text) === undefined),
      ),
    ];
    const outcome =
      missing.length === 0 ? "complete" : await this.ask(missing, context);
    return {
      translations: texts.map((text) => this.translations.get(text) ?? null),
      outcome,
    };
  }

  private async ask(
    texts: readonly string[],
    context: string,
  ): Promise<TranslationOutcome> {
    try {
      const translations = readTranslations(
        await this.http.postJson(
          deeplTranslateUrl(this.baseUrl),
          {
            text: texts,
            source_lang: DEEPL_SOURCE_LANGUAGE,
            target_lang: DEEPL_TARGET_LANGUAGE,
            context,
          },
          REQUEST,
        ),
        texts.length,
      );
      if (translations === null) {
        return "unavailable";
      }
      texts.forEach((text, position) => {
        const translation = translations[position] ?? null;
        if (translation !== null) {
          this.translations.set(text, translation);
        }
      });
      return "complete";
    } catch (error) {
      if (!isCatalogUnavailableError(error)) {
        throw error;
      }
      return error.failure === "allowance_used_up"
        ? "allowance_used_up"
        : "unavailable";
    }
  }
}
