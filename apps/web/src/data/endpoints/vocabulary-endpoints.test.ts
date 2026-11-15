import { describe, expect, it } from "vitest";
import { vocabularyParameters } from "./vocabulary-endpoints";

describe("vocabularyParameters", () => {
  it("sends the sort alone when nothing narrows the list", () => {
    expect(vocabularyParameters({ sort: "recent" }).toString()).toBe(
      "sort=recent",
    );
    expect(
      vocabularyParameters({ text: "   ", sort: "alphabetical" }).toString(),
    ).toBe("sort=alphabetical");
  });

  it("sends the trimmed search text and the chosen place", () => {
    expect(
      vocabularyParameters({
        text: " work ",
        seriesId: 1,
        season: 0,
        episodeId: 41,
        sort: "most_met",
      }).toString(),
    ).toBe("q=work&seriesId=1&season=0&episodeId=41&sort=most_met");
    expect(vocabularyParameters({ bookId: 7, sort: "recent" }).toString()).toBe(
      "bookId=7&sort=recent",
    );
  });
});
