import type {
  CatalogEpisode,
  CatalogSeries,
  CatalogSeriesResult,
} from "../../application/learning/catalogs.js";
import {
  type CalendarDate,
  parseCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import {
  type JsonObject,
  objectsOf,
  readNumber,
  readPath,
  readString,
} from "../garmin/json-reader.js";

const NAME_MAX_LENGTH = 200;
const NETWORK_MAX_LENGTH = 120;
const TITLE_MAX_LENGTH = 300;
const URL_MAX_LENGTH = 300;
const SMALLINT_MAX = 32_767;
const SECURE_SCHEME = "https://";

function identifierOf(object: JsonObject): number | null {
  const id = readNumber(object, "id");
  return id !== null && Number.isInteger(id) && id >= 1 ? id : null;
}

function dateOf(object: JsonObject, field: string): CalendarDate | null {
  const text = readString(object, field);
  if (text === null) {
    return null;
  }
  const parsed = parseCalendarDate(text);
  return parsed.ok ? parsed.value : null;
}

function positionOf(
  object: JsonObject,
  field: string,
  minimum: number,
): number | null {
  const value = readNumber(object, field);
  return value !== null &&
    Number.isInteger(value) &&
    value >= minimum &&
    value <= SMALLINT_MAX
    ? value
    : null;
}

function secureAddress(object: JsonObject, ...path: string[]): string | null {
  const address = readString(object, ...path);
  return address !== null &&
    address.startsWith(SECURE_SCHEME) &&
    address.length <= URL_MAX_LENGTH
    ? address
    : null;
}

export function toSeriesResult(show: JsonObject): CatalogSeriesResult | null {
  const tvmazeId = identifierOf(show);
  const name = readString(show, "name");
  if (tvmazeId === null || name === null) {
    return null;
  }
  const network =
    readString(show, "network", "name") ??
    readString(show, "webChannel", "name");
  return {
    tvmazeId,
    name: name.slice(0, NAME_MAX_LENGTH),
    premiered: dateOf(show, "premiered"),
    ended: dateOf(show, "ended"),
    network: network === null ? null : network.slice(0, NETWORK_MAX_LENGTH),
  };
}

export function toCatalogEpisode(episode: JsonObject): CatalogEpisode | null {
  const tvmazeId = identifierOf(episode);
  const season = positionOf(episode, "season", 0);
  const number = positionOf(episode, "number", 1);
  if (tvmazeId === null || season === null || number === null) {
    return null;
  }
  return {
    tvmazeId,
    season,
    number,
    title: (readString(episode, "name") ?? `Episode ${String(number)}`).slice(
      0,
      TITLE_MAX_LENGTH,
    ),
    airDate: dateOf(episode, "airdate"),
  };
}

export function toCatalogSeries(show: JsonObject): CatalogSeries | null {
  const result = toSeriesResult(show);
  if (result === null) {
    return null;
  }
  return {
    ...result,
    tvmazeUrl: secureAddress(show, "url"),
    imageUrls: [
      secureAddress(show, "image", "original"),
      secureAddress(show, "image", "medium"),
    ].filter((address): address is string => address !== null),
    episodes: objectsOf(readPath(show, ["_embedded", "episodes"])).flatMap(
      (episode) => {
        const mapped = toCatalogEpisode(episode);
        return mapped === null ? [] : [mapped];
      },
    ),
  };
}
