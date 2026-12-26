import { describe, expect, it } from "vitest";
import {
  BAD_PORT_ADDRESS,
  NAMELESS_ADDRESS,
  addressFreeFailureOf,
} from "../test/database-address-leaks.ts";
import { unsafeCalendarDate } from "../src/domain/calendar/calendar-date.ts";
import { summarizeDemoData } from "../src/application/demo/demo-data-summary.ts";
import { generateDemoData } from "../src/application/demo/generate-demo-data.ts";
import {
  formatDemoSummary,
  planDemoSeed,
  replacementQuestion,
  seedCommandFor,
} from "./demo-seed.ts";

const DEVELOPMENT_URL = "postgresql://lifeos:secret@127.0.0.1:5432/lifeos";
const TEST_URL = "postgresql://lifeos:secret@127.0.0.1:5432/lifeos_test";

describe("planDemoSeed", () => {
  it("seeds the test database named on the command line, with the credentials of .env", () => {
    expect(
      planDemoSeed({ DATABASE_URL: DEVELOPMENT_URL }, "lifeos_test"),
    ).toEqual({ databaseName: "lifeos_test", databaseUrl: TEST_URL });
    expect(
      planDemoSeed({ DATABASE_URL: DEVELOPMENT_URL }, " lifeos_demo_test ")
        .databaseUrl,
    ).toBe("postgresql://lifeos:secret@127.0.0.1:5432/lifeos_demo_test");
  });

  it("accepts a DATABASE_URL that already names a test database", () => {
    expect(planDemoSeed({ DATABASE_URL: TEST_URL })).toEqual({
      databaseName: "lifeos_test",
      databaseUrl: TEST_URL,
    });
  });

  it("refuses the development database and says which command seeds the test one", () => {
    const refusal =
      'db:seed refuses to write demo data into lifeos: it only seeds a database whose name ends with _test. Run "npm run db:seed -- lifeos_test".';

    expect(() => planDemoSeed({ DATABASE_URL: DEVELOPMENT_URL })).toThrow(
      refusal,
    );
    expect(() => planDemoSeed({ DATABASE_URL: DEVELOPMENT_URL }, "")).toThrow(
      refusal,
    );
    expect(() =>
      planDemoSeed({ DATABASE_URL: DEVELOPMENT_URL }, "lifeos"),
    ).toThrow(refusal);
    expect(seedCommandFor("lifeos_test")).toBe(
      "npm run db:seed -- lifeos_test",
    );
  });

  it("refuses any other database whose name does not end with _test", () => {
    for (const name of ["postgres", "lifeos_test_copy", "production", "test"]) {
      expect(() =>
        planDemoSeed({ DATABASE_URL: DEVELOPMENT_URL }, name),
      ).toThrow(`db:seed refuses to write demo data into ${name}`);
    }
    expect(() =>
      planDemoSeed({ DATABASE_URL: DEVELOPMENT_URL }, "lifeos"),
    ).toThrow(/refuses/);
    expect(() =>
      planDemoSeed({
        DATABASE_URL: "postgresql://lifeos:secret@127.0.0.1:5432/staging",
      }),
    ).toThrow('Run "npm run db:seed -- staging_test"');
  });

  it("refuses a name that is not a plain database name", () => {
    for (const name of [
      'x"; DROP DATABASE lifeos; --_test',
      "a b_test",
      "../x_test",
    ]) {
      expect(() =>
        planDemoSeed({ DATABASE_URL: DEVELOPMENT_URL }, name),
      ).toThrow("letters, digits and underscores");
    }
  });

  it("refuses to run in production", () => {
    expect(() =>
      planDemoSeed(
        { DATABASE_URL: DEVELOPMENT_URL, NODE_ENV: "production" },
        "lifeos_test",
      ),
    ).toThrow("db:seed refuses to run when NODE_ENV is production");
  });

  it("refuses to run without a database URL", () => {
    expect(() => planDemoSeed({}, "lifeos_test")).toThrow(
      "DATABASE_URL must be set in the root .env file",
    );
    expect(() => planDemoSeed({ DATABASE_URL: " " }, "lifeos_test")).toThrow(
      "DATABASE_URL must be set",
    );
  });
});

describe("replacementQuestion", () => {
  it("names the database whose data will be replaced", () => {
    const question = replacementQuestion("lifeos_test");
    expect(question).toContain('"lifeos_test"');
    expect(question).toContain("vocabulary");
    expect(question).toContain("plans");
    expect(question).toContain("replaces all of them");
    expect(question).toContain("Type the database name to confirm");
  });
});

describe("formatDemoSummary", () => {
  it("prints the days, the range, the outer weights and the goals", () => {
    const today = unsafeCalendarDate(2026, 11, 13);
    const summary = summarizeDemoData(generateDemoData(today));
    const lines = formatDemoSummary("lifeos_test", summary).split("\n");
    expect(lines).toEqual([
      "Demo data written to lifeos_test:",
      `  Days written: ${String(summary.daysWritten)}, from 2025-10-20 to 2026-11-13`,
      "  First weight: 111.5 kg on 2025-10-20",
      "  Last weight: 101 kg on 2026-11-13",
      "  Goals: alcohol 7 drinks at most and 5 alcohol-free days a week, running 20 km a week, weight change −0.4 kg a week",
      "  Weight plan: 101 kg on 2026-11-13 to 80 kg on 2027-11-13",
      `  Garmin: 390 daily summaries, 390 nights, ${String(summary.garmin.runs)} runs`,
      '  Calendar: "My calendar" alone, with 17 events',
      "  Learning: The Office with 72 episodes and 43 viewings, 4 books, 3 videos",
      `  Vocabulary: ${String(summary.vocabulary.words)} words with ${String(summary.vocabulary.senses)} senses and ${String(summary.vocabulary.sightings)} sightings`,
      `  Gym: 2 routines, ${String(summary.gym.workouts)} workouts with ${String(summary.gym.sets)} sets`,
      `  Routines: 9 routines with ${String(summary.plans.occurrences)} occurrences done, declined, postponed or missed`,
    ]);
  });

  it("prints none for a goal that is not set", () => {
    const today = unsafeCalendarDate(2026, 11, 13);
    const summary = summarizeDemoData(generateDemoData(today));
    const text = formatDemoSummary("lifeos_test", {
      ...summary,
      goals: {
        weeklyDrinkLimit: null,
        weeklyAlcoholFreeDays: null,
        weeklyRunningKm: null,
        weeklyEnglishEpisodes: null,
        weeklyEnglishHours: null,
        weeklyPagesRead: null,
        weeklyNewSenses: null,
        weeklyOutings: null,
        weeklyGymSessions: null,
        nightlySleepMinutes: null,
        bedtime: null,
        planStartDate: null,
        planStartWeightKg: null,
        targetWeightKg: null,
        targetWeightDate: null,
        weeklyWeightChangeKg: null,
      },
    });
    expect(text).toContain(
      "Goals: alcohol none at most and none a week, running none a week, weight change none a week",
    );
    expect(text).toContain("Weight plan: none on none to none on none");
  });
});

describe("planDemoSeed with an address that cannot be used", () => {
  it.each([
    [
      "an address without a database name",
      NAMELESS_ADDRESS,
      "DATABASE_URL does not name a database",
    ],
    [
      "an invalid port",
      BAD_PORT_ADDRESS,
      "DATABASE_URL is not a valid database address",
    ],
  ])("refuses %s without showing the address", (_case, address, message) => {
    const error = addressFreeFailureOf(
      () => planDemoSeed({ DATABASE_URL: address }, "lifeos_test"),
      address,
    );
    expect(error.message).toBe(message);
  });
});
