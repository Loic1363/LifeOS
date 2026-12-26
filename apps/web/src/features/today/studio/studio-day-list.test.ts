import { describe, expect, it } from "vitest";
import { englishWording } from "../../../style";
import { atlasDayList } from "../atlas/atlas-day-list";
import type { DayList } from "../day-list";
import { GYM_WEEK_KEY } from "../day-list-goals";
import type { DayLine } from "../day-list-model";
import { studioDayList } from "./studio-day-list";

const DAY = "2026-12-26";

function line(key: string, changes: Partial<DayLine> = {}): DayLine {
  return {
    key,
    mark: "planned",
    markLabel: "Planned",
    name: key,
    area: "home",
    areaLabel: "Home",
    value: "Any time",
    ...changes,
  };
}

const logPrompt = (key: "drinks" | "scores") =>
  line(key, {
    action: {
      kind: "log",
      section: key === "drinks" ? "drinks" : "scores",
      label: "Log",
    },
  });

const LIST: DayList = {
  groups: [
    {
      key: "todo",
      title: "To do today",
      count: 3,
      lines: [line("Laundry"), logPrompt("drinks"), logPrompt("scores")],
    },
    {
      key: "watch",
      title: "To watch",
      count: 1,
      lines: [line(GYM_WEEK_KEY)],
    },
    {
      key: "done",
      title: "Done",
      count: 2,
      lines: [
        line("drinks", {
          mark: "done",
          action: { kind: "edit", section: "drinks", label: "Edit" },
        }),
        line("Push day", { mark: "done" }),
      ],
    },
  ],
  emptyNote: "Nothing planned",
};

describe("studioDayList", () => {
  it("keeps the prompts to log drinks and mood that Atlas leaves to Logged today", () => {
    const studio = studioDayList(LIST, DAY, DAY, englishWording);
    expect(
      studio.groups.map((group) => [group.key, group.lines.map((l) => l.key)]),
    ).toEqual([
      ["todo", ["Laundry", "drinks", "scores"]],
      ["closed", ["Push day"]],
    ]);
  });

  it("leaves Atlas as it was", () => {
    expect(
      atlasDayList(LIST, DAY, englishWording).groups.map((group) =>
        group.lines.map((l) => l.key),
      ),
    ).toEqual([["Laundry"], ["Push day"]]);
  });

  it("is headed Left today on today, and by its weekday on another day", () => {
    expect(studioDayList(LIST, DAY, DAY, englishWording).heading).toBe(
      "Left today",
    );
    expect(studioDayList(LIST, "2026-12-23", DAY, englishWording).heading).toBe(
      "Wednesday",
    );
    expect(studioDayList(LIST, DAY, DAY, englishWording).counts).toBe(
      "3 to do, 1 closed",
    );
  });
});
