import { describe, expect, it } from "vitest";
import {
  type BookResultDetails,
  bareResultsLast,
  isBareResult,
} from "./book-search.js";

interface NamedResult extends BookResultDetails {
  readonly title: string;
}

const COMPLETE: NamedResult = {
  title: "Bird Box",
  language: "english",
  pageCount: 262,
  coverId: 8_231_856,
};
const BARE: NamedResult = {
  title: "Birdbox",
  language: null,
  pageCount: null,
  coverId: null,
};

function titles(results: readonly NamedResult[]): string[] {
  return results.map((result) => result.title);
}

describe("a bare search result", () => {
  it("has no cover, no page count and no language", () => {
    expect(isBareResult(BARE)).toBe(true);
    expect(isBareResult(COMPLETE)).toBe(false);
  });

  it("is not a result that misses only one or two of them", () => {
    expect(isBareResult({ ...BARE, coverId: 12 })).toBe(false);
    expect(isBareResult({ ...BARE, pageCount: 300 })).toBe(false);
    expect(isBareResult({ ...BARE, language: "french" })).toBe(false);
    expect(isBareResult({ ...COMPLETE, coverId: null })).toBe(false);
  });
});

describe("the order of book search results", () => {
  it("lists the bare results after the others", () => {
    expect(titles(bareResultsLast([BARE, COMPLETE]))).toEqual([
      "Bird Box",
      "Birdbox",
    ]);
  });

  it("keeps the catalog order within each group", () => {
    const results: NamedResult[] = [
      { ...BARE, title: "bare 1" },
      { ...COMPLETE, title: "complete 1" },
      { ...BARE, title: "bare 2" },
      { ...COMPLETE, title: "partial", coverId: null, pageCount: null },
      { ...COMPLETE, title: "complete 2" },
      { ...BARE, title: "bare 3" },
    ];
    expect(titles(bareResultsLast(results))).toEqual([
      "complete 1",
      "partial",
      "complete 2",
      "bare 1",
      "bare 2",
      "bare 3",
    ]);
  });

  it("leaves a list without bare results, or with only bare results, as it is", () => {
    const complete = [COMPLETE, { ...COMPLETE, title: "Malorie" }];
    const bare = [BARE, { ...BARE, title: "Untitled" }];
    expect(bareResultsLast(complete)).toEqual(complete);
    expect(bareResultsLast(bare)).toEqual(bare);
    expect(bareResultsLast([])).toEqual([]);
  });
});
