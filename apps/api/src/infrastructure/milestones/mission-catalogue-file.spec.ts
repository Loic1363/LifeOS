import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { EMPTY_GOALS } from "../../domain/goals/goals.js";
import { ACHIEVEMENT_CATEGORIES } from "../../domain/milestones/achievements/achievement.js";
import { drawMissions } from "../../domain/milestones/missions/mission-draw.js";
import { loadMissionCatalogueFile } from "./mission-catalogue-file.js";

const folder = mkdtempSync(join(tmpdir(), "lifeos-missions-"));
const TODAY = unsafeCalendarDate(2026, 11, 17);

afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

function fileWith(name: string, content: unknown): string {
  const path = join(folder, name);
  writeFileSync(
    path,
    typeof content === "string" ? content : JSON.stringify(content),
  );
  return path;
}

const PUSH_UPS = {
  id: "push-ups-30",
  period: "day",
  category: "gym",
  name: "{n} push-ups",
  family: "repetitions",
  amount: 30,
  coins: 10,
};

const BONUS = { day: 25, week: 100 };

function todaysDraw(path: string) {
  return drawMissions({
    period: "day",
    periodStart: TODAY,
    definitions: loadMissionCatalogueFile(path).missions,
    previous: [],
    eligible: ACHIEVEMENT_CATEGORIES,
    goals: EMPTY_GOALS,
  }).map((mission) => [mission.name, mission.amount, mission.coins]);
}

describe("loadMissionCatalogueFile", () => {
  it("reads the bonuses and the missions of a file", () => {
    const path = fileWith("valid.json", { bonus: BONUS, missions: [PUSH_UPS] });

    expect(loadMissionCatalogueFile(path)).toMatchObject({
      bonus: BONUS,
      missions: [{ id: "push-ups-30", amount: { kind: "fixed", value: 30 } }],
    });
  });

  it("applies an amount and coins edited in the file to the next draw", () => {
    const path = fileWith("edited.json", {
      bonus: BONUS,
      missions: [PUSH_UPS],
    });
    const before = todaysDraw(path);
    writeFileSync(
      path,
      JSON.stringify({
        bonus: BONUS,
        missions: [{ ...PUSH_UPS, amount: 45, coins: 20 }],
      }),
    );

    expect(before).toEqual([["30 push-ups", 30, 10]]);
    expect(todaysDraw(path)).toEqual([["45 push-ups", 45, 20]]);
  });

  it("fails with a message that names the malformed entry", () => {
    const path = fileWith("malformed.json", {
      bonus: BONUS,
      missions: [
        PUSH_UPS,
        { ...PUSH_UPS, id: "squats-40", amount: -40 },
        { ...PUSH_UPS, id: "jumps", family: "jumps" },
      ],
    });

    expect(() => loadMissionCatalogueFile(path)).toThrow(
      'missions catalogue, entry 2 "squats-40": amount must be a number above 0',
    );
    expect(() => loadMissionCatalogueFile(path)).toThrow(
      'missions catalogue, entry 3 "jumps": family must be one of',
    );
  });

  it("fails clearly on a file that is missing or not JSON", () => {
    const missing = join(folder, "missing.json");
    const broken = fileWith("broken.json", "{");

    expect(() => loadMissionCatalogueFile(missing)).toThrow(
      `missions catalogue: the file ${missing} cannot be read`,
    );
    expect(() => loadMissionCatalogueFile(broken)).toThrow(
      `missions catalogue: the file ${broken} is not valid JSON`,
    );
  });
});
