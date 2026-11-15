import type { CatalogBookResult } from "../../application/learning/catalogs.js";
import type { LearningLanguage } from "../../domain/learning/learning-values.js";
import {
  type JsonObject,
  objectsOf,
  readNumber,
  readPath,
  readString,
} from "../garmin/json-reader.js";

const WORK_KEY = /^\/works\/(OL\d{1,12}W)$/;
const EDITION_KEY = /^\/books\/(OL\d{1,12}M)$/;
const TITLE_MAX_LENGTH = 200;
const AUTHOR_MAX_LENGTH = 120;
const AUTHORS_MAX = 10;
const PAGE_COUNT_MAX = 20_000;

const LANGUAGE_BY_CODE: Readonly<Record<string, LearningLanguage>> = {
  fre: "french",
  eng: "english",
};

export const OPEN_LIBRARY_LANGUAGE_PARAMETER: Readonly<
  Record<LearningLanguage, string>
> = { french: "fr", english: "en" };

function keyOf(object: JsonObject, pattern: RegExp): string | null {
  return pattern.exec(readString(object, "key") ?? "")?.[1] ?? null;
}

function positiveInteger(value: number | null, maximum: number): number | null {
  return value !== null &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= maximum
    ? value
    : null;
}

function stringsOf(value: unknown): readonly string[] {
  return Array.isArray(value)
    ? value.filter(
        (item): item is string =>
          typeof item === "string" && item.trim() !== "",
      )
    : [];
}

function languageOf(edition: JsonObject | null): LearningLanguage | null {
  const codes = edition === null ? [] : stringsOf(edition["language"]);
  for (const code of codes) {
    const language = LANGUAGE_BY_CODE[code];
    if (language !== undefined) {
      return language;
    }
  }
  return null;
}

export function coverIdsOf(editions: readonly JsonObject[]): readonly number[] {
  const coverIds = editions.flatMap((edition) => {
    const covers: unknown = edition["covers"];
    return Array.isArray(covers)
      ? covers.filter(
          (cover): cover is number =>
            typeof cover === "number" && Number.isInteger(cover) && cover >= 1,
        )
      : [];
  });
  return [...new Set(coverIds)];
}

export function pageCountOf(value: number | null): number | null {
  return positiveInteger(value, PAGE_COUNT_MAX);
}

export function toBookResult(work: JsonObject): CatalogBookResult | null {
  const workKey = keyOf(work, WORK_KEY);
  const edition = objectsOf(readPath(work, ["editions", "docs"]))[0] ?? null;
  const title =
    (edition === null ? null : readString(edition, "title")) ??
    readString(work, "title");
  if (workKey === null || title === null) {
    return null;
  }
  const firstPublishYear = readNumber(work, "first_publish_year");
  return {
    workKey,
    editionKey: edition === null ? null : keyOf(edition, EDITION_KEY),
    title: title.slice(0, TITLE_MAX_LENGTH),
    authors: stringsOf(work["author_name"])
      .slice(0, AUTHORS_MAX)
      .map((author) => author.trim().slice(0, AUTHOR_MAX_LENGTH)),
    firstPublishYear:
      firstPublishYear !== null && Number.isInteger(firstPublishYear)
        ? firstPublishYear
        : null,
    language: languageOf(edition),
    pageCount: pageCountOf(readNumber(work, "number_of_pages_median")),
    coverId: positiveInteger(
      (edition === null ? null : readNumber(edition, "cover_i")) ??
        readNumber(work, "cover_i"),
      Number.MAX_SAFE_INTEGER,
    ),
  };
}
