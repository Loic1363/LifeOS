import { describe, expect, it } from "vitest";
import {
  missionCatalogueFaultMessage,
  parseMissionCatalogue,
} from "./mission-catalogue.js";

const PUSH_UPS = {
  id: "push-ups-30",
  period: "day",
  category: "gym",
  name: "{n} push-ups",
  family: "repetitions",
  parameters: { exercises: ["pushUp", "elevatedPushUp"] },
  amount: 30,
  coins: 10,
};

const GYM_WEEK = {
  id: "gym-sessions-at-target",
  period: "week",
  category: "gym",
  name: "{n} gym session{s}",
  family: "gym-sessions",
  amount: { goal: "weeklyGymSessions" },
  coins: 40,
};

const BONUS = { day: 25, week: 100 };

function faultsOf(content: unknown): readonly string[] {
  const parsed = parseMissionCatalogue(content);
  return parsed.ok ? [] : parsed.issues.map(missionCatalogueFaultMessage);
}

function faultsOfEntry(changes: Record<string, unknown>): readonly string[] {
  return faultsOf({ bonus: BONUS, missions: [{ ...PUSH_UPS, ...changes }] });
}

describe("parseMissionCatalogue", () => {
  it("reads the bonuses and the missions, fixed and from a goal", () => {
    const parsed = parseMissionCatalogue({
      bonus: BONUS,
      missions: [PUSH_UPS, GYM_WEEK],
    });

    expect(parsed).toEqual({
      ok: true,
      value: {
        bonus: BONUS,
        missions: [
          {
            id: "push-ups-30",
            period: "day",
            category: "gym",
            name: "{n} push-ups",
            family: "repetitions",
            parameters: { exercises: ["pushUp", "elevatedPushUp"] },
            amount: { kind: "fixed", value: 30 },
            coins: 10,
          },
          {
            id: "gym-sessions-at-target",
            period: "week",
            category: "gym",
            name: "{n} gym session{s}",
            family: "gym-sessions",
            parameters: {},
            amount: { kind: "goal", goal: "weeklyGymSessions" },
            coins: 40,
          },
        ],
      },
    });
  });

  it("accepts a catalogue without missions", () => {
    expect(faultsOf({ bonus: { day: 0, week: 0 }, missions: [] })).toEqual([]);
  });

  it("refuses anything but an object with bonus and missions", () => {
    expect(faultsOf([PUSH_UPS])).toEqual([
      "missions catalogue: must be an object with bonus and missions",
    ]);
    expect(faultsOf({ bonus: BONUS, missions: {} })).toEqual([
      "missions catalogue, missions: must be a list",
    ]);
    expect(faultsOf({ bonus: BONUS, missions: [], extra: 1 })).toEqual([
      'missions catalogue: unknown field "extra"',
    ]);
  });

  it("names what is wrong with the bonuses", () => {
    expect(faultsOf({ missions: [] })).toEqual([
      "missions catalogue, bonus: must be an object with day and week",
    ]);
    expect(
      faultsOf({ bonus: { day: -1, week: 2.5, month: 3 }, missions: [] }),
    ).toEqual([
      'missions catalogue, bonus: unknown field "month"',
      "missions catalogue, bonus: day must be a whole number of 0 or more",
      "missions catalogue, bonus: week must be a whole number of 0 or more",
    ]);
  });

  it("names the entry by its position and its id", () => {
    expect(
      faultsOf({
        bonus: BONUS,
        missions: [PUSH_UPS, { ...GYM_WEEK, coins: 0 }, 7],
      }),
    ).toEqual([
      'missions catalogue, entry 2 "gym-sessions-at-target": coins must be a whole number above 0',
      "missions catalogue, entry 3: must be an object",
    ]);
  });

  it("refuses an id twice", () => {
    expect(faultsOf({ bonus: BONUS, missions: [PUSH_UPS, PUSH_UPS] })).toEqual([
      'missions catalogue, entry 2 "push-ups-30": id is already used by an earlier entry',
    ]);
  });

  it("refuses a malformed id, period, category, name and family", () => {
    expect(
      faultsOfEntry({
        id: "Push ups",
        period: "month",
        category: "body",
        name: " ",
        family: "jumps",
        parameters: undefined,
      }),
    ).toEqual([
      'missions catalogue, entry 1 "Push ups": id must be lower-case words joined by hyphens, at most 80 characters',
      'missions catalogue, entry 1 "Push ups": period must be one of day, week',
      'missions catalogue, entry 1 "Push ups": category must be one of running, sleep, weight, gym, learning, social, drinks, logging',
      'missions catalogue, entry 1 "Push ups": name must be a text of at most 80 characters',
      'missions catalogue, entry 1 "Push ups": family must be one of repetitions, hold-seconds, gym-sessions, steps, runs, running-distance, episodes, pages-read, new-words, outings, alcohol-free-days, water-litres, water-days, days-logged, nights',
    ]);
  });

  it("refuses an amount that is not above zero or not a known goal", () => {
    const fault =
      'missions catalogue, entry 1 "push-ups-30": amount must be a number above 0, or { "goal": one of weeklyGymSessions, weeklyRunningKm, weeklyAlcoholFreeDays, weeklyEnglishEpisodes, weeklyPagesRead, weeklyOutings }';

    expect(faultsOfEntry({ amount: 0 })).toEqual([fault]);
    expect(faultsOfEntry({ amount: "30" })).toEqual([fault]);
    expect(faultsOfEntry({ amount: { goal: "weeklySteps" } })).toEqual([fault]);
    expect(
      faultsOfEntry({ amount: { goal: "weeklyOutings", share: 0.5 } }),
    ).toEqual([fault]);
  });

  it("refuses an amount from a weekly goal on a daily mission", () => {
    expect(faultsOfEntry({ amount: { goal: "weeklyGymSessions" } })).toEqual([
      'missions catalogue, entry 1 "push-ups-30": an amount from a weekly goal is only for a weekly mission',
    ]);
  });

  it("refuses coins that are not a whole number above zero", () => {
    expect(faultsOfEntry({ coins: 2.5 })).toEqual([
      'missions catalogue, entry 1 "push-ups-30": coins must be a whole number above 0',
    ]);
  });

  it("checks the parameters against the family", () => {
    expect(
      faultsOfEntry({ parameters: { exercises: ["pushUp", "jump"] } }),
    ).toEqual([
      'missions catalogue, entry 1 "push-ups-30": parameter "exercises" must be a list of one or more of pushUp, elevatedPushUp, bodyweightSquat, dumbbellBicepsCurl, plank, crunch, each once',
    ]);
    expect(faultsOfEntry({ parameters: { minKm: 5 } })).toEqual([
      'missions catalogue, entry 1 "push-ups-30": parameter "minKm" is not known to the family "repetitions"',
    ]);
    expect(faultsOfEntry({ parameters: [] })).toEqual([
      'missions catalogue, entry 1 "push-ups-30": parameters must be an object',
    ]);
  });

  it("refuses an unknown field", () => {
    expect(faultsOfEntry({ xp: 5 })).toEqual([
      'missions catalogue, entry 1 "push-ups-30": unknown field "xp"',
    ]);
  });
});
