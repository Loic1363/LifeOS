import type { PlanPreviewFields } from "@lifeos/contracts";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { PUSH_UP } from "../../../test/gym-fixtures";
import {
  PLANS_TODAY,
  planStatistics,
  stretchingPlan,
  vacuumPlan,
} from "../../../test/plan-fixtures";
import {
  createDataClient,
  DataProvider,
  type DataClient,
} from "../DataProvider";
import { useGymActions } from "./gym-queries";
import {
  usePlanActions,
  usePlanDay,
  usePlanPresets,
  usePlanPreview,
  usePlans,
  usePlanStatistics,
} from "./plans-queries";
import { useScore } from "./day-queries";

let api: FakeApi;
let client: DataClient;

const ON_TUESDAY_AND_FRIDAY: PlanPreviewFields = {
  category: "home",
  name: "Routine",
  link: null,
  rhythm: {
    kind: "weekdays",
    weekdays: [2, 5],
    everyWeeks: 1,
    startTime: null,
    endTime: null,
    endsOn: null,
  },
  targetKm: null,
  planId: null,
};

const THREE_TIMES_A_WEEK: PlanPreviewFields = {
  ...ON_TUESDAY_AND_FRIDAY,
  rhythm: {
    kind: "frequency",
    period: "week",
    everyWeeks: 1,
    unit: "times",
    amount: 3,
  },
};

function wrapper({ children }: { children: ReactNode }): ReactElement {
  return <DataProvider client={client}>{children}</DataProvider>;
}

function usePlanData() {
  return {
    plans: usePlans(),
    day: usePlanDay(PLANS_TODAY),
    score: useScore(),
    actions: usePlanActions(),
    gym: useGymActions(),
  };
}

async function renderPlanData() {
  const rendered = renderHook(usePlanData, { wrapper });
  await waitFor(() => {
    expect(rendered.result.current.plans.data).toBeDefined();
    expect(rendered.result.current.day.data).toBeDefined();
    expect(rendered.result.current.score.data).toBeDefined();
  });
  return rendered;
}

function loads(path: string): number {
  return api.requestsTo("GET", `/api${path}`).length;
}

function previewBodies(): readonly unknown[] {
  return api
    .requestsTo("POST", "/api/plans/preview")
    .map((request) => request.body);
}

beforeEach(() => {
  client = createDataClient({ retries: 0 });
  api = new FakeApi(PLANS_TODAY);
  api.plans.plans = [vacuumPlan()];
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the routine queries", () => {
  it("load the routines with today, and the routines of a day", async () => {
    const { result } = await renderPlanData();

    expect(result.current.plans.data?.today).toBe(PLANS_TODAY);
    expect(result.current.plans.data?.plans.map((plan) => plan.name)).toEqual([
      "Vacuum",
    ]);
    expect(result.current.day.data).toMatchObject({
      date: PLANS_TODAY,
      hasPlans: true,
      periods: [],
    });
    expect(result.current.day.data?.items.map((item) => item.title)).toEqual([
      "Vacuum",
    ]);
  });

  it("load the period of a frequency with the routine and with the day, and no item for its open time", async () => {
    api.plans.plans = [stretchingPlan()];
    const { result } = await renderPlanData();

    expect(result.current.plans.data?.plans[0]?.period).toMatchObject({
      planId: 7,
      unit: "times",
      target: 3,
      amount: 1,
      standing: "open",
    });
    expect(result.current.day.data?.items).toEqual([]);
    expect(result.current.day.data?.periods).toEqual([
      result.current.plans.data?.plans[0]?.period,
    ]);
  });

  it("load nothing for a day that is not known yet", () => {
    const idle = renderHook(() => usePlanDay(undefined), { wrapper });

    expect(idle.result.current.fetchStatus).toBe("idle");
    expect(loads("/plans/day")).toBe(0);
  });

  it("load the presets once and the statistics of the weeks asked", async () => {
    api.plans.statistics = planStatistics();
    const presets = renderHook(() => usePlanPresets(), { wrapper });
    const statistics = renderHook(() => usePlanStatistics(26), { wrapper });

    await waitFor(() => {
      expect(presets.result.current.data?.presets).toHaveLength(4);
      expect(statistics.result.current.data?.weeks).toBe(26);
    });
    expect(api.requestsTo("GET", "/api/plans/statistics")[0]?.query).toBe(
      "weeks=26",
    );
  });
});

describe("the preview of a routine", () => {
  it("asks nothing while the routine cannot be previewed", () => {
    const idle = renderHook(() => usePlanPreview(null), { wrapper });

    expect(idle.result.current.fetchStatus).toBe("idle");
    expect(idle.result.current.data).toBeUndefined();
    expect(previewBodies()).toEqual([]);
  });

  it("posts the routine and gives its next five dates", async () => {
    const preview = renderHook(() => usePlanPreview(ON_TUESDAY_AND_FRIDAY), {
      wrapper,
    });

    await waitFor(() => {
      expect(preview.result.current.data).toEqual({
        dates: [
          "2026-11-20",
          "2026-11-24",
          "2026-11-27",
          "2026-12-01",
          "2026-12-04",
        ],
        periods: [],
      });
    });
    expect(previewBodies()).toEqual([ON_TUESDAY_AND_FRIDAY]);
  });

  it("gives the next periods of a frequency", async () => {
    const preview = renderHook(() => usePlanPreview(THREE_TIMES_A_WEEK), {
      wrapper,
    });

    await waitFor(() => {
      expect(preview.result.current.data?.periods).toHaveLength(5);
    });
    expect(preview.result.current.data?.dates).toEqual([]);
    expect(preview.result.current.data?.periods.slice(0, 2)).toEqual([
      { from: "2026-11-16", to: "2026-11-22", amount: 3 },
      { from: "2026-11-23", to: "2026-11-29", amount: 3 },
    ]);
  });

  it("asks again when the routine changes, and keeps the earlier answer meanwhile", async () => {
    const preview = renderHook(
      ({ input }: { input: PlanPreviewFields }) => usePlanPreview(input),
      { wrapper, initialProps: { input: ON_TUESDAY_AND_FRIDAY } },
    );
    await waitFor(() => {
      expect(preview.result.current.data?.dates).toHaveLength(5);
    });

    preview.rerender({ input: THREE_TIMES_A_WEEK });

    expect(preview.result.current.data?.dates).toHaveLength(5);
    await waitFor(() => {
      expect(preview.result.current.data?.periods).toHaveLength(5);
    });
    expect(previewBodies()).toEqual([
      ON_TUESDAY_AND_FRIDAY,
      THREE_TIMES_A_WEEK,
    ]);
  });

  it("fails when the preview cannot be computed", async () => {
    api.plans.failingRoutes = ["POST /plans/preview"];
    const preview = renderHook(() => usePlanPreview(ON_TUESDAY_AND_FRIDAY), {
      wrapper,
    });

    await waitFor(() => {
      expect(preview.result.current.isError).toBe(true);
    });
    expect(preview.result.current.data).toBeUndefined();
  });
});

describe("the routine actions", () => {
  it("reload the routines, the day and the score after an occurrence changed", async () => {
    const { result } = await renderPlanData();

    await result.current.actions.act(1, PLANS_TODAY, {
      action: "done",
      doneOn: PLANS_TODAY,
    });

    await waitFor(() => {
      expect(result.current.plans.data?.plans[0]?.next).toBeNull();
      expect(result.current.day.data?.items[0]?.state).toBe("done");
    });
    expect(loads("/plans")).toBe(2);
    expect(loads("/plans/day")).toBe(2);
    expect(loads("/score")).toBe(2);
  });

  it("reload the period after one time of a frequency was done", async () => {
    api.plans.plans = [stretchingPlan()];
    const { result } = await renderPlanData();

    await result.current.actions.act(7, "2026-11-17", {
      action: "done",
      doneOn: PLANS_TODAY,
    });

    await waitFor(() => {
      expect(result.current.plans.data?.plans[0]?.period).toMatchObject({
        amount: 2,
        percent: 67,
        standing: "open",
      });
      expect(result.current.day.data?.periods[0]?.amount).toBe(2);
    });
    expect(api.plans.requestsOf("PUT")).toEqual([
      {
        method: "PUT",
        path: "/plans/7/occurrences/2026-11-17",
        body: { action: "done", doneOn: PLANS_TODAY },
      },
    ]);
  });

  it("add, change, pause and archive a routine, reloading the list each time", async () => {
    const { result } = await renderPlanData();

    const added = await result.current.actions.add({
      category: "home",
      name: "Clean",
      rhythm: { kind: "frequency", period: "week", unit: "times", amount: 1 },
    });
    await result.current.actions.update(added.id, {
      category: "home",
      name: "Clean the flat",
      rhythm: { kind: "weekdays", weekdays: [6], everyWeeks: 2 },
    });
    await result.current.actions.setStatus(added.id, "paused");
    await result.current.actions.setStatus(1, "archived");

    await waitFor(() => {
      expect(
        result.current.plans.data?.plans.map((plan) => [
          plan.name,
          plan.status,
          plan.rhythm.kind,
        ]),
      ).toEqual([
        ["Vacuum", "archived", "weekdays"],
        ["Clean the flat", "paused", "weekdays"],
      ]);
    });
    expect(added.period).toMatchObject({
      from: "2026-11-16",
      to: "2026-11-22",
      unit: "times",
      target: 1,
      amount: 0,
    });
    expect(loads("/plans")).toBe(5);
  });

  it("reload after a gym routine changed, since a workout can validate a routine", async () => {
    const { result } = await renderPlanData();

    await result.current.gym.addRoutine({
      name: "Core",
      exercises: [{ exerciseId: PUSH_UP.id, sets: 3, reps: 8 }],
    });

    await waitFor(() => {
      expect(loads("/plans")).toBe(2);
    });
  });
});
