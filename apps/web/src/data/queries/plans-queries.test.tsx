import { renderHook, waitFor } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { PUSH_UP } from "../../../test/gym-fixtures";
import {
  PLANS_TODAY,
  planStatistics,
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
  usePlans,
  usePlanStatistics,
} from "./plans-queries";
import { useScore } from "./day-queries";

let api: FakeApi;
let client: DataClient;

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

beforeEach(() => {
  client = createDataClient({ retries: 0 });
  api = new FakeApi(PLANS_TODAY);
  api.plans.plans = [vacuumPlan()];
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the plan queries", () => {
  it("load the plans with today, and the plans of a day", async () => {
    const { result } = await renderPlanData();

    expect(result.current.plans.data?.today).toBe(PLANS_TODAY);
    expect(result.current.plans.data?.plans.map((plan) => plan.name)).toEqual([
      "Vacuum",
    ]);
    expect(result.current.day.data).toMatchObject({
      date: PLANS_TODAY,
      hasPlans: true,
    });
    expect(result.current.day.data?.items.map((item) => item.title)).toEqual([
      "Vacuum",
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

describe("the plan actions", () => {
  it("reload the plans, the day and the score after an occurrence changed", async () => {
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

  it("add, change, pause and archive a plan, reloading the list each time", async () => {
    const { result } = await renderPlanData();

    const added = await result.current.actions.add({
      category: "home",
      name: "Clean",
      rhythm: { kind: "interval", every: 14, unit: "days", toleranceDays: 3 },
    });
    await result.current.actions.update(added.id, {
      category: "home",
      name: "Clean the flat",
      rhythm: { kind: "interval", every: 14, unit: "days", toleranceDays: 3 },
    });
    await result.current.actions.setStatus(added.id, "paused");
    await result.current.actions.setStatus(1, "archived");

    await waitFor(() => {
      expect(
        result.current.plans.data?.plans.map((plan) => [
          plan.name,
          plan.status,
        ]),
      ).toEqual([
        ["Vacuum", "archived"],
        ["Clean the flat", "paused"],
      ]);
    });
    expect(loads("/plans")).toBe(5);
  });

  it("reload after a gym routine changed, since a workout can validate a plan", async () => {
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
