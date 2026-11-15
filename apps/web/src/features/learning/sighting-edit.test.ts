import type { Sighting } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { draftOfSighting, sightingUpdateOf } from "./sighting-edit";

const IN_EPISODE: Sighting = {
  id: 101,
  place: {
    kind: "episode",
    seriesId: 1,
    seriesName: "The Office",
    episodeId: 313,
    season: 3,
    number: 13,
    title: "Traveling Salesmen",
  },
  day: "2026-11-10",
  line: "I'm working out today",
  contextNote: null,
};

const IN_BOOK: Sighting = {
  id: 102,
  place: { kind: "book", bookId: 7, title: "Bird Box", page: 54 },
  day: "2026-11-11",
  line: null,
  contextNote: "Malorie, before the river",
};

describe("the draft of a sighting edit", () => {
  it("starts from the stored day, line, context note and page", () => {
    expect(draftOfSighting(IN_EPISODE)).toEqual({
      day: "2026-11-10",
      line: "I'm working out today",
      contextNote: "",
      page: "",
    });
    expect(draftOfSighting(IN_BOOK)).toEqual({
      day: "2026-11-11",
      line: "",
      contextNote: "Malorie, before the river",
      page: "54",
    });
  });

  it("has an empty page for a book sighting without one", () => {
    expect(
      draftOfSighting({
        ...IN_BOOK,
        place: { kind: "book", bookId: 7, title: "Bird Box", page: null },
      }).page,
    ).toBe("");
  });
});

describe("the update sent for a sighting", () => {
  it("cleans the texts and never sends a page for an episode", () => {
    expect(
      sightingUpdateOf(IN_EPISODE, {
        day: "2026-11-08",
        line: "  I worked out  ",
        contextNote: "   ",
        page: "12",
      }),
    ).toEqual({
      day: "2026-11-08",
      line: "I worked out",
      contextNote: null,
      page: null,
    });
  });

  it("sends the page of a book as a number, or none when it is cleared", () => {
    const draft = draftOfSighting(IN_BOOK);
    expect(sightingUpdateOf(IN_BOOK, { ...draft, page: " 61 " }).page).toBe(61);
    expect(sightingUpdateOf(IN_BOOK, { ...draft, page: "" }).page).toBeNull();
  });
});
