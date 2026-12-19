import type { RecordsResponse } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { sizesPx } from "../../../style/tokens/scale";
import {
  KEY_FIGURE_COLUMNS,
  atlasFrameSpanAt,
  atlasHeroSpanAt,
} from "./atlas-frame";
import { MOST_RECORDS_SHOWN, atlasRecords } from "./atlas-rail";
import { englishWording } from "../../../style";

const SIDEBAR = sizesPx.sidebar;
const RAIL_COLUMN = sizesPx.atlasRail + 40 + 1;
const COLUMN_GAP = 40;

function contentWidth(
  viewport: number,
  gutter: number,
  sidebar: number = SIDEBAR,
): number {
  return viewport - sidebar - 2 * gutter;
}

function mainColumn(frame: number): number {
  return frame - RAIL_COLUMN - COLUMN_GAP;
}

describe("the frame of Today in Atlas", () => {
  it("keeps the rail beside the main column from a frame of 1120 px", () => {
    expect(atlasFrameSpanAt(contentWidth(1920, 32), sizesPx)).toBe("split");
    expect(atlasFrameSpanAt(contentWidth(1440, 24), sizesPx)).toBe("split");
    expect(atlasFrameSpanAt(1120, sizesPx)).toBe("split");
    expect(atlasFrameSpanAt(1119, sizesPx)).toBe("stacked");
    expect(atlasFrameSpanAt(contentWidth(1280, 24), sizesPx)).toBe("stacked");
    expect(atlasFrameSpanAt(contentWidth(390, 16, 0), sizesPx)).toBe("stacked");
  });

  it("gives the rail its final width of 376 px", () => {
    expect(sizesPx.atlasRail).toBe(376);
  });

  it("lays the hero out from the width of the main column", () => {
    expect(atlasHeroSpanAt(mainColumn(contentWidth(1920, 32)), sizesPx)).toBe(
      "wide",
    );
    expect(atlasHeroSpanAt(mainColumn(contentWidth(1440, 24)), sizesPx)).toBe(
      "regular",
    );
    expect(atlasHeroSpanAt(contentWidth(1280, 24), sizesPx)).toBe("wide");
    expect(atlasHeroSpanAt(contentWidth(390, 16, 0), sizesPx)).toBe("narrow");
    expect(atlasHeroSpanAt(1000, sizesPx)).toBe("wide");
    expect(atlasHeroSpanAt(999, sizesPx)).toBe("regular");
    expect(atlasHeroSpanAt(640, sizesPx)).toBe("regular");
    expect(atlasHeroSpanAt(639, sizesPx)).toBe("narrow");
  });

  it("puts the five key figures in one row from a main column of 1000 px, in three then two below, and two columns on a phone", () => {
    const columnsAt = (width: number): number =>
      KEY_FIGURE_COLUMNS[atlasHeroSpanAt(width, sizesPx)];

    expect(columnsAt(mainColumn(contentWidth(1920, 32)))).toBe(5);
    expect(columnsAt(contentWidth(1280, 24))).toBe(5);
    expect(columnsAt(999)).toBe(3);
    expect(columnsAt(mainColumn(contentWidth(1440, 24)))).toBe(3);
    expect(columnsAt(contentWidth(390, 16, 0))).toBe(2);
  });
});

const RECORDS: RecordsResponse = {
  longestRun: { activityId: 7, date: "2026-11-29", distanceM: 10000 },
  bestSleep: { date: "2026-11-23", score: 88 },
  longestStreak: { days: 55 },
  lowestWeight: { date: "2026-11-30", weightKg: 101 },
  mostSteps: { date: "2026-11-15", steps: 23180 },
  bestRunningWeek: { date: "2026-11-29", distanceM: 26100 },
  mostGymSessions: { date: "2026-11-22", sessions: 4 },
};

const NONE: RecordsResponse = {
  longestRun: null,
  bestSleep: null,
  longestStreak: null,
  lowestWeight: null,
  mostSteps: null,
  bestRunningWeek: null,
  mostGymSessions: null,
};

describe("the records of the Atlas rail", () => {
  it("lists every qualifying record in the rail, at most six, the most recent first", () => {
    const shown = atlasRecords(RECORDS, "2026-12-01", "split", englishWording);

    expect(
      shown.state === "listed" && shown.items.map((item) => item.key),
    ).toEqual([
      "lowest-weight",
      "longest-run",
      "best-running-week",
      "best-sleep",
      "most-gym-sessions",
      "most-steps",
    ]);
    expect(MOST_RECORDS_SHOWN).toBe(6);
  });

  it("keeps the two most recent when the rail is stacked", () => {
    const shown = atlasRecords(
      RECORDS,
      "2026-12-01",
      "stacked",
      englishWording,
    );

    expect(
      shown.state === "listed" && shown.items.map((item) => item.key),
    ).toEqual(["lowest-weight", "longest-run"]);
  });

  it("follows the Source rules: no streak, no alcohol-free stretch, no weak week", () => {
    const shown = atlasRecords(
      {
        ...RECORDS,
        mostGymSessions: { date: "2026-11-22", sessions: 2 },
        bestRunningWeek: { date: "2026-11-29", distanceM: 4000 },
      },
      "2026-12-01",
      "split",
      englishWording,
    );

    expect(
      shown.state === "listed" && shown.items.map((item) => item.key),
    ).toEqual(["lowest-weight", "longest-run", "best-sleep", "most-steps"]);
  });

  it("says when there is no record yet, and waits for the records", () => {
    expect(atlasRecords(NONE, "2026-12-01", "split", englishWording)).toEqual({
      state: "empty",
      message: "No record yet",
    });
    expect(
      atlasRecords(undefined, "2026-12-01", "split", englishWording),
    ).toEqual({
      state: "empty",
      message: "–",
    });
  });
});
