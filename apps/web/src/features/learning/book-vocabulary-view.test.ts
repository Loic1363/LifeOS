import type { BookVocabulary, BookVocabularyEntry } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  BOOK_PANEL_WORDS,
  bookTotalsLine,
  latestWords,
  listedEntries,
  sectionsOf,
} from "./book-vocabulary-view";

function entry(
  sightingId: number,
  wordId: number,
  term: string,
  page: number | null,
  day: string,
  line: string | null = null,
): BookVocabularyEntry {
  return {
    sightingId,
    day,
    line,
    contextNote: null,
    page,
    word: { id: wordId, term, phonetic: null, audioUrl: null },
    sense: {
      id: wordId * 10,
      partOfSpeech: "noun",
      translation: `traduction de ${term}`,
      ownNote: null,
    },
  };
}

const SQUINT = entry(
  1,
  1,
  "squint",
  12,
  "2026-11-02",
  "I squint at the light.",
);
const NUMB = entry(2, 2, "numb", 48, "2026-11-05");
const SQUINT_AGAIN = entry(3, 1, "squint", 104, "2026-11-09");
const OAR = entry(4, 3, "oar", null, "2026-11-08");
const DREAD = entry(5, 4, "dread", null, "2026-11-08");

const BOOK: BookVocabulary = {
  bookId: 3,
  title: "Project Hail Mary",
  authors: ["Andy Weir"],
  coverUrl: null,
  totals: { words: 4, sightings: 5 },
  entries: [SQUINT, NUMB, SQUINT_AGAIN, OAR, DREAD],
};

function terms(entries: readonly BookVocabularyEntry[]): readonly string[] {
  return entries.map((each) => each.word.term);
}

describe("the vocabulary of a book", () => {
  it("keeps the page order it receives and puts the words without a page apart, last", () => {
    const { paged, unpaged } = sectionsOf(listedEntries(BOOK, ""));

    expect(paged.map((each) => [each.page, each.word.term])).toEqual([
      [12, "squint"],
      [48, "numb"],
      [104, "squint"],
    ]);
    expect(terms(unpaged)).toEqual(["oar", "dread"]);
  });

  it("has no section without a page when every word has one", () => {
    expect(sectionsOf([SQUINT, NUMB]).unpaged).toEqual([]);
    expect(sectionsOf([OAR]).paged).toEqual([]);
  });

  it("is searched by term, meaning, line and note", () => {
    expect(terms(listedEntries(BOOK, "NUM"))).toEqual(["numb"]);
    expect(terms(listedEntries(BOOK, "the light"))).toEqual(["squint"]);
    expect(terms(listedEntries(BOOK, "traduction de oar"))).toEqual(["oar"]);
    expect(listedEntries(BOOK, "zzz")).toEqual([]);
    expect(listedEntries(BOOK, "  ")).toEqual(BOOK.entries);
  });

  it("totals its words and sightings", () => {
    expect(bookTotalsLine(BOOK.totals)).toBe("4 words · 5 sightings");
    expect(bookTotalsLine({ words: 1, sightings: 1 })).toBe(
      "1 word · 1 sighting",
    );
  });
});

describe("the latest words of a book", () => {
  it("are its words from the most recently met, each once, with the page of that sighting", () => {
    expect(
      latestWords(BOOK).map((each) => [each.word.term, each.page]),
    ).toEqual([
      ["squint", 104],
      ["dread", null],
      ["oar", null],
      ["numb", 48],
    ]);
  });

  it("are five at most", () => {
    const many: BookVocabulary = {
      ...BOOK,
      entries: Array.from({ length: 8 }, (_unused, index) =>
        entry(
          index + 1,
          index + 1,
          `word ${String(index + 1)}`,
          index + 1,
          "2026-11-01",
        ),
      ),
    };

    expect(BOOK_PANEL_WORDS).toBe(5);
    expect(terms(latestWords(many))).toEqual([
      "word 8",
      "word 7",
      "word 6",
      "word 5",
      "word 4",
    ]);
    expect(latestWords(many, 2)).toHaveLength(2);
  });
});
