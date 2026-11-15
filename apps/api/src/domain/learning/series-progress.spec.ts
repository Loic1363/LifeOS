import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import { type Episode, episodeAfter, seasonsOf } from "./episodes.js";
import {
  FIRST_VIEWING_LANGUAGES,
  statusOnceStarted,
} from "./learning-values.js";
import { nextEpisode, seriesProgress } from "./series-progress.js";
import {
  type Viewing,
  languagesOfNextViewing,
  latestViewing,
  newestFirst,
  viewingCountByEpisode,
} from "./viewings.js";

function episode(id: number, season: number, number: number): Episode {
  return {
    id,
    season,
    number,
    title: `S${String(season)} E${String(number)}`,
    airDate: null,
  };
}

const EPISODES: readonly Episode[] = [
  episode(21, 2, 1),
  episode(12, 1, 2),
  episode(11, 1, 1),
  episode(22, 2, 2),
  episode(13, 1, 3),
];

function viewing(
  id: number,
  episodeId: number,
  day: number,
  languages: Partial<Viewing> = {},
): Viewing {
  return {
    id,
    episodeId,
    day: unsafeCalendarDate(2026, 11, day),
    audioLanguage: "english",
    subtitles: "english",
    ...languages,
  };
}

describe("episode order", () => {
  it("groups episodes by season, in season then episode order", () => {
    expect(
      seasonsOf(EPISODES).map((season) => [
        season.number,
        season.episodes.map((each) => each.id),
      ]),
    ).toEqual([
      [1, [11, 12, 13]],
      [2, [21, 22]],
    ]);
  });

  it("gives the first episode when nothing was watched", () => {
    expect(episodeAfter(EPISODES, null)?.id).toBe(11);
  });

  it("gives the following episode of the same season", () => {
    expect(episodeAfter(EPISODES, 11)?.id).toBe(12);
  });

  it("goes on with the first episode of the next season", () => {
    expect(episodeAfter(EPISODES, 13)?.id).toBe(21);
  });

  it("gives nothing after the last episode, for an unknown episode or an empty list", () => {
    expect(episodeAfter(EPISODES, 22)).toBeNull();
    expect(episodeAfter(EPISODES, 99)).toBeNull();
    expect(episodeAfter([], null)).toBeNull();
  });
});

describe("latest viewing", () => {
  it("is the one of the latest log day, whatever the order of entry", () => {
    const viewings = [viewing(2, 13, 12), viewing(1, 12, 13)];
    expect(latestViewing(viewings)?.id).toBe(1);
  });

  it("is the last entered among the viewings of the same day", () => {
    const viewings = [viewing(3, 12, 13), viewing(4, 13, 13)];
    expect(latestViewing(viewings)?.id).toBe(4);
    expect(newestFirst(viewings).map((each) => each.id)).toEqual([4, 3]);
  });

  it("does not exist without a viewing", () => {
    expect(latestViewing([])).toBeNull();
  });
});

describe("languages of the next viewing", () => {
  it("are English audio with English subtitles for a first viewing", () => {
    expect(languagesOfNextViewing([])).toEqual(FIRST_VIEWING_LANGUAGES);
    expect(FIRST_VIEWING_LANGUAGES).toEqual({
      audioLanguage: "english",
      subtitles: "english",
    });
  });

  it("are those of the previous viewing of the series", () => {
    const viewings = [
      viewing(1, 11, 10),
      viewing(2, 12, 12, { audioLanguage: "french", subtitles: "none" }),
    ];
    expect(languagesOfNextViewing(viewings)).toEqual({
      audioLanguage: "french",
      subtitles: "none",
    });
  });
});

describe("next episode", () => {
  it("is the first episode of a series never watched", () => {
    expect(nextEpisode(EPISODES, [])?.id).toBe(11);
  });

  it("follows the latest viewing, not the furthest episode ever watched", () => {
    const rewatching = [
      viewing(1, 22, 1),
      viewing(2, 11, 12),
      viewing(3, 12, 13),
    ];
    expect(nextEpisode(EPISODES, rewatching)?.id).toBe(13);
  });

  it("does not exist once the last episode is the latest viewing", () => {
    expect(nextEpisode(EPISODES, [viewing(1, 22, 13)])).toBeNull();
  });
});

describe("series progress", () => {
  it("counts every viewing and each watched episode once", () => {
    const viewings = [
      viewing(1, 11, 10),
      viewing(2, 12, 11),
      viewing(3, 11, 12),
      viewing(4, 12, 13),
    ];
    expect(viewingCountByEpisode(viewings).get(11)).toBe(2);
    expect(seriesProgress(EPISODES, viewings)).toEqual({
      episodeCount: 5,
      watchedEpisodes: 2,
      viewingCount: 4,
      latest: { season: 1, number: 2, seasonEpisodeCount: 3 },
      next: EPISODES.find((each) => each.id === 13),
    });
  });

  it("has no position and starts at the first episode before any viewing", () => {
    expect(seriesProgress(EPISODES, [])).toMatchObject({
      watchedEpisodes: 0,
      viewingCount: 0,
      latest: null,
      next: { id: 11 },
    });
  });
});

describe("status once started", () => {
  it("moves a wanted series or book to in progress and leaves the others", () => {
    expect(statusOnceStarted("want")).toBe("in_progress");
    expect(statusOnceStarted("in_progress")).toBe("in_progress");
    expect(statusOnceStarted("finished")).toBe("finished");
    expect(statusOnceStarted("dropped")).toBe("dropped");
  });
});
