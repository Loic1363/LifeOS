import { describe, expect, it } from "vitest";
import {
  formatBookProgress,
  formatEpisodeCode,
  formatEpisodeCount,
  formatEpisodePosition,
  formatEpisodesWatched,
  formatMeaningCount,
  formatPageCount,
  formatPageReference,
  formatReadingShare,
  formatSeriesYears,
  formatSightingCount,
  formatTimesMet,
  formatViewingCount,
  formatWordCount,
} from "./learning";

describe("series formats", () => {
  it("names an episode by its season and number", () => {
    expect(formatEpisodeCode(3, 13)).toBe("S3 E13");
  });

  it("gives the position of the latest viewing inside its season", () => {
    expect(formatEpisodePosition(3, 12, 26)).toBe("S3 · E12 of 26");
  });

  it("counts the distinct episodes watched against the stored episodes", () => {
    expect(formatEpisodesWatched(112, 201)).toBe("112 of 201 episodes");
    expect(formatEpisodesWatched(0, 1)).toBe("0 of 1 episode");
  });

  it("counts episodes and viewings in the singular and the plural", () => {
    expect(formatEpisodeCount(1)).toBe("1 episode");
    expect(formatEpisodeCount(2)).toBe("2 episodes");
    expect(formatViewingCount(1)).toBe("1 viewing");
    expect(formatViewingCount(214)).toBe("214 viewings");
  });

  it("writes the years of a series, ended or not", () => {
    expect(formatSeriesYears(2005, 2013)).toBe("2005–2013");
    expect(formatSeriesYears(2024, 2024)).toBe("2024");
    expect(formatSeriesYears(2024, null)).toBe("Since 2024");
    expect(formatSeriesYears(null, null)).toBe("");
  });
});

describe("book formats", () => {
  it("gives the current page against the page count", () => {
    expect(formatBookProgress(142, 320)).toBe("142 of 320 pages");
  });

  it("gives the page alone, without a percentage, when the page count is unknown", () => {
    expect(formatBookProgress(142, null)).toBe("Page 142");
    expect(formatReadingShare(142, null)).toBeNull();
  });

  it("gives the page count, or nothing to count, before the first entry", () => {
    expect(formatBookProgress(null, 320)).toBe("320 pages");
    expect(formatBookProgress(null, null)).toBe("Not started");
    expect(formatReadingShare(null, 320)).toBeNull();
  });

  it("gives the share read as a percentage", () => {
    expect(formatReadingShare(142, 320)).toBe("44 %");
    expect(formatReadingShare(320, 320)).toBe("100 %");
  });

  it("counts pages in the singular and the plural", () => {
    expect(formatPageCount(1)).toBe("1 page");
    expect(formatPageCount(30)).toBe("30 pages");
  });
});

describe("vocabulary formats", () => {
  it("counts words, meanings and sightings in the singular and the plural", () => {
    expect(formatWordCount(1)).toBe("1 word");
    expect(formatWordCount(26)).toBe("26 words");
    expect(formatMeaningCount(1)).toBe("1 meaning");
    expect(formatMeaningCount(2)).toBe("2 meanings");
    expect(formatSightingCount(1)).toBe("1 sighting");
    expect(formatSightingCount(36)).toBe("36 sightings");
  });

  it("says how many times a word was met, in plain words", () => {
    expect(formatTimesMet(0)).toBe("Not met yet");
    expect(formatTimesMet(1)).toBe("Met once");
    expect(formatTimesMet(3)).toBe("Met 3 times");
  });

  it("refers to a page of a book", () => {
    expect(formatPageReference(54)).toBe("p. 54");
  });
});
