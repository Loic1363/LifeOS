import { describe, expect, it } from "vitest";
import {
  INSTANT_COLUMNS,
  inventoryDifference,
  nameOf,
} from "./instant-columns.ts";
import {
  InstantsDoubt,
  PAYLOAD_COLUMNS,
  asReadExpression,
  asReadStatement,
  backupInstantOf,
  countLines,
  lockStatement,
  payloadPlan,
  payloadVerdict,
  sessionZoneKind,
  totalChanged,
  unexplainedReason,
} from "./instant-correction-rules.ts";

const HOUR = 60 * 60 * 1000;

function instant(text: string): Date {
  return new Date(text);
}

function sleepColumn(column: "start_utc" | "end_utc") {
  const found = PAYLOAD_COLUMNS.find(
    (candidate) =>
      candidate.table === "garmin_sleep" && candidate.column === column,
  );
  if (found === undefined) {
    throw new Error(`garmin_sleep.${column} is not a payload column`);
  }
  return found;
}

function activityColumn() {
  const found = PAYLOAD_COLUMNS.find(
    (candidate) => candidate.table === "garmin_activity",
  );
  if (found === undefined) {
    throw new Error("garmin_activity has no payload column");
  }
  return found;
}

describe("the time zone of a session that asks for none", () => {
  it("is UTC under every name PostgreSQL gives it", () => {
    for (const zone of ["UTC", "Etc/UTC", "GMT", "Etc/GMT", "utc", " Zulu "]) {
      expect(sessionZoneKind(zone)).toBe("utc");
    }
  });

  it("is the shifted one for Europe/Brussels only", () => {
    expect(sessionZoneKind("Europe/Brussels")).toBe("shifted");
    expect(sessionZoneKind("europe/brussels")).toBe("shifted");
  });

  it("is unknown otherwise, also for zones with the same clock today", () => {
    for (const zone of ["Europe/Paris", "Europe/London", "CET", "", "+01"]) {
      expect(sessionZoneKind(zone)).toBe("unknown");
    }
  });
});

describe("the correction of a value as it was read", () => {
  it("takes the Brussels wall clock of the stored value and reads it as UTC", () => {
    expect(asReadExpression("drunk_at")).toBe(
      `("drunk_at" AT TIME ZONE 'Europe/Brussels') AT TIME ZONE 'UTC'`,
    );
  });

  it("changes every column of a table in one statement and counts the values of each", () => {
    expect(asReadStatement("day_log", ["created_at", "updated_at"])).toBe(
      [
        `WITH changed AS (UPDATE "day_log" SET "created_at" = ("created_at" AT TIME ZONE 'Europe/Brussels') AT TIME ZONE 'UTC', "updated_at" = ("updated_at" AT TIME ZONE 'Europe/Brussels') AT TIME ZONE 'UTC'`,
        `WHERE "created_at" IS NOT NULL OR "updated_at" IS NOT NULL RETURNING ("created_at" IS NOT NULL) AS "created_at", ("updated_at" IS NOT NULL) AS "updated_at")`,
        `SELECT count(*) FILTER (WHERE "created_at") AS "created_at", count(*) FILTER (WHERE "updated_at") AS "updated_at" FROM changed`,
      ].join(" "),
    );
  });

  it("holds writers off every corrected table, in one order", () => {
    expect(lockStatement(["goals", "day_log"])).toBe(
      `LOCK TABLE "day_log", "goals" IN EXCLUSIVE MODE`,
    );
  });
});

describe("a stored instant against its Garmin payload", () => {
  const stored = instant("2026-07-15T19:10:00.000Z");

  it("is exact when both agree", () => {
    expect(payloadVerdict(stored, new Date(stored.getTime()))).toBe("exact");
  });

  it("is shifted when the payload is exactly one or two hours later", () => {
    expect(payloadVerdict(stored, new Date(stored.getTime() + HOUR))).toBe(
      "shifted",
    );
    expect(payloadVerdict(stored, new Date(stored.getTime() + 2 * HOUR))).toBe(
      "shifted",
    );
  });

  it("is unexplained for any other difference, also one hour the other way", () => {
    for (const difference of [3 * HOUR, -HOUR, -2 * HOUR, HOUR + 1, 1000]) {
      expect(
        payloadVerdict(stored, new Date(stored.getTime() + difference)),
      ).toBe("unexplained");
    }
  });
});

describe("the plan of a column rebuilt from the payload", () => {
  const truth = instant("2026-07-15T21:10:00.000Z");

  it("sorts the values into changed, already exact, without payload and unexplained", () => {
    const plan = payloadPlan(sleepColumn("start_utc"), [
      {
        key: "2026-07-15",
        stored: new Date(truth.getTime() - 2 * HOUR),
        payload: { sleepStartTimestampGMT: truth.getTime() },
      },
      {
        key: "2026-07-16",
        stored: truth,
        payload: { sleepStartTimestampGMT: truth.getTime() },
      },
      { key: "2026-07-17", stored: truth, payload: {} },
      { key: "2026-07-18", stored: truth, payload: null },
      {
        key: "2026-07-19",
        stored: truth,
        payload: { sleepStartTimestampGMT: "soon" },
      },
      {
        key: "2026-07-20",
        stored: new Date(truth.getTime() - 3 * HOUR),
        payload: { sleepStartTimestampGMT: truth.getTime() },
      },
    ]);
    expect(plan.changes).toEqual([
      {
        key: "2026-07-15",
        stored: new Date(truth.getTime() - 2 * HOUR),
        rebuilt: truth,
      },
    ]);
    expect(plan.alreadyExact).toBe(1);
    expect(plan.withoutPayload).toEqual([
      "2026-07-17",
      "2026-07-18",
      "2026-07-19",
    ]);
    expect(plan.unexplained.map((value) => value.key)).toEqual(["2026-07-20"]);
    expect(unexplainedReason(plan)).toBe(
      "1 value(s) of garmin_sleep.start_utc differ from their Garmin payload by something else than 0, 1 or 2 hours. For example date 2026-07-20: 2026-07-15T18:10:00.000Z is stored and the payload says 2026-07-15T21:10:00.000Z.",
    );
  });

  it("reads the end of a sleep from its own field", () => {
    const plan = payloadPlan(sleepColumn("end_utc"), [
      {
        key: "2026-07-15",
        stored: new Date(truth.getTime() - HOUR),
        payload: {
          sleepStartTimestampGMT: 0,
          sleepEndTimestampGMT: truth.getTime(),
        },
      },
    ]);
    expect(plan.changes.map((change) => change.rebuilt)).toEqual([truth]);
  });

  it("reads the start of an activity from its GMT text, otherwise from its begin timestamp", () => {
    const plan = payloadPlan(activityColumn(), [
      {
        key: "1",
        stored: new Date(truth.getTime() - 2 * HOUR),
        payload: { startTimeGMT: "2026-07-15 21:10:00" },
      },
      {
        key: "2",
        stored: new Date(truth.getTime() - 2 * HOUR),
        payload: { beginTimestamp: truth.getTime() },
      },
      { key: "3", stored: truth, payload: { startTimeLocal: "x" } },
    ]);
    expect(plan.changes.map((change) => change.rebuilt)).toEqual([
      truth,
      truth,
    ]);
    expect(plan.withoutPayload).toEqual(["3"]);
  });
});

describe("the time written in the name of a backup", () => {
  it("is read as a UTC second", () => {
    expect(
      backupInstantOf("lifeos-2026-11-27T23-04-41Z-pre-reset")?.toISOString(),
    ).toBe("2026-11-27T23:04:41.000Z");
  });

  it("is unknown for another name", () => {
    expect(backupInstantOf("2026-11-27 pre-reset")).toBeNull();
  });
});

describe("the log of a correction", () => {
  const counts = {
    "day_log.created_at": { changed: 266 },
    "person.created_at": { changed: 0 },
    "garmin_sleep.start_utc": { changed: 26, alreadyExact: 178, asRead: 2 },
    "gym_routine.created_at": { changed: 0 },
  };

  it("has one line per column that holds values, then the columns without any", () => {
    expect(countLines(counts)).toEqual([
      "Instants: day_log.created_at: 266 value(s) changed.",
      "Instants: garmin_sleep.start_utc: 26 value(s) changed from the Garmin payload, 178 already exact, 2 without the payload field changed as read.",
      "Instants: no value to change in gym_routine.created_at, person.created_at.",
    ]);
  });

  it("adds up every value changed, by either rule", () => {
    expect(totalChanged(counts)).toBe(266 + 26 + 2);
  });
});

describe("a doubt", () => {
  it("says that nothing was changed, then why", () => {
    expect(new InstantsDoubt("the reason.").message).toBe(
      "The instants of this database were not corrected, and nothing was changed: the reason.",
    );
  });
});

describe("the inventory of instants", () => {
  it("gives a rule to 73 columns: 66 as read, 3 rebuilt, 4 untouched", () => {
    const rules = INSTANT_COLUMNS.map((column) => column.rule);
    expect(rules).toHaveLength(73);
    expect(rules.filter((rule) => rule === "as-read")).toHaveLength(66);
    expect(
      rules.filter((rule) => rule === "rebuilt-from-payload"),
    ).toHaveLength(3);
    expect(rules.filter((rule) => rule === "untouched")).toHaveLength(4);
    expect(new Set(INSTANT_COLUMNS.map(nameOf)).size).toBe(73);
  });

  it("names the columns a database holds beyond it and those it lacks", () => {
    const found = [
      ...INSTANT_COLUMNS.filter(
        (column) => nameOf(column) !== "drink_time.drunk_at",
      ),
      { table: "plan", column: "starts_at" },
    ];
    expect(inventoryDifference(found)).toEqual({
      unclassified: ["plan.starts_at"],
      missing: ["drink_time.drunk_at"],
    });
    expect(inventoryDifference(INSTANT_COLUMNS)).toEqual({
      unclassified: [],
      missing: [],
    });
  });
});
