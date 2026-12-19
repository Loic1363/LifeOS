import type { WeeklyTargetsResponse } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { sizesPx } from "../../../style/tokens/scale";
import {
  drinksText,
  leftText,
  percentOf,
  shareOf,
  targetColumns,
  weekEndText,
  weeklyTargetsView,
} from "./atlas-targets";
import { englishWording } from "../../../style";

const ANSWER: WeeklyTargetsResponse = {
  isoWeek: "2026-W51",
  from: "2026-12-14",
  to: "2026-12-20",
  through: "2026-12-17",
  targets: [
    { key: "gym", amount: 1, target: 3 },
    { key: "englishEpisodes", amount: 2, target: 3 },
    { key: "reading", amount: 41, target: 70 },
    { key: "alcoholFreeDays", amount: 4, target: 5 },
    { key: "running", amount: 12.4, target: 20 },
  ],
  drinks: { count: 0, limit: 7 },
};

describe("the weekly targets view", () => {
  it("names each target in the order of the answer, in the colour of its area", () => {
    const view = weeklyTargetsView(ANSWER, "2026-12-17", englishWording);

    expect(view.targets.map((target) => [target.name, target.area])).toEqual([
      ["Gym", "gym"],
      ["English episodes", "learning"],
      ["Reading", "learning"],
      ["Alcohol-free days", "drinks"],
      ["Running", "activity"],
    ]);
    expect(view.end).toBe("ends Sun 20 Dec");
  });

  it("gives the share inside the ring, the value against the target and what is left", () => {
    const view = weeklyTargetsView(ANSWER, "2026-12-17", englishWording);

    expect(
      view.targets.map((target) => [
        target.percent,
        target.value,
        target.valueRest,
        target.detail,
      ]),
    ).toEqual([
      ["33%", "1", "/ 3 sessions", "2 sessions to go"],
      ["67%", "2", "/ 3 episodes", "1 episode to go"],
      ["59%", "41", "/ 70 pages", "29 pages to go"],
      ["80%", "4", "/ 5 days", "0 of 7 drinks max"],
      ["62%", "12.4", "/ 20 km", "7.6 km to go"],
    ]);
  });

  it("shows the week's drinks against their maximum, in the negative colour above it", () => {
    const view = weeklyTargetsView(
      { ...ANSWER, drinks: { count: 9, limit: 7 } },
      "2026-12-17",
      englishWording,
    );
    const alcohol = view.targets.find(
      (target) => target.key === "alcoholFreeDays",
    );

    expect(alcohol?.detail).toBe("9 of 7 drinks max");
    expect(alcohol?.detailTone).toBe("negative");
    expect(view.targets[0]?.detailTone).toBe("default");
  });

  it("says Reached from the target on, and keeps the ring full past it", () => {
    const view = weeklyTargetsView(
      {
        ...ANSWER,
        targets: [
          { key: "gym", amount: 3, target: 3 },
          { key: "reading", amount: 140, target: 100 },
        ],
      },
      "2026-12-17",
      englishWording,
    );

    expect(
      view.targets.map((target) => [
        target.percent,
        target.fraction,
        target.value,
        target.detail,
      ]),
    ).toEqual([
      ["100%", 1, "3", "Reached"],
      ["100%", 1, "140", "Reached"],
    ]);
  });

  it("says the week ended when the shown week is over", () => {
    expect(weekEndText("2026-12-06", "2026-12-13", englishWording)).toBe(
      "ended Sun 6 Dec",
    );
    expect(weekEndText("2026-12-13", "2026-12-13", englishWording)).toBe(
      "ends Sun 13 Dec",
    );
    expect(weekEndText("2026-12-13", undefined, englishWording)).toBe(
      "ends Sun 13 Dec",
    );
  });

  it("shows the four usual targets with dashes while loading", () => {
    const view = weeklyTargetsView(undefined, "2026-12-17", englishWording);

    expect(view.end).toBeNull();
    expect(
      view.targets.map((target) => [
        target.name,
        target.percent,
        target.value,
        target.detail,
        target.fraction,
      ]),
    ).toEqual([
      ["Gym", "–", "–", "–", null],
      ["English episodes", "–", "–", "–", null],
      ["Reading", "–", "–", "–", null],
      ["Alcohol-free days", "–", "–", "–", null],
    ]);
  });
});

describe("the words of a target", () => {
  it("uses the singular for one", () => {
    expect(leftText("gym", 2, 3, englishWording)).toBe("1 session to go");
    expect(leftText("reading", 99, 100, englishWording)).toBe("1 page to go");
    expect(leftText("running", 19, 20, englishWording)).toBe("1 km to go");
    expect(drinksText(1, 1, englishWording)).toBe("1 of 1 drink max");
  });

  it("treats a target of 0 as reached and full", () => {
    expect(shareOf(0, 0)).toBe(1);
    expect(percentOf(0, 0, englishWording)).toBe("100%");
    expect(leftText("alcoholFreeDays", 0, 0, englishWording)).toBe("Reached");
  });
});

describe("the columns of the weekly targets", () => {
  it("puts every target in one row from 1000 px when each keeps its share", () => {
    expect(targetColumns(1167, 5, sizesPx)).toBe(5);
    expect(targetColumns(1000, 4, sizesPx)).toBe(4);
  });

  it("keeps five targets to three columns when one row would leave each under its share", () => {
    expect(sizesPx.atlasTargetShare).toBe(216);
    expect(targetColumns(1000, 5, sizesPx)).toBe(3);
    expect(targetColumns(1080, 5, sizesPx)).toBe(5);
  });

  it("folds into three then two at 703 px, or two by two for four targets", () => {
    expect(targetColumns(703, 5, sizesPx)).toBe(3);
    expect(targetColumns(703, 4, sizesPx)).toBe(2);
  });

  it("uses one column on a phone, where two would leave each under its share", () => {
    expect(targetColumns(358, 5, sizesPx)).toBe(1);
    expect(targetColumns(358, 4, sizesPx)).toBe(1);
  });

  it("uses two columns when three would leave each under its share", () => {
    expect(targetColumns(640, 5, sizesPx)).toBe(2);
    expect(targetColumns(600, 5, sizesPx)).toBe(2);
  });
});
