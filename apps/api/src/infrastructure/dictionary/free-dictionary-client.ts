import { CatalogUnavailableError } from "../../application/learning/catalogs.js";
import type {
  Dictionary,
  DictionaryEntry,
} from "../../application/learning/dictionary.js";
import { type CatalogHttp, NOT_IN_CATALOG } from "../catalogs/catalog-http.js";
import type { TimedCache } from "../catalogs/timed-cache.js";
import { asObject } from "../garmin/json-reader.js";
import { toDictionaryEntry } from "./free-dictionary-mapping.js";

export const NO_ENTRY = Symbol("NoEntry");

export type CachedEntry = DictionaryEntry | typeof NO_ENTRY;

const REQUEST = "dictionary entry";

export function freeDictionaryEntryUrl(baseUrl: string, term: string): string {
  return `${baseUrl}/api/v1/entries/en/${encodeURIComponent(term)}?translations=true`;
}

export class FreeDictionaryClient implements Dictionary {
  constructor(
    private readonly http: CatalogHttp,
    private readonly baseUrl: string,
    private readonly entries: TimedCache<CachedEntry>,
  ) {}

  async entry(term: string): Promise<DictionaryEntry | null> {
    const cached = this.entries.get(term);
    if (cached !== undefined) {
      return cached === NO_ENTRY ? null : cached;
    }
    const entry = await this.ask(term);
    this.entries.set(term, entry ?? NO_ENTRY);
    return entry;
  }

  private async ask(term: string): Promise<DictionaryEntry | null> {
    const answer = await this.http.getJson(
      freeDictionaryEntryUrl(this.baseUrl, term),
      REQUEST,
    );
    if (answer === NOT_IN_CATALOG) {
      return null;
    }
    const body = asObject(answer);
    if (body === null || !Array.isArray(body["entries"])) {
      throw new CatalogUnavailableError(
        "free_dictionary",
        "unexpected_response",
        `The dictionary answered the ${REQUEST} request with an unexpected body`,
      );
    }
    return toDictionaryEntry(body, term);
  }
}
