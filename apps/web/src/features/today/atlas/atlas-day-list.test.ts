import { describe, expect, it } from "vitest";
import { sizesPx } from "../../../style/tokens/scale";
import type { DayList } from "../day-list";
import { GYM_WEEK_KEY, RUNNING_WEEK_KEY } from "../day-list-goals";
import type { DayLine } from "../day-list-model";
import {
  atlasDayList,
  atlasLineLayoutAt,
  countsText,
  detailOf,
  weekdayName,
} from "./atlas-day-list";
import { englishWording } from "../../../style";

function line(key: string, overrides: Partial<DayLine> = {}): DayLine {
  return {
    key,
    mark: "planned",
    markLabel: "Planned",
    name: key,
    area: "home",
    areaLabel: "Home",
    value: "Any time",
    ...overrides,
  };
}

const LIST: DayList = {
  groups: [
    {
      key: "todo",
      title: "To do today",
      count: 6,
      lines: [
        line("1@2026-12-03", { name: "Change the sheets", flagged: true }),
        line("2@2026-12-03", { name: "Evening run" }),
        line("body", { name: "Weight" }),
        line("drinks", { name: "Drinks" }),
        line("scores", { name: "Mood and energy" }),
        line("next-plan", { name: "Next: Yoga", uncounted: true }),
      ],
    },
    {
      key: "watch",
      title: "To watch",
      count: 3,
      lines: [
        line(GYM_WEEK_KEY, { mark: "watch" }),
        line(RUNNING_WEEK_KEY, { mark: "watch" }),
        line("period-4@2026-12-06", { mark: "watch", name: "Stretching" }),
      ],
    },
    {
      key: "done",
      title: "Done",
      count: 7,
      lines: [
        line("3@2026-12-03", { mark: "done", name: "Tidy the desk" }),
        line("5@2026-12-03", { mark: "declined", name: "Vacuum the flat" }),
        line("outings", { mark: "done", name: "Outing" }),
        line("run", { mark: "done", name: "Run" }),
        line("gym", { mark: "done", name: "Workout" }),
        line("learning", { mark: "done", name: "Learning" }),
        line("drinks", { mark: "done", name: "Drinks" }),
      ],
    },
  ],
  emptyNote: "Nothing to do, to watch or done today",
};

function namesOf(view: ReturnType<typeof atlasDayList>) {
  return view.groups.map((group) => [
    group.title,
    group.lines.map((dayLine) => dayLine.name),
  ]);
}

describe("the Atlas day list", () => {
  it("regroups the day list into To do, To watch and Closed, done and declined together", () => {
    expect(namesOf(atlasDayList(LIST, "2026-12-03", englishWording))).toEqual([
      ["To do", ["Change the sheets", "Evening run", "Weight", "Next: Yoga"]],
      ["To watch", ["Stretching"]],
      ["Closed", ["Tidy the desk", "Vacuum the flat", "Outing", "Run"]],
    ]);
  });

  it("leaves out what Logged today and the weekly targets show", () => {
    const keys = atlasDayList(
      LIST,
      "2026-12-03",
      englishWording,
    ).groups.flatMap((group) => group.lines.map((dayLine) => dayLine.key));

    for (const key of [
      "drinks",
      "scores",
      "gym",
      "learning",
      GYM_WEEK_KEY,
      RUNNING_WEEK_KEY,
    ]) {
      expect(keys).not.toContain(key);
    }
    expect(keys).toContain("body");
    expect(keys).toContain("outings");
    expect(keys).toContain("run");
  });

  it("names the weekday and counts the lines of each group, the next routine uncounted", () => {
    const view = atlasDayList(LIST, "2026-12-03", englishWording);

    expect(view.heading).toBe("Thursday");
    expect(view.counts).toBe("3 to do, 1 to watch, 4 closed");
    expect(view.emptyNote).toBeNull();
  });

  it("drops a group left empty, and keeps the note when nothing is left", () => {
    const onlyLogged: DayList = {
      groups: [
        {
          key: "done",
          title: "Done",
          count: 1,
          lines: [line("drinks", { mark: "done" })],
        },
      ],
      emptyNote: "Nothing was planned or logged that day",
    };
    const view = atlasDayList(onlyLogged, "2026-12-02", englishWording);

    expect(view.groups).toEqual([]);
    expect(view.emptyNote).toBe("Nothing was planned or logged that day");
    expect(view.heading).toBe("Wednesday");
    expect(view.counts).toBe("nothing to do");
  });
});

describe("the words of the Atlas day list", () => {
  it("says nothing to do, and leaves out the groups without a line", () => {
    expect(countsText([], englishWording)).toBe("nothing to do");
    expect(
      countsText(
        [{ key: "closed", title: "Closed", lines: [line("a"), line("b")] }],
        englishWording,
      ),
    ).toBe("nothing to do, 2 closed");
  });

  it("names every weekday", () => {
    expect(
      [
        "2026-11-30",
        "2026-12-01",
        "2026-12-02",
        "2026-12-03",
        "2026-12-04",
        "2026-12-05",
        "2026-12-06",
      ].map((day) => weekdayName(day, englishWording)),
    ).toEqual([
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ]);
  });

  it("writes the value then the context as one detail", () => {
    expect(
      detailOf(
        line("a", { context: "postponed from Wed 2 Dec" }),
        englishWording,
      ),
    ).toBe("Any time, postponed from Wed 2 Dec");
    expect(detailOf(line("a"), englishWording)).toBe("Any time");
  });
});

describe("the layout of an Atlas line", () => {
  it("keeps one row per line from 960 px", () => {
    expect(atlasLineLayoutAt(1167, sizesPx)).toBe("aligned");
    expect(atlasLineLayoutAt(1000, sizesPx)).toBe("aligned");
    expect(atlasLineLayoutAt(960, sizesPx)).toBe("aligned");
    expect(atlasLineLayoutAt(0, sizesPx)).toBe("aligned");
  });

  it("puts the detail under the name at 703 px", () => {
    expect(atlasLineLayoutAt(959, sizesPx)).toBe("stacked");
    expect(atlasLineLayoutAt(703, sizesPx)).toBe("stacked");
    expect(atlasLineLayoutAt(560, sizesPx)).toBe("stacked");
  });

  it("folds each line into two rows on a phone", () => {
    expect(atlasLineLayoutAt(559, sizesPx)).toBe("folded");
    expect(atlasLineLayoutAt(358, sizesPx)).toBe("folded");
  });
});
