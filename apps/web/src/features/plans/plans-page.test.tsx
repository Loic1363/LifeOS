import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { CRUNCH, PUSH_UP } from "../../../test/gym-fixtures";
import { createDataClient, DataProvider } from "../../data";
import { ACTION_FAILED } from "./OccurrenceActions";
import { DELETE_QUESTION, PLAN_NOT_SAVED } from "./PlanPanel";
import { PlansPage, type PlanPanelTarget, type PlansView } from "./PlansPage";
import {
  PLANS_TODAY,
  archivedPlan,
  gymPlan,
  longRunPlan,
  overdueSheetsPlan,
  planStatistics,
  readingGoalPlan,
  vacuumPlan,
} from "./plan-samples";
import { NO_PLAN_YET } from "./plan-view";
import { NOTHING_SETTLED } from "./statistics-view";

let api: FakeApi;
let started: number[];

const VIEW_PATHS = { plans: "/plans", statistics: "/plans?view=statistics" };

function Harness({ initialView }: { initialView: PlansView }): ReactElement {
  const [view, setView] = useState<PlansView>(initialView);
  const [panel, setPanel] = useState<PlanPanelTarget | null>(null);
  return (
    <PlansPage
      view={view}
      panel={panel}
      viewPaths={VIEW_PATHS}
      onView={setView}
      onPanel={setPanel}
      onStartRoutine={(routineId) => {
        started.push(routineId);
      }}
    />
  );
}

function renderPlans(initialView: PlansView = "plans"): void {
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <Harness initialView={initialView} />
    </DataProvider>,
  );
}

function row(name: string): Promise<HTMLElement> {
  return screen.findByRole("listitem", { name });
}

function type(field: HTMLElement, text: string): void {
  fireEvent.change(field, { target: { value: text } });
}

async function openNewPlan(): Promise<HTMLElement> {
  const button = await screen.findByRole("button", { name: "New plan" });
  await waitFor(() => {
    expect(button).toBeEnabled();
  });
  fireEvent.click(button);
  return screen.findByRole("dialog", { name: "New plan" });
}

async function openEdit(name: string): Promise<HTMLElement> {
  fireEvent.click(
    within(await row(name)).getByRole("button", { name: `Edit ${name}` }),
  );
  return screen.findByRole("dialog", { name: "Edit plan" });
}

function actionBodies(): readonly unknown[] {
  return api.plans
    .requestsOf("PUT")
    .filter((request) => request.path.includes("/occurrences/"))
    .map((request) => request.body);
}

beforeEach(() => {
  api = new FakeApi(PLANS_TODAY);
  api.install();
  started = [];
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Plans page, with no plan", () => {
  it("says what a plan is and offers to create one", async () => {
    renderPlans();

    expect(await screen.findByText(NO_PLAN_YET)).toBeInTheDocument();
    expect(
      screen.getByText("0 active plans · nothing due today"),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Plans" })).toBe(
      screen.getByRole("heading", { level: 1 }),
    );
    expect(screen.queryByRole("region", { name: "Archived" })).toBeNull();
  });

  it("offers the Plans and Statistics views, on Plans first", async () => {
    renderPlans();
    const tabs = await screen.findByRole("navigation", { name: "Plans" });

    expect(
      within(tabs)
        .getAllByRole("link")
        .map((link) => [
          link.textContent,
          link.getAttribute("href"),
          link.getAttribute("aria-current"),
        ]),
    ).toEqual([
      ["Plans", "/plans", "page"],
      ["Statistics", "/plans?view=statistics", null],
    ]);
  });

  it("says so, with a retry, when the plans cannot be loaded", async () => {
    api.plans.failingRoutes = ["GET /plans"];
    renderPlans();

    expect(
      await screen.findByText("Couldn't load the plans"),
    ).toBeInTheDocument();
    api.plans.failingRoutes = [];
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText(NO_PLAN_YET)).toBeInTheDocument();
  });
});

describe("the Plans page, with plans", () => {
  beforeEach(() => {
    api.plans.plans = [
      vacuumPlan(),
      overdueSheetsPlan(),
      gymPlan(),
      longRunPlan(),
      readingGoalPlan(),
      archivedPlan(),
    ];
  });

  it("groups the plans by category with their number", async () => {
    renderPlans();
    await row("Vacuum");

    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["Home2", "Gym1", "Running1", "Reading1", "Archived"]);
    expect(
      screen.getByText("5 active plans · 3 due today"),
    ).toBeInTheDocument();
  });

  it("shows the rule, the next occurrence, the streak and the last occurrences of a plan", async () => {
    renderPlans();
    const vacuum = await row("Vacuum");

    expect(
      within(vacuum).getByRole("heading", { level: 3, name: "Vacuum" }),
    ).toBeInTheDocument();
    expect(
      within(vacuum).getByText("Every 7 days, give or take 2"),
    ).toBeInTheDocument();
    expect(within(vacuum).getByText("Today")).toBeInTheDocument();
    expect(within(vacuum).getByText("3 in a row")).toBeInTheDocument();
    expect(
      within(
        within(vacuum).getByRole("list", {
          name: "Last occurrences of Vacuum",
        }),
      )
        .getAllByRole("img")
        .map((mark) => mark.getAttribute("aria-label")),
    ).toEqual([
      "Missed on Wed 28 Oct",
      "Done on Wed 4 Nov",
      "Done on Thu 12 Nov, after a postponement",
    ]);
  });

  it("flags an overdue occurrence and does not offer to postpone it further", async () => {
    renderPlans();
    const sheets = await row("Change the sheets");
    const late = within(sheets).getByText("Due since 2 days");

    expect(late.parentElement).toHaveAttribute("data-flagged", "true");
    expect(
      within(sheets).getByRole("button", { name: "Done" }),
    ).toBeInTheDocument();
    expect(
      within(sheets).queryByRole("button", {
        name: "Postpone Change the sheets",
      }),
    ).toBeNull();
  });

  it("shows the progress of a period goal", async () => {
    renderPlans();
    const reading = await row("Weekly reading");

    expect(within(reading).getByText("100 pages a week")).toBeInTheDocument();
    expect(
      within(reading).getByRole("progressbar", {
        name: "Progress of Weekly reading",
      }),
    ).toHaveAttribute("aria-valuetext", "This week: 40 of 100 pages · 40 %");
  });

  it("marks an occurrence as done today", async () => {
    renderPlans();
    const vacuum = await row("Vacuum");

    fireEvent.click(within(vacuum).getByRole("button", { name: "Done" }));

    expect(
      await within(vacuum).findByText("Nothing planned"),
    ).toBeInTheDocument();
    expect(actionBodies()).toEqual([{ action: "done", doneOn: PLANS_TODAY }]);
    expect(api.plans.requestsOf("PUT").map((request) => request.path)).toEqual([
      `/plans/1/occurrences/${PLANS_TODAY}`,
    ]);
    expect(within(vacuum).queryByRole("button", { name: "Done" })).toBeNull();
  });

  it("marks an occurrence as done on another day, within the days allowed", async () => {
    renderPlans();
    const vacuum = await row("Vacuum");

    fireEvent.click(
      within(vacuum).getByRole("button", {
        name: "Mark Vacuum as done on another day",
      }),
    );
    const day = within(vacuum).getByLabelText("Done on");
    expect(day).toHaveValue(PLANS_TODAY);
    expect(day).toHaveAttribute("min", "2026-11-13");
    expect(day).toHaveAttribute("max", PLANS_TODAY);
    type(day, "2026-11-16");
    fireEvent.click(within(vacuum).getByRole("button", { name: "Mark done" }));

    await waitFor(() => {
      expect(actionBodies()).toEqual([
        { action: "done", doneOn: "2026-11-16" },
      ]);
    });
  });

  it("declines an occurrence", async () => {
    renderPlans();
    const vacuum = await row("Vacuum");

    fireEvent.click(
      within(vacuum).getByRole("button", { name: "Decline Vacuum" }),
    );

    await waitFor(() => {
      expect(actionBodies()).toEqual([{ action: "decline" }]);
    });
    expect(
      await within(vacuum).findByRole("img", {
        name: "Declined on Wed 18 Nov",
      }),
    ).toBeInTheDocument();
  });

  it("postpones an occurrence to the next day by default, within its tolerance", async () => {
    renderPlans();
    const vacuum = await row("Vacuum");

    fireEvent.click(
      within(vacuum).getByRole("button", { name: "Postpone Vacuum" }),
    );
    const day = within(vacuum).getByLabelText("Postpone to");
    expect(day).toHaveValue("2026-11-19");
    expect(day).toHaveAttribute("max", "2026-11-20");
    fireEvent.click(within(vacuum).getByRole("button", { name: "Move" }));

    expect(
      await within(vacuum).findByText("Postponed to tomorrow"),
    ).toBeInTheDocument();
    expect(actionBodies()).toEqual([{ action: "postpone", to: "2026-11-19" }]);
  });

  it("gives up a postponement with Cancel, and refuses the day it is already on", async () => {
    renderPlans();
    const vacuum = await row("Vacuum");

    fireEvent.click(
      within(vacuum).getByRole("button", { name: "Postpone Vacuum" }),
    );
    type(within(vacuum).getByLabelText("Postpone to"), PLANS_TODAY);
    expect(within(vacuum).getByRole("button", { name: "Move" })).toBeDisabled();
    fireEvent.click(within(vacuum).getByRole("button", { name: "Cancel" }));

    expect(within(vacuum).getByRole("button", { name: "Done" })).toBeEnabled();
    expect(actionBodies()).toEqual([]);
  });

  it("says so when an action cannot be saved", async () => {
    api.plans.failingRoutes = [`PUT /plans/1/occurrences/${PLANS_TODAY}`];
    renderPlans();
    const vacuum = await row("Vacuum");

    fireEvent.click(within(vacuum).getByRole("button", { name: "Done" }));

    expect(await within(vacuum).findByRole("alert")).toHaveTextContent(
      ACTION_FAILED,
    );
    expect(within(vacuum).getByText("Today")).toBeInTheDocument();
  });

  it("starts the routine of a gym plan due today", async () => {
    renderPlans();
    const gym = await row("Home routine");

    expect(within(gym).getByText("Today · 18:30–19:30")).toBeInTheDocument();
    fireEvent.click(within(gym).getByRole("button", { name: "Start" }));

    expect(started).toEqual([4]);
  });

  it("does not offer Done ahead of a fixed day: the occurrence is postponed to today, then done", async () => {
    renderPlans();
    const run = await row("Long run");

    expect(within(run).getByText("Sun 22 Nov")).toBeInTheDocument();
    expect(within(run).queryByRole("button", { name: "Done" })).toBeNull();
    expect(
      within(run).queryByRole("button", {
        name: "Mark Long run as done on another day",
      }),
    ).toBeNull();
    expect(within(run).queryByRole("button", { name: "Start" })).toBeNull();
    expect(
      within(run).getByRole("button", { name: "Decline Long run" }),
    ).toBeInTheDocument();

    fireEvent.click(
      within(run).getByRole("button", { name: "Postpone Long run" }),
    );
    const day = within(run).getByLabelText("Postpone to");
    expect(day).toHaveAttribute("min", PLANS_TODAY);
    type(day, PLANS_TODAY);
    fireEvent.click(within(run).getByRole("button", { name: "Move" }));

    expect(
      await within(run).findByText("Postponed to today"),
    ).toBeInTheDocument();
    fireEvent.click(await within(run).findByRole("button", { name: "Done" }));

    await waitFor(() => {
      expect(actionBodies()).toEqual([
        { action: "postpone", to: PLANS_TODAY },
        { action: "done", doneOn: PLANS_TODAY },
      ]);
    });
  });
});

describe("the plan panel", () => {
  it("creates a home task from a preset, with its rule read back", async () => {
    renderPlans();
    const panel = await openNewPlan();

    fireEvent.click(
      await within(panel).findByRole("button", { name: "Vacuum" }),
    );

    expect(within(panel).getByLabelText("Name")).toHaveValue("Vacuum");
    expect(within(panel).getByRole("radio", { name: "Every…" })).toBeChecked();
    expect(
      within(panel).getByText(
        "Every 17 days, give or take 3; next on Wed 18 Nov",
      ),
    ).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(await row("Vacuum")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.plans.requestsOf("POST")[0]?.body).toEqual({
      category: "home",
      name: "Vacuum",
      link: null,
      rhythm: { kind: "interval", every: 17, unit: "days", toleranceDays: 3 },
      targetKm: null,
      startsOn: null,
    });
  });

  it("offers the four home presets and the five categories", async () => {
    renderPlans();
    const panel = await openNewPlan();

    await within(panel).findByRole("button", { name: "Clean" });
    expect(
      within(panel)
        .getAllByRole("button")
        .map((button) => button.textContent)
        .filter((text) =>
          ["Tidy the room", "Vacuum", "Clean", "Change the sheets"].includes(
            text,
          ),
        ),
    ).toEqual(["Tidy the room", "Vacuum", "Clean", "Change the sheets"]);
    expect(
      within(within(panel).getByRole("radiogroup", { name: "Category" }))
        .getAllByRole("radio")
        .map((radio) => radio.textContent),
    ).toEqual(["Home", "Gym", "Running", "Reading", "Series"]);
  });

  it("does not save a plan that is not complete, and says what is missing", async () => {
    renderPlans();
    const panel = await openNewPlan();

    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));
    expect(within(panel).getByRole("status")).toHaveTextContent(
      "Give the plan a name.",
    );
    type(within(panel).getByLabelText("Name"), "Water the plants");
    expect(within(panel).getByRole("status")).toHaveTextContent(
      "Choose at least one weekday.",
    );

    expect(api.plans.requestsOf("POST")).toEqual([]);
  });

  it("creates a timed gym plan on weekdays, linked to a routine", async () => {
    const routine = api.gym.addRoutine({
      name: "Core",
      exercises: [
        { exerciseId: PUSH_UP.id, sets: 3, reps: 8 },
        { exerciseId: CRUNCH.id, sets: 3, reps: 10 },
      ],
    });
    renderPlans();
    const panel = await openNewPlan();

    fireEvent.click(within(panel).getByRole("radio", { name: "Gym" }));
    type(within(panel).getByLabelText("Name"), "Core evening");
    const weekdays = within(panel).getByRole("group", { name: "Weekdays" });
    fireEvent.click(within(weekdays).getByRole("button", { name: "Friday" }));
    fireEvent.click(within(weekdays).getByRole("button", { name: "Monday" }));
    expect(
      within(weekdays).getByRole("button", { name: "Monday" }),
    ).toHaveAttribute("aria-pressed", "true");
    type(within(panel).getByLabelText("From"), "18:30");
    type(within(panel).getByLabelText("To"), "19:30");
    await within(panel).findByRole("option", { name: "Core" });
    type(within(panel).getByLabelText("Routine"), String(routine.id));

    expect(
      within(panel).getByText(
        "Every Monday and Friday, 18:30–19:30; next on Fri 20 Nov",
      ),
    ).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.plans.requestsOf("POST")[0]?.body).toEqual({
        category: "gym",
        name: "Core evening",
        link: { kind: "routine", id: routine.id },
        rhythm: {
          kind: "weekdays",
          weekdays: [1, 5],
          startTime: "18:30",
          endTime: "19:30",
        },
        targetKm: null,
        startsOn: null,
      });
    });
  });

  it("creates a reading goal: only a period goal, counted in pages or books", async () => {
    renderPlans();
    const panel = await openNewPlan();

    fireEvent.click(within(panel).getByRole("radio", { name: "Reading" }));
    expect(
      within(panel).queryByRole("radiogroup", { name: "Rhythm" }),
    ).toBeNull();
    type(within(panel).getByLabelText("Name"), "Weekly reading");
    type(within(panel).getByLabelText("Amount"), "100");

    expect(within(panel).getByText("100 pages a week")).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.plans.requestsOf("POST")[0]?.body).toMatchObject({
        category: "reading",
        rhythm: { kind: "goal", period: "week", unit: "pages", amount: 100 },
      });
    });
  });

  it("creates a run with a minimum distance, monthly", async () => {
    renderPlans();
    const panel = await openNewPlan();

    fireEvent.click(within(panel).getByRole("radio", { name: "Running" }));
    type(within(panel).getByLabelText("Name"), "Monthly long run");
    fireEvent.click(within(panel).getByRole("radio", { name: "Monthly" }));
    type(within(panel).getByLabelText("Day of the month"), "31");
    type(within(panel).getByLabelText("Give or take"), "2");
    type(within(panel).getByLabelText("Distance, at least"), "15");

    expect(
      within(panel).getByText(
        "Every month on the 31st, or the last day of a shorter month, give or take 2 days; next on Mon 30 Nov",
      ),
    ).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.plans.requestsOf("POST")[0]?.body).toMatchObject({
        category: "running",
        rhythm: { kind: "monthly", dayOfMonth: 31, toleranceDays: 2 },
        targetKm: 15,
      });
    });
  });

  it("keeps the panel and says so when the plan cannot be saved", async () => {
    api.plans.failingRoutes = ["POST /plans"];
    renderPlans();
    const panel = await openNewPlan();

    fireEvent.click(
      await within(panel).findByRole("button", { name: "Clean" }),
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      PLAN_NOT_SAVED,
    );
    expect(within(panel).getByLabelText("Name")).toHaveValue("Clean");
  });

  it("edits a plan from its row, without the presets or the category", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPlans();
    const panel = await openEdit("Vacuum");

    expect(within(panel).getByLabelText("Name")).toHaveValue("Vacuum");
    expect(
      within(panel).queryByRole("radiogroup", { name: "Category" }),
    ).toBeNull();
    expect(within(panel).queryByText("Start from a home task")).toBeNull();
    type(within(panel).getByLabelText("Name"), "Vacuum the flat");
    type(within(panel).getByLabelText("Every"), "10");
    type(within(panel).getByLabelText("Give or take"), "3");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(await row("Vacuum the flat")).toBeInTheDocument();
    expect(api.plans.requestsOf("PUT")[0]).toMatchObject({
      path: "/plans/1",
      body: {
        category: "home",
        name: "Vacuum the flat",
        link: null,
        rhythm: { kind: "interval", every: 10, unit: "days", toleranceDays: 3 },
        targetKm: null,
      },
    });
  });

  it("pauses a plan, then resumes it", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPlans();

    fireEvent.click(
      within(await openEdit("Vacuum")).getByRole("button", {
        name: "Pause plan",
      }),
    );
    const paused = await row("Vacuum");
    expect(
      await within(paused).findByText("Paused since Wed 18 Nov"),
    ).toBeInTheDocument();
    expect(paused).toHaveAttribute("data-status", "paused");
    expect(within(paused).queryByRole("button", { name: "Done" })).toBeNull();

    fireEvent.click(
      within(await openEdit("Vacuum")).getByRole("button", {
        name: "Resume plan",
      }),
    );
    await waitFor(() => {
      expect(
        api.plans.requestsOf("PUT").map((request) => request.body),
      ).toEqual([{ status: "paused" }, { status: "active" }]);
    });
  });

  it("deletes a plan after saying what it keeps, and restores it from Archived", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPlans();
    const panel = await openEdit("Vacuum");

    fireEvent.click(within(panel).getByRole("button", { name: "Delete plan" }));
    const question = within(panel).getByRole("group", {
      name: DELETE_QUESTION,
    });
    expect(api.plans.requestsOf("PUT")).toEqual([]);
    fireEvent.click(within(question).getByRole("button", { name: "Delete" }));

    const archived = await screen.findByRole("region", { name: "Archived" });
    expect(screen.queryByRole("listitem", { name: "Vacuum" })).toBeNull();
    expect(await screen.findByText(NO_PLAN_YET)).toBeInTheDocument();
    expect(
      within(archived).getByText(
        "Every 7 days, give or take 2 · deleted on Wed 18 Nov",
      ),
    ).toBeInTheDocument();

    fireEvent.click(
      within(archived).getByRole("button", { name: "Restore Vacuum" }),
    );

    expect(await row("Vacuum")).toBeInTheDocument();
    expect(api.plans.requestsOf("PUT").map((request) => request.body)).toEqual([
      { status: "archived" },
      { status: "active" },
    ]);
  });
});

describe("the Statistics view", () => {
  it("opens from its tab", async () => {
    renderPlans();

    fireEvent.click(await screen.findByRole("link", { name: "Statistics" }));

    expect(await screen.findByText(NOTHING_SETTLED)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Statistics" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.queryByText(NO_PLAN_YET)).toBeNull();
  });

  it("shows the rates, the charts, the period goals and one row per plan", async () => {
    api.plans.statistics = planStatistics();
    renderPlans("statistics");

    const kpis = await screen.findByLabelText("Plans kept");
    expect(within(kpis).getByText("Success rate")).toBeInTheDocument();
    expect(within(kpis).getByText("75 %")).toBeInTheDocument();
    expect(within(kpis).getByText("30 of 40 kept")).toBeInTheDocument();
    expect(within(kpis).getByText("Wednesday")).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Occurrences per week · 12 weeks",
      "Kept by weekday",
      "Weekly reading",
    ]);
    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("row")
        .map((line) =>
          within(line)
            .queryAllByRole("cell")
            .map((cell) => cell.textContent),
        ),
    ).toEqual([
      [],
      ["75 %", "8 %", "17 %", "12", "3 now · 5 best"],
      ["67 %", "0 %", "33 %", "3", "2 now · 2 best"],
    ]);
    expect(
      within(table).getByRole("rowheader", { name: /Weekly reading/ }),
    ).toHaveTextContent("100 pages a week");
  });

  it("covers 12 weeks at first, and the weeks chosen then", async () => {
    api.plans.statistics = planStatistics();
    renderPlans("statistics");
    await screen.findByLabelText("Plans kept");

    fireEvent.click(screen.getByRole("radio", { name: "4 weeks" }));

    expect(
      await screen.findByText("Occurrences per week · 4 weeks"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("radiogroup", { name: "Statistics over" }))
        .getAllByRole("radio")
        .map((radio) => radio.textContent),
    ).toEqual(["4 weeks", "12 weeks", "26 weeks", "52 weeks"]);
  });

  it("says so when the statistics cannot be loaded", async () => {
    api.plans.failingRoutes = ["GET /plans/statistics"];
    renderPlans("statistics");

    expect(
      await screen.findByText("Couldn't load the statistics"),
    ).toBeInTheDocument();
  });
});
