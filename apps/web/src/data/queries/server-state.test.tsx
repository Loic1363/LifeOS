import type { DayRangeResponse } from "@lifeos/contracts";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHARACTER } from "../../../test/character-fixtures";
import { FakeApi, dayResponse } from "../../../test/fake-api";
import { SCORE, scoreHistory } from "../../../test/score-fixtures";
import {
  createDataClient,
  DataProvider,
  type DataClient,
} from "../DataProvider";
import {
  useDay,
  useDaySummaries,
  useDefaultDay,
  useGoals,
  usePeople,
  usePeopleSeen,
  useRecords,
  useSaveDay,
  useSaveGoals,
  useScore,
  useScoreHistory,
  useStreak,
  useWeekProgress,
  useWeekRange,
  useWeightPlan,
  useWeights,
} from "./day-queries";
import {
  daysEndingOn,
  weekDaysEndingOn,
  weeksEndingOn,
  wholeWeightHistory,
} from "./history-ranges";
import { useLearningActions } from "./learning-queries";
import {
  artworkFilesOf,
  useArtworkFiles,
  useCharacter,
} from "./milestones-queries";
import { queryKeys } from "./query-keys";
import { toDaySummary } from "./saved-day";
import { useVocabularyActions } from "./vocabulary-queries";
import { lastWeightBefore, weightHistoryRange } from "./weight-history";

const TODAY = "2026-11-11";
const YESTERDAY = "2026-11-10";
const RANGE = { from: "2026-11-09", to: TODAY };

let api: FakeApi;
let client: DataClient;

function wrapper({ children }: { children: ReactNode }): ReactElement {
  return <DataProvider client={client}>{children}</DataProvider>;
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  client = createDataClient({ retries: 0 });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("server state", () => {
  it("reads the default day, a day, summaries, the streak, goals and a week", async () => {
    api.setDay(YESTERDAY, { weightKg: 82.45 });
    api.streak = { current: 1, longest: 4 };
    api.setGoals({ weeklyDrinkLimit: 7, weeklyAlcoholFreeDays: 5 });

    const { result } = renderHook(
      () => ({
        defaultDay: useDefaultDay(),
        day: useDay(YESTERDAY),
        summaries: useDaySummaries(RANGE),
        streak: useStreak(),
        goals: useGoals(),
        week: useWeekProgress("2026-W46"),
      }),
      { wrapper },
    );

    await waitFor(() => {
      expect(
        Object.values(result.current).every((query) => query.isSuccess),
      ).toBe(true);
    });
    expect(result.current.defaultDay.data).toEqual({ date: TODAY });
    expect(result.current.day.data?.weightKg).toBe(82.45);
    expect(result.current.summaries.data?.days.map((day) => day.date)).toEqual([
      "2026-11-09",
      YESTERDAY,
      TODAY,
    ]);
    expect(result.current.streak.data).toEqual({ current: 1, longest: 4 });
    expect(result.current.goals.data?.weeklyDrinkLimit).toBe(7);
    expect(result.current.week.data?.alcohol.limitDrinks).toBe(7);
    expect(result.current.week.data?.alcohol.alcoholFreeDaysTarget).toBe(5);
  });

  it("reads the weights of a range, the weight plan and a range of weeks", async () => {
    api.setDay("2026-11-02", { weightKg: 83 });
    api.setDay(YESTERDAY, {
      weightKg: 82.45,
      drinks: [{ type: "beer", quantity: 2 }],
    });
    api.setGoals({ targetWeightKg: 80, weeklyDrinkLimit: 7 });

    const { result } = renderHook(
      () => ({
        weights: useWeights({ from: "2026-11-01", to: TODAY }),
        plan: useWeightPlan(),
        weeks: useWeekRange({ from: "2026-W45", to: "2026-W46" }),
      }),
      { wrapper },
    );

    await waitFor(() => {
      expect(
        Object.values(result.current).every((query) => query.isSuccess),
      ).toBe(true);
    });
    expect(result.current.weights.data?.weights).toEqual([
      { date: "2026-11-02", weightKg: 83, estimated: false },
      { date: YESTERDAY, weightKg: 82.45, estimated: false },
    ]);
    expect(result.current.plan.data?.journey).toMatchObject({
      startWeightKg: 83,
      latestWeightKg: 82.45,
      targetWeightKg: 80,
    });
    expect(result.current.plan.data?.journey.progress).toBeCloseTo(0.55 / 3);
    expect(
      result.current.weeks.data?.weeks.map((week) => week.isoWeek),
    ).toEqual(["2026-W45", "2026-W46"]);
    expect(result.current.weeks.data?.weeks[1]?.drinksEnergy.kcal).toBeCloseTo(
      430,
    );
    expect(api.requestsTo("GET", "/api/weeks")[0]?.query).toBe(
      "from=2026-W45&to=2026-W46",
    );
  });

  it("asks for a week through a day when it is given one", async () => {
    const { result } = renderHook(
      () => useWeekProgress("2026-W46", YESTERDAY),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(api.requestsTo("GET", "/api/weeks/2026-W46")[0]?.query).toBe(
      `through=${YESTERDAY}`,
    );
    expect(result.current.data?.comparison).toMatchObject({
      from: "2026-11-09",
      to: YESTERDAY,
      days: 2,
      complete: false,
    });
  });

  it("asks nothing while its day, range or week is unknown", async () => {
    const { result } = renderHook(
      () => ({
        day: useDay(undefined),
        summaries: useDaySummaries(undefined),
        week: useWeekProgress(undefined),
        weeks: useWeekRange(undefined),
        weights: useWeights(undefined),
      }),
      { wrapper },
    );

    await Promise.resolve();
    expect(api.requests).toEqual([]);
    expect(result.current.day.fetchStatus).toBe("idle");
  });

  it("surfaces a refused request as an error", async () => {
    const { result } = renderHook(() => useDay("2026-11-12"), { wrapper });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.error).toMatchObject({ code: "validation_failed" });
  });
});

describe("saving a day", () => {
  it("updates the cached day and its summary, and refetches the streak and the week", async () => {
    api.setDay(YESTERDAY, { weightKg: 82.45 });
    const { result } = renderHook(
      () => ({
        day: useDay(TODAY),
        summaries: useDaySummaries(RANGE),
        streak: useStreak(),
        week: useWeekProgress("2026-W46"),
        save: useSaveDay(),
      }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.week.isSuccess).toBe(true);
      expect(result.current.summaries.isSuccess).toBe(true);
      expect(result.current.streak.isSuccess).toBe(true);
    });
    api.streak = { current: 2, longest: 4 };

    const saved = await result.current.save(TODAY, {
      weightKg: 82.1,
      drinks: [{ type: "beer", quantity: 2 }],
    });

    expect(saved.weightKg).toBe(82.1);
    await waitFor(() => {
      expect(result.current.streak.data).toEqual({ current: 2, longest: 4 });
      expect(result.current.week.data?.alcohol.unitsUsed).toBeCloseTo(3.945);
      expect(result.current.week.data?.alcohol.drinks).toBe(2);
    });
    expect(result.current.day.data).toEqual(saved);
    expect(result.current.summaries.data?.days.at(-1)).toEqual(
      toDaySummary(saved),
    );
    expect(api.requestsTo("GET", "/api/days")).toHaveLength(1);
    expect(api.requestsTo("GET", `/api/days/${TODAY}`)).toHaveLength(1);
    expect(api.requestsTo("GET", "/api/streak")).toHaveLength(2);
    expect(api.requestsTo("GET", "/api/weeks/2026-W46")).toHaveLength(2);
  });

  it("reads the records and refetches them once a day is saved", async () => {
    api.records = {
      longestRun: { activityId: 9001, date: "2026-11-08", distanceM: 12_350.4 },
      bestSleep: { date: "2026-11-03", score: 91 },
      longestStreak: { days: 4 },
      lowestWeight: null,
      mostSteps: null,
      bestRunningWeek: null,
      mostGymSessions: null,
    };
    const { result } = renderHook(
      () => ({ records: useRecords(), save: useSaveDay() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.records.data).toEqual(api.records);
    });
    api.records = { ...api.records, longestStreak: { days: 5 } };

    await result.current.save(TODAY, { mood: 4 });

    await waitFor(() => {
      expect(result.current.records.data?.longestStreak).toEqual({ days: 5 });
    });
    expect(api.requestsTo("GET", "/api/records")).toHaveLength(2);
  });

  it("reads the character and refetches it once a day is saved", async () => {
    api.character = CHARACTER;
    const { result } = renderHook(
      () => ({ character: useCharacter(), save: useSaveDay() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.character.data).toEqual(CHARACTER);
    });
    api.character = { ...CHARACTER, totalXp: 19000 };

    await result.current.save(TODAY, { mood: 4 });

    await waitFor(() => {
      expect(result.current.character.data?.totalXp).toBe(19000);
    });
    expect(api.requestsTo("GET", "/api/milestones/character")).toHaveLength(2);
  });

  it("refetches the character once the goals are saved", async () => {
    const { result } = renderHook(
      () => ({ character: useCharacter(), save: useSaveGoals() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.character.data).toBeDefined();
    });

    await result.current.save({ weeklyOutings: 3 });

    await waitFor(() => {
      expect(api.requestsTo("GET", "/api/milestones/character")).toHaveLength(
        2,
      );
    });
  });

  it("turns the artwork manifest into a map from path to address", async () => {
    api.artwork = {
      files: [
        {
          path: "character/stage-4.png",
          url: "/api/artwork/files/character/stage-4.png?v=1",
        },
      ],
    };
    const { result } = renderHook(() => useArtworkFiles(), { wrapper });

    await waitFor(() => {
      expect(result.current.get("character/stage-4.png")).toBe(
        "/api/artwork/files/character/stage-4.png?v=1",
      );
    });
    expect(artworkFilesOf(undefined).size).toBe(0);
  });

  it("reads the score and its history and refetches them once a day is saved", async () => {
    const range = weekDaysEndingOn(TODAY, 26);
    api.scoreHistory = scoreHistory(range.from, range.to, () => 400);
    const { result } = renderHook(
      () => ({
        score: useScore(),
        history: useScoreHistory(range),
        save: useSaveDay(),
      }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.score.data?.total).toBe(0);
      expect(result.current.history.data?.weeks).toHaveLength(26);
    });
    expect(api.requestsTo("GET", "/api/score")[0]?.query).toBe("");
    expect(api.requestsTo("GET", "/api/score/history")[0]?.query).toBe(
      "from=2026-05-20&to=2026-11-11",
    );
    api.score = SCORE;

    await result.current.save(TODAY, { mood: 4 });

    await waitFor(() => {
      expect(result.current.score.data).toEqual(SCORE);
    });
    expect(api.requestsTo("GET", "/api/score")).toHaveLength(2);
    expect(api.requestsTo("GET", "/api/score/history")).toHaveLength(2);
  });

  it("asks for no score history while its range is unknown", async () => {
    const { result } = renderHook(() => useScoreHistory(undefined), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.fetchStatus).toBe("idle");
    });
    expect(api.requestsTo("GET", "/api/score/history")).toHaveLength(0);
  });

  it("refetches the weights and the weight plan", async () => {
    const { result } = renderHook(
      () => ({
        weights: useWeights({ from: "2026-11-01", to: TODAY }).data,
        plan: useWeightPlan().data,
        save: useSaveDay(),
      }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.weights?.weights).toEqual([]);
      expect(result.current.plan?.journey.latestWeightKg).toBeNull();
    });

    await result.current.save(TODAY, { weightKg: 82.1 });

    await waitFor(() => {
      expect(result.current.weights?.weights).toEqual([
        { date: TODAY, weightKg: 82.1, estimated: false },
      ]);
      expect(result.current.plan?.journey.latestWeightKg).toBe(82.1);
    });
  });

  it("leaves the cache alone when the API refuses the day", async () => {
    const { result } = renderHook(
      () => ({ day: useDay(TODAY), save: useSaveDay() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.day.isSuccess).toBe(true);
    });

    await expect(
      result.current.save(TODAY, { weightKg: 500 }),
    ).rejects.toMatchObject({
      code: "validation_failed",
      issues: [{ path: "weightKg" }],
    });
    expect(client.getQueryData(queryKeys.day(TODAY))).toEqual(
      dayResponse(TODAY),
    );
  });
});

describe("saving the goals", () => {
  it("caches the saved goals and refetches the weeks and the weight plan", async () => {
    const { result } = renderHook(
      () => ({
        goals: useGoals().data,
        week: useWeekProgress("2026-W46").data,
        plan: useWeightPlan().data,
        save: useSaveGoals(),
      }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.goals).toBeDefined();
      expect(result.current.week).toBeDefined();
      expect(result.current.plan).toBeDefined();
    });

    const saved = await result.current.save({
      weeklyDrinkLimit: 10,
      targetWeightKg: 80,
    });

    expect(saved).toMatchObject({ weeklyDrinkLimit: 10, targetWeightKg: 80 });
    expect(api.requestsTo("PUT", "/api/goals")).toHaveLength(1);
    await waitFor(() => {
      expect(result.current.goals).toEqual(saved);
      expect(result.current.week?.alcohol.limitDrinks).toBe(10);
      expect(result.current.plan?.journey.targetWeightKg).toBe(80);
    });
    expect(api.requestsTo("GET", "/api/goals")).toHaveLength(1);
  });

  it("refetches the score, since its rules read the goals", async () => {
    const { result } = renderHook(
      () => ({ score: useScore(), save: useSaveGoals() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.score.data?.total).toBe(0);
    });
    api.score = SCORE;

    await result.current.save({ weeklyRunningKm: 20 });

    await waitFor(() => {
      expect(result.current.score.data?.total).toBe(520);
    });
    expect(api.requestsTo("GET", "/api/score")).toHaveLength(2);
  });

  it("surfaces the issues of refused goals", async () => {
    const { result } = renderHook(() => useSaveGoals(), { wrapper });

    await expect(
      result.current({ weeklyDrinkLimit: 500 }),
    ).rejects.toMatchObject({
      code: "validation_failed",
      issues: [{ path: "weeklyDrinkLimit" }],
    });
  });
});

describe("history ranges", () => {
  it("covers a number of days ending on a day", () => {
    expect(daysEndingOn(TODAY, 30)).toEqual({ from: "2026-10-13", to: TODAY });
    expect(daysEndingOn(TODAY, 1)).toEqual({ from: TODAY, to: TODAY });
  });

  it("covers a number of weeks ending on the week of a day", () => {
    expect(weeksEndingOn(TODAY, 12)).toEqual({
      from: "2026-W35",
      to: "2026-W46",
    });
    expect(weeksEndingOn("2027-01-06", 3)).toEqual({
      from: "2026-W52",
      to: "2027-W01",
    });
  });

  it("covers a number of ISO weeks ending on a day, as calendar days", () => {
    expect(weekDaysEndingOn(TODAY, 26)).toEqual({
      from: "2026-05-20",
      to: TODAY,
    });
    expect(weekDaysEndingOn(TODAY, 1)).toEqual({ from: TODAY, to: TODAY });
  });

  it("covers the ten years of weights the API accepts", () => {
    expect(wholeWeightHistory(TODAY)).toEqual({
      from: "2016-11-11",
      to: TODAY,
    });
  });
});

describe("people", () => {
  const WITH_ROMAIN = {
    outings: [{ description: "Bar", start: "21:00", people: ["Romain"] }],
  };

  it("reads the known people and the people seen in the last 30 days", async () => {
    api.setDay("2026-10-01", {
      outings: [{ description: "Dinner", people: ["Zoé"] }],
    });
    api.setDay(YESTERDAY, {
      outings: [
        { description: "Shopping", people: ["Romain", "Sarah"] },
        { description: "Bar", people: ["Romain"] },
      ],
    });
    const { result } = renderHook(
      () => ({ people: usePeople(), seen: usePeopleSeen() }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.people.data?.people).toEqual([
        { id: 1, name: "Romain" },
        { id: 2, name: "Sarah" },
        { id: 3, name: "Zoé" },
      ]);
      expect(result.current.seen.data).toEqual({
        from: "2026-10-13",
        to: TODAY,
        people: [
          { name: "Romain", outings: 2 },
          { name: "Sarah", outings: 1 },
        ],
      });
    });
    expect(api.requestsTo("GET", "/api/people/seen")[0]?.query).toBe("");
  });

  it("asks for the people seen up to a given day", async () => {
    const { result } = renderHook(() => usePeopleSeen(YESTERDAY), { wrapper });

    await waitFor(() => {
      expect(result.current.data?.to).toBe(YESTERDAY);
    });
    expect(api.requestsTo("GET", "/api/people/seen")[0]?.query).toBe(
      `date=${YESTERDAY}`,
    );
  });

  it("are read again once a day is saved, since outings name them", async () => {
    const { result } = renderHook(
      () => ({
        people: usePeople(),
        seen: usePeopleSeen(),
        save: useSaveDay(),
      }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.people.data?.people).toEqual([]);
      expect(result.current.seen.data?.people).toEqual([]);
    });

    await result.current.save(TODAY, WITH_ROMAIN);

    await waitFor(() => {
      expect(result.current.people.data?.people).toEqual([
        { id: 1, name: "Romain" },
      ]);
      expect(result.current.seen.data?.people).toEqual([
        { name: "Romain", outings: 1 },
      ]);
    });
  });
});

describe("learning changes", () => {
  it("refetch the score once an episode is marked watched", async () => {
    const seriesId = api.learning.addSeries();
    const { result } = renderHook(
      () => ({ score: useScore(), learning: useLearningActions() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.score.data?.total).toBe(0);
    });
    api.score = SCORE;

    await result.current.learning.markNextEpisode(seriesId, {});

    await waitFor(() => {
      expect(result.current.score.data?.total).toBe(520);
    });
    expect(api.requestsTo("GET", "/api/score")).toHaveLength(2);
  });

  it("refetch the score once a word is removed", async () => {
    const wordId = api.learning.vocabulary.addWord({
      term: "numb",
      senses: [{ translation: "engourdi", sightings: [] }],
    });
    const { result } = renderHook(
      () => ({ score: useScore(), vocabulary: useVocabularyActions() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.score.data?.total).toBe(0);
    });
    api.score = SCORE;

    await result.current.vocabulary.removeWord(wordId);

    await waitFor(() => {
      expect(result.current.score.data?.total).toBe(520);
    });
    expect(api.requestsTo("GET", "/api/score")).toHaveLength(2);
  });
});

describe("toDaySummary", () => {
  it("carries the outings and flattens the totals", () => {
    const day = dayResponse(YESTERDAY, {
      weightKg: 82.45,
      drinks: [
        { type: "water", quantity: 6 },
        { type: "coffee", quantity: 2 },
        { type: "beer", quantity: 3 },
      ],
      outings: [
        { description: "Shopping", start: "13:00", end: "16:00" },
        {
          description: "Birthday",
          start: "22:00",
          end: "02:30",
          people: ["Romain"],
        },
      ],
      mood: 4,
      energy: 2,
      memo: "Late",
    });

    expect(toDaySummary(day)).toEqual({
      date: YESTERDAY,
      logged: true,
      weightKg: 82.45,
      weightEstimated: false,
      mood: 4,
      energy: 2,
      outings: [
        {
          description: "Shopping",
          start: "13:00",
          end: "16:00",
          endsNextDay: false,
          people: [],
        },
        {
          description: "Birthday",
          start: "22:00",
          end: "02:30",
          endsNextDay: true,
          people: ["Romain"],
        },
      ],
      alcoholicDrinks: day.totals.alcoholicDrinks,
      alcoholUnits: day.totals.alcoholUnits,
      coffeeCups: 2,
      waterMl: 1500,
      sodaMl: day.totals.volumeMlByType.soda,
      alcoholicKcal: day.totals.alcoholicKcal,
      sugaryKcal: day.totals.sugaryKcal,
      hasMemo: true,
    });
  });

  it("gives a day without outings an empty list", () => {
    expect(toDaySummary(dayResponse(YESTERDAY))).toMatchObject({
      outings: [],
      logged: false,
      hasMemo: false,
    });
  });
});

describe("weight history", () => {
  const summaries: DayRangeResponse["days"] = [
    toDaySummary(dayResponse("2026-11-07", { weightKg: 83 })),
    toDaySummary(dayResponse("2026-11-08")),
    toDaySummary(dayResponse("2026-11-09", { weightKg: 82.45 })),
    toDaySummary(dayResponse(YESTERDAY, { mood: 3 })),
    toDaySummary(dayResponse(TODAY, { weightKg: 82.1 })),
  ];

  it("finds the last weight before a day", () => {
    expect(lastWeightBefore(summaries, TODAY)).toEqual({
      date: "2026-11-09",
      weightKg: 82.45,
    });
    expect(lastWeightBefore(summaries, "2026-11-09")).toEqual({
      date: "2026-11-07",
      weightKg: 83,
    });
  });

  it("finds nothing before the first weight", () => {
    expect(lastWeightBefore(summaries, "2026-11-07")).toBeNull();
    expect(lastWeightBefore([], TODAY)).toBeNull();
  });

  it("covers the 366 days ending on the latest day for a recent day", () => {
    const recent = { from: "2025-11-11", to: TODAY };
    expect(weightHistoryRange(TODAY, TODAY)).toEqual(recent);
    expect(weightHistoryRange("2026-03-01", TODAY)).toEqual(recent);
    expect(weightHistoryRange("2025-11-11", TODAY)).toEqual(recent);
  });

  it("covers the 366 days ending on an older day", () => {
    expect(weightHistoryRange("2025-11-10", TODAY)).toEqual({
      from: "2024-11-10",
      to: "2025-11-10",
    });
  });
});
