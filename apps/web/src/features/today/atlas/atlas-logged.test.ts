import type {
  GymDayResponse,
  LearningDayResponse,
  Video,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { dayResponse } from "../../../../test/fake-api";
import {
  learningTextsWithVideos,
  loggedTitle,
  loggedView,
  type LoggedView,
} from "./atlas-logged";
import { englishWording } from "../../../style";

const TODAY = "2026-12-03";

function learningDay(
  date: string,
  episodes: number,
  pagesRead: number,
): LearningDayResponse {
  return {
    date,
    viewings: [],
    reading: [],
    totals: {
      episodes,
      episodesByAudio: { english: episodes, french: 0 },
      pagesRead,
    },
    watching: [],
    books: [],
  };
}

function video(day: string): Video {
  return {
    id: 1,
    youtubeId: "fakeVideo01",
    title: "A talk",
    channel: "A channel",
    channelKey: "a-channel",
    durationSeconds: 1200,
    thumbnailUrl: "https://i.ytimg.com/vi/fakeVideo01/mqdefault.jpg",
    day,
    wordCount: 0,
  };
}

const NO_GYM: GymDayResponse = {
  date: TODAY,
  workouts: [],
  summary: { workouts: 0, exercises: 0, sets: 0, session: false },
};

function rowsOf(view: LoggedView) {
  if (view.state !== "listed") {
    throw new Error(`the view is ${view.state}`);
  }
  return view.rows.map((row) => {
    switch (row.state) {
      case "text":
        return [row.name, row.value, row.detail ?? null];
      case "score":
        return [row.name, row.score, row.scoreText];
      case "empty":
        return [row.name, "Not logged", row.logLabel];
    }
  });
}

describe("Logged today", () => {
  it("lists drinks, workout, learning, mood and energy, in that order", () => {
    const view = loggedView(
      {
        day: dayResponse(TODAY, {
          drinks: [
            { type: "water", quantity: 3 },
            { type: "coffee", quantity: 2 },
          ],
          mood: 3,
          energy: 4,
        }),
        today: TODAY,
        learning: learningDay(TODAY, 1, 18),
        gym: NO_GYM,
        videos: [video(TODAY), video("2026-12-02")],
      },
      englishWording,
    );

    expect(view.title).toBe("Logged today");
    expect(rowsOf(view)).toEqual([
      [
        "Drinks",
        "No alcohol",
        expect.stringMatching(/^Water .* · coffee 2 cups$/),
      ],
      ["Workout", "Not logged", "Log a workout"],
      ["Learning", "1 episode in English", "18 pages · 1 video"],
      ["Mood", 3, "3 / 5"],
      ["Energy", 4, "4 / 5"],
    ]);
  });

  it("shows a quiet Not logged with its log action for a row without data", () => {
    const view = loggedView(
      {
        day: dayResponse(TODAY, { mood: 2 }),
        today: TODAY,
        learning: learningDay(TODAY, 0, 0),
        gym: NO_GYM,
        videos: [],
      },
      englishWording,
    );

    expect(rowsOf(view)).toEqual([
      ["Drinks", "Not logged", "Log drinks"],
      ["Workout", "Not logged", "Log a workout"],
      ["Learning", "Not logged", "Log learning"],
      ["Mood", 2, "2 / 5"],
      ["Energy", "Not logged", "Log energy"],
    ]);
  });

  it("stays compact when nothing at all was logged", () => {
    expect(
      loggedView(
        {
          day: dayResponse(TODAY),
          today: TODAY,
          learning: undefined,
          gym: undefined,
          videos: undefined,
        },
        englishWording,
      ),
    ).toEqual({ state: "empty", title: "Logged today", section: "drinks" });
  });

  it("waits for the day", () => {
    expect(
      loggedView(
        {
          day: undefined,
          today: TODAY,
          learning: undefined,
          gym: undefined,
          videos: undefined,
        },
        englishWording,
      ).state,
    ).toBe("loading");
  });

  it("ignores the learning, workouts and videos of another day", () => {
    const view = loggedView(
      {
        day: dayResponse("2026-12-02", { mood: 3 }),
        today: TODAY,
        learning: learningDay(TODAY, 2, 30),
        gym: NO_GYM,
        videos: [video(TODAY)],
      },
      englishWording,
    );

    expect(view.title).toBe("Logged on Wed 2 Dec");
    expect(rowsOf(view)[2]).toEqual(["Learning", "Not logged", "Log learning"]);
  });
});

describe("the words of Logged today", () => {
  it("names the day when it is not today", () => {
    expect(loggedTitle(TODAY, TODAY, englishWording)).toBe("Logged today");
    expect(loggedTitle("2026-11-30", TODAY, englishWording)).toBe(
      "Logged on Mon 30 Nov",
    );
  });

  it("adds the videos to the learning of the day, or shows them alone", () => {
    expect(
      learningTextsWithVideos(learningDay(TODAY, 0, 0), 2, englishWording),
    ).toEqual({
      value: "2 videos",
    });
    expect(
      learningTextsWithVideos(learningDay(TODAY, 0, 12), 1, englishWording),
    ).toEqual({
      value: "12 pages",
      detail: "1 video",
    });
    expect(learningTextsWithVideos(undefined, 0, englishWording)).toBeNull();
  });
});
