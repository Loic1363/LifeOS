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
import {
  DELETE_QUESTION,
  EVERY_DAY,
  NEXT_DATES,
  NEXT_PERIODS,
  NO_DATE_LEFT,
  NO_DAY,
  PLAN_NOT_SAVED,
} from "./PlanPanel";
import { PlansPage, type PlanPanelTarget, type PlansView } from "./PlansPage";
import { NAME_NEEDED, WEEKDAY_NEEDED, timesRefused } from "./plan-draft";
import {
  PLANS_TODAY,
  WEEK_START,
  archivedPlan,
  gymPlan,
  longRunPlan,
  planStatistics,
  readingGoalPlan,
  sheetsPlan,
  stretchingPlan,
  vacuumPlan,
} from "./plan-samples";
import { NO_PLAN_YET } from "./plan-view";
import { NOTHING_SETTLED } from "./statistics-view";

let api: FakeApi;
let started: number[];

const VIEW_PATHS = {
  plans: "/routines",
  statistics: "/routines?view=statistics",
};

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
  const button = await screen.findByRole("button", { name: "New routine" });
  await waitFor(() => {
    expect(button).toBeEnabled();
  });
  fireEvent.click(button);
  return screen.findByRole("dialog", { name: "New routine" });
}

async function openEdit(name: string): Promise<HTMLElement> {
  fireEvent.click(
    within(await row(name)).getByRole("button", { name: `Edit ${name}` }),
  );
  return screen.findByRole("dialog", { name: "Edit routine" });
}

function sentence(panel: HTMLElement): HTMLElement {
  return within(panel).getByTestId("sentence");
}

function nextLines(
  panel: HTMLElement,
  title: string,
): readonly (string | null)[] {
  const section = within(panel).queryByRole("region", { name: title });
  return section === null
    ? []
    : within(section)
        .queryAllByRole("listitem")
        .map((line) => line.textContent);
}

function choose(panel: HTMLElement, group: string, option: string): void {
  fireEvent.click(
    within(within(panel).getByRole("radiogroup", { name: group })).getByRole(
      "radio",
      { name: option },
    ),
  );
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

describe("the Routines page, with no routine", () => {
  it("says what a routine is and offers to create one, never naming a plan", async () => {
    renderPlans();

    expect(await screen.findByText(NO_PLAN_YET)).toBeInTheDocument();
    expect(
      screen.getByText("0 active routines · nothing due today"),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Routines" })).toBe(
      screen.getByRole("heading", { level: 1 }),
    );
    expect(screen.queryByRole("region", { name: "Archived" })).toBeNull();
    expect(document.body).not.toHaveTextContent(/\bplans?\b/i);
  });

  it("offers the Routines and Statistics views, on Routines first", async () => {
    renderPlans();
    const tabs = await screen.findByRole("navigation", { name: "Routines" });

    expect(
      within(tabs)
        .getAllByRole("link")
        .map((link) => [
          link.textContent,
          link.getAttribute("href"),
          link.getAttribute("aria-current"),
        ]),
    ).toEqual([
      ["Routines", "/routines", "page"],
      ["Statistics", "/routines?view=statistics", null],
    ]);
  });

  it("says so, with a retry, when the routines cannot be loaded", async () => {
    api.plans.failingRoutes = ["GET /plans"];
    renderPlans();

    expect(
      await screen.findByText("Couldn't load the routines"),
    ).toBeInTheDocument();
    api.plans.failingRoutes = [];
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText(NO_PLAN_YET)).toBeInTheDocument();
  });
});

describe("the Routines page, with routines", () => {
  beforeEach(() => {
    api.plans.plans = [
      vacuumPlan(),
      sheetsPlan(),
      gymPlan(),
      longRunPlan(),
      readingGoalPlan(),
      stretchingPlan(),
      archivedPlan(),
    ];
  });

  it("groups the routines by category with their number, Other last", async () => {
    renderPlans();
    await row("Vacuum");

    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["Home2", "Gym1", "Running1", "Reading1", "Other1", "Archived"]);
    expect(
      screen.getByText("6 active routines · 2 due today"),
    ).toBeInTheDocument();
  });

  it("shows the rule, the next occurrence, the streak and the last occurrences of a routine on fixed days", async () => {
    renderPlans();
    const vacuum = await row("Vacuum");

    expect(
      within(vacuum).getByRole("heading", { level: 3, name: "Vacuum" }),
    ).toBeInTheDocument();
    expect(within(vacuum).getByText("Every Wednesday")).toBeInTheDocument();
    expect(within(vacuum).getByText("Today")).toBeInTheDocument();
    expect(within(vacuum).getByText("3 in a row")).toBeInTheDocument();
    expect(within(vacuum).queryByRole("progressbar")).toBeNull();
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

  it("shows the period of a frequency with its progress, and offers Done, another day and Decline but no postponement", async () => {
    renderPlans();
    const sheets = await row("Change the sheets");
    const stretching = await row("Stretching");

    expect(
      within(sheets).getByText("1 time every 2 weeks"),
    ).toBeInTheDocument();
    expect(
      within(sheets).getByRole("progressbar", {
        name: "Progress of Change the sheets",
      }),
    ).toHaveAttribute("aria-valuetext", "Until Sun 22 Nov: 0 of 1 time");
    expect(within(stretching).getByText("3 times a week")).toBeInTheDocument();
    expect(
      within(stretching).getByRole("progressbar", {
        name: "Progress of Stretching",
      }),
    ).toHaveAttribute("aria-valuetext", "This week: 1 of 3 times");
    expect(
      within(stretching)
        .getAllByRole("button")
        .map(
          (button) => button.getAttribute("aria-label") ?? button.textContent,
        ),
    ).toEqual([
      "Done",
      "Mark Stretching as done on another day",
      "Decline Stretching",
      "Edit Stretching",
    ]);
    expect(
      within(sheets).queryByRole("button", {
        name: "Postpone Change the sheets",
      }),
    ).toBeNull();
  });

  it("shows the progress of a period counted in an amount", async () => {
    renderPlans();
    const reading = await row("Weekly reading");

    expect(within(reading).getByText("100 pages a week")).toBeInTheDocument();
    expect(
      within(reading).getByRole("progressbar", {
        name: "Progress of Weekly reading",
      }),
    ).toHaveAttribute("aria-valuetext", "This week: 40 of 100 pages · 40 %");
  });

  it("marks an occurrence as done today, with no other day for a fixed day", async () => {
    renderPlans();
    const vacuum = await row("Vacuum");

    expect(
      within(vacuum).queryByRole("button", {
        name: "Mark Vacuum as done on another day",
      }),
    ).toBeNull();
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

  it("marks a time of a frequency as done today, and its period moves on to the next time", async () => {
    renderPlans();
    const stretching = await row("Stretching");

    fireEvent.click(within(stretching).getByRole("button", { name: "Done" }));

    expect(
      await within(stretching).findByText("This week: 2 of 3 times"),
    ).toBeInTheDocument();
    expect(api.plans.requestsOf("PUT")).toEqual([
      {
        method: "PUT",
        path: "/plans/7/occurrences/2026-11-17",
        body: { action: "done", doneOn: PLANS_TODAY },
      },
    ]);
    expect(
      within(stretching).getByRole("button", { name: "Done" }),
    ).toBeEnabled();
  });

  it("marks a time of a frequency as done on another day, within its period up to today", async () => {
    renderPlans();
    const stretching = await row("Stretching");

    fireEvent.click(
      within(stretching).getByRole("button", {
        name: "Mark Stretching as done on another day",
      }),
    );
    const day = within(stretching).getByLabelText("Done on");
    expect(day).toHaveValue(PLANS_TODAY);
    expect(day).toHaveAttribute("min", WEEK_START);
    expect(day).toHaveAttribute("max", PLANS_TODAY);
    type(day, "2026-11-16");
    fireEvent.click(
      within(stretching).getByRole("button", { name: "Mark done" }),
    );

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

  it("postpones an occurrence to the next day by default, up to the eve of its next fixed day", async () => {
    renderPlans();
    const vacuum = await row("Vacuum");

    fireEvent.click(
      within(vacuum).getByRole("button", { name: "Postpone Vacuum" }),
    );
    const day = within(vacuum).getByLabelText("Postpone to");
    expect(day).toHaveValue("2026-11-19");
    expect(day).toHaveAttribute("max", "2026-11-24");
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

  it("starts the gym routine of a routine due today", async () => {
    renderPlans();
    const gym = await row("Home routine");

    expect(
      within(gym).getByText(
        "Every Monday, Wednesday and Friday at 18:30–19:30 · Home routine",
      ),
    ).toBeInTheDocument();
    expect(within(gym).getByText("Today · 18:30–19:30")).toBeInTheDocument();
    fireEvent.click(within(gym).getByRole("button", { name: "Start" }));

    expect(started).toEqual([4]);
  });

  it("does not offer Done ahead of a fixed day: the occurrence is postponed to today, then done", async () => {
    renderPlans();
    const run = await row("Long run");

    expect(
      within(run).getByText("Every Sunday · 8 km or more"),
    ).toBeInTheDocument();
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

describe("the routine panel", () => {
  it("opens on fixed days, with no day chosen, no sentence and no date yet", async () => {
    renderPlans();
    const panel = await openNewPlan();

    expect(
      within(within(panel).getByRole("radiogroup", { name: "When" }))
        .getAllByRole("radio")
        .map((radio) => [
          radio.textContent,
          radio.getAttribute("aria-checked"),
        ]),
    ).toEqual([
      ["On fixed days", "true"],
      ["A number of times", "false"],
    ]);
    expect(sentence(panel)).toBeEmptyDOMElement();
    expect(sentence(panel)).not.toBeVisible();
    expect(panel).not.toHaveTextContent(WEEKDAY_NEEDED);
    expect(
      within(panel).queryByRole("region", { name: NEXT_DATES }),
    ).toBeNull();
    expect(api.plans.previews).toEqual([]);
  });

  it("asks for a day once a save was tried without one", async () => {
    renderPlans();
    const panel = await openNewPlan();
    type(within(panel).getByLabelText("Name"), "Walk");

    expect(panel).not.toHaveTextContent(WEEKDAY_NEEDED);

    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(sentence(panel)).toHaveTextContent(WEEKDAY_NEEDED);
    expect(sentence(panel)).toBeVisible();
    expect(within(panel).getByRole("status")).toHaveTextContent(WEEKDAY_NEEDED);
    expect(api.plans.requestsOf("POST")).toEqual([]);
  });

  it("asks for a day once the last chosen day was removed", async () => {
    renderPlans();
    const panel = await openNewPlan();
    const days = within(panel).getByRole("group", { name: "Days" });

    fireEvent.click(within(days).getByRole("button", { name: "Monday" }));
    expect(panel).not.toHaveTextContent(WEEKDAY_NEEDED);

    fireEvent.click(within(days).getByRole("button", { name: "Monday" }));

    expect(sentence(panel)).toHaveTextContent(WEEKDAY_NEEDED);
    expect(sentence(panel)).toBeVisible();
  });

  it("creates a home task from a preset, with its sentence read back and its next five periods", async () => {
    renderPlans();
    const panel = await openNewPlan();

    fireEvent.click(
      await within(panel).findByRole("button", { name: "Vacuum" }),
    );

    expect(within(panel).getByLabelText("Name")).toHaveValue("Vacuum");
    expect(
      within(panel).getByRole("radio", { name: "A number of times" }),
    ).toBeChecked();
    expect(sentence(panel)).toHaveTextContent("Vacuum, 1 time every 2 weeks");
    await waitFor(() => {
      expect(nextLines(panel, NEXT_PERIODS)).toEqual([
        "16 – 29 Nov 2026: 1 time",
        "30 Nov – 13 Dec 2026: 1 time",
        "14 – 27 Dec 2026: 1 time",
        "28 Dec 2026 – 10 Jan 2027: 1 time",
        "11 – 24 Jan 2027: 1 time",
      ]);
    });
    expect(api.plans.requestsOf("POST")).toEqual([]);
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(await row("Vacuum")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.plans.requestsOf("POST")[0]?.body).toEqual({
      category: "home",
      name: "Vacuum",
      link: null,
      rhythm: {
        kind: "frequency",
        period: "week",
        everyWeeks: 2,
        unit: "times",
        amount: 1,
      },
      targetKm: null,
      startsOn: null,
    });
  });

  it("offers the four home presets and the six categories", async () => {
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
      within(within(panel).getByRole("radiogroup", { name: "Counts as" }))
        .getAllByRole("radio")
        .map((radio) => radio.textContent),
    ).toEqual(["Home", "Gym", "Running", "Reading", "Series", "Other"]);
  });

  it("does not save a routine that is not complete, and says what is missing", async () => {
    renderPlans();
    const panel = await openNewPlan();

    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));
    expect(within(panel).getByRole("status")).toHaveTextContent(NAME_NEEDED);
    type(within(panel).getByLabelText("Name"), "Water the plants");
    expect(within(panel).getByRole("status")).toHaveTextContent(WEEKDAY_NEEDED);

    expect(api.plans.requestsOf("POST")).toEqual([]);
  });

  it("creates a timed routine on fixed days, linked to a gym routine, after showing its next five dates", async () => {
    const routine = api.gym.addRoutine({
      name: "Core",
      exercises: [
        { exerciseId: PUSH_UP.id, sets: 3, reps: 8 },
        { exerciseId: CRUNCH.id, sets: 3, reps: 10 },
      ],
    });
    renderPlans();
    const panel = await openNewPlan();

    choose(panel, "Counts as", "Gym");
    type(within(panel).getByLabelText("Name"), "Core evening");
    const days = within(panel).getByRole("group", { name: "Days" });
    fireEvent.click(within(days).getByRole("button", { name: "Friday" }));
    fireEvent.click(within(days).getByRole("button", { name: "Monday" }));
    expect(
      within(days).getByRole("button", { name: "Monday" }),
    ).toHaveAttribute("aria-pressed", "true");
    type(within(panel).getByLabelText("At"), "18:30");
    type(within(panel).getByLabelText("To"), "19:30");
    await within(panel).findByRole("option", { name: "Core" });
    type(within(panel).getByLabelText("Gym routine"), String(routine.id));

    expect(sentence(panel)).toHaveTextContent(
      "Core evening, every Monday and Friday at 18:30–19:30",
    );
    await waitFor(() => {
      expect(nextLines(panel, NEXT_DATES)).toEqual([
        "Fri 20 Nov 2026",
        "Mon 23 Nov 2026",
        "Fri 27 Nov 2026",
        "Mon 30 Nov 2026",
        "Fri 4 Dec 2026",
      ]);
    });
    expect(api.plans.requestsOf("POST")).toEqual([]);
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.plans.requestsOf("POST")[0]?.body).toEqual({
        category: "gym",
        name: "Core evening",
        link: { kind: "routine", id: routine.id },
        rhythm: {
          kind: "weekdays",
          weekdays: [1, 5],
          everyWeeks: 1,
          startTime: "18:30",
          endTime: "19:30",
          endsOn: null,
        },
        targetKm: null,
        startsOn: null,
      });
    });
  });

  it("repeats fixed days every N weeks until a last day, and shows only the dates that are left", async () => {
    renderPlans();
    const panel = await openNewPlan();

    type(within(panel).getByLabelText("Name"), "Deep clean");
    fireEvent.click(within(panel).getByRole("button", { name: "Saturday" }));
    type(within(panel).getByLabelText("Repeats"), "2");
    type(within(panel).getByLabelText("Last day"), "2026-12-31");

    expect(sentence(panel)).toHaveTextContent(
      "Deep clean, every 2 weeks on Saturday, until Thu 31 Dec",
    );
    await waitFor(() => {
      expect(nextLines(panel, NEXT_DATES)).toEqual([
        "Sat 21 Nov 2026",
        "Sat 5 Dec 2026",
        "Sat 19 Dec 2026",
      ]);
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.plans.requestsOf("POST")[0]?.body).toMatchObject({
        rhythm: {
          kind: "weekdays",
          weekdays: [6],
          everyWeeks: 2,
          endsOn: "2026-12-31",
        },
      });
    });
  });

  it("says so when no date is left before the last day", async () => {
    renderPlans();
    const panel = await openNewPlan();

    fireEvent.click(within(panel).getByRole("button", { name: "Saturday" }));
    type(within(panel).getByLabelText("Last day"), PLANS_TODAY);

    expect(
      await within(panel).findByRole("region", { name: NEXT_DATES }),
    ).toHaveTextContent(NO_DATE_LEFT);
  });

  it("chooses every day at once, and no day again", async () => {
    renderPlans();
    const panel = await openNewPlan();
    type(within(panel).getByLabelText("Name"), "Walk");

    fireEvent.click(within(panel).getByRole("button", { name: EVERY_DAY }));

    expect(sentence(panel)).toHaveTextContent("Walk, every day");
    expect(
      within(within(panel).getByRole("group", { name: "Days" }))
        .getAllByRole("button")
        .map((day) => day.getAttribute("aria-pressed")),
    ).toEqual(["true", "true", "true", "true", "true", "true", "true"]);
    fireEvent.click(within(panel).getByRole("button", { name: NO_DAY }));
    expect(sentence(panel)).toHaveTextContent(WEEKDAY_NEEDED);
  });

  it("creates a routine a number of times a week, in the category Other", async () => {
    renderPlans();
    const panel = await openNewPlan();

    type(within(panel).getByLabelText("Name"), "Stretching");
    choose(panel, "When", "A number of times");
    choose(panel, "Counts as", "Other");
    expect(sentence(panel)).toHaveTextContent("Stretching, 3 times a week");
    type(within(panel).getByLabelText("How many"), "2");

    expect(sentence(panel)).toHaveTextContent("Stretching, 2 times a week");
    await waitFor(() => {
      expect(nextLines(panel, NEXT_PERIODS)).toEqual([
        "16 – 22 Nov 2026: 2 times",
        "23 – 29 Nov 2026: 2 times",
        "30 Nov – 6 Dec 2026: 2 times",
        "7 – 13 Dec 2026: 2 times",
        "14 – 20 Dec 2026: 2 times",
      ]);
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    const added = await row("Stretching");
    expect(
      within(added).getByText("This week: 0 of 2 times"),
    ).toBeInTheDocument();
    expect(api.plans.requestsOf("POST")[0]?.body).toEqual({
      category: "other",
      name: "Stretching",
      link: null,
      rhythm: {
        kind: "frequency",
        period: "week",
        everyWeeks: 1,
        unit: "times",
        amount: 2,
      },
      targetKm: null,
      startsOn: null,
    });
  });

  it("refuses more times than the period has days", async () => {
    renderPlans();
    const panel = await openNewPlan();

    type(within(panel).getByLabelText("Name"), "Stretching");
    choose(panel, "When", "A number of times");
    type(within(panel).getByLabelText("How many"), "8");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(within(panel).getByRole("status")).toHaveTextContent(
      timesRefused(7),
    );
    expect(sentence(panel)).toHaveTextContent(timesRefused(7));
    type(within(panel).getByLabelText("Period"), "2");
    expect(sentence(panel)).toHaveTextContent(
      "Stretching, 8 times every 2 weeks",
    );
    expect(api.plans.requestsOf("POST")).toEqual([]);
  });

  it("counts a reading routine in times, pages or books", async () => {
    renderPlans();
    const panel = await openNewPlan();

    choose(panel, "Counts as", "Reading");
    choose(panel, "When", "A number of times");
    type(within(panel).getByLabelText("Name"), "Weekly reading");
    expect(
      within(within(panel).getByRole("radiogroup", { name: "Counted in" }))
        .getAllByRole("radio")
        .map((radio) => radio.textContent),
    ).toEqual(["times", "pages", "books"]);
    choose(panel, "Counted in", "pages");
    type(within(panel).getByLabelText("How many"), "100");

    expect(sentence(panel)).toHaveTextContent(
      "Weekly reading, 100 pages a week",
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.plans.requestsOf("POST")[0]?.body).toMatchObject({
        category: "reading",
        rhythm: {
          kind: "frequency",
          period: "week",
          everyWeeks: 1,
          unit: "pages",
          amount: 100,
        },
      });
    });
  });

  it("creates a run with a minimum distance, once a month", async () => {
    renderPlans();
    const panel = await openNewPlan();

    choose(panel, "Counts as", "Running");
    type(within(panel).getByLabelText("Name"), "Monthly long run");
    choose(panel, "When", "A number of times");
    type(within(panel).getByLabelText("How many"), "1");
    type(within(panel).getByLabelText("Period"), "month");
    type(within(panel).getByLabelText("Distance, at least"), "15");

    expect(sentence(panel)).toHaveTextContent(
      "Monthly long run, 1 time a month",
    );
    await waitFor(() => {
      expect(nextLines(panel, NEXT_PERIODS)[0]).toBe("1 – 30 Nov 2026: 1 time");
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.plans.requestsOf("POST")[0]?.body).toMatchObject({
        category: "running",
        rhythm: {
          kind: "frequency",
          period: "month",
          everyWeeks: 1,
          unit: "times",
          amount: 1,
        },
        targetKm: 15,
      });
    });
  });

  it("keeps the panel and says so when the routine cannot be saved", async () => {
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

  it("edits a routine from its row, without the presets or the category, and previews it as that routine", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPlans();
    const panel = await openEdit("Vacuum");

    expect(within(panel).getByLabelText("Name")).toHaveValue("Vacuum");
    expect(sentence(panel)).toHaveTextContent("Vacuum, every Wednesday");
    expect(
      within(panel).queryByRole("radiogroup", { name: "Counts as" }),
    ).toBeNull();
    expect(within(panel).queryByText("Or start from a home task")).toBeNull();
    type(within(panel).getByLabelText("Name"), "Vacuum the flat");
    fireEvent.click(within(panel).getByRole("button", { name: "Saturday" }));
    await waitFor(() => {
      expect(nextLines(panel, NEXT_DATES).slice(0, 2)).toEqual([
        "Wed 18 Nov 2026",
        "Sat 21 Nov 2026",
      ]);
    });
    expect(api.plans.previews.at(-1)).toMatchObject({
      planId: 1,
      rhythm: { kind: "weekdays", weekdays: [3, 6] },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    expect(await row("Vacuum the flat")).toBeInTheDocument();
    expect(api.plans.requestsOf("PUT")[0]).toMatchObject({
      path: "/plans/1",
      body: {
        category: "home",
        name: "Vacuum the flat",
        link: null,
        rhythm: {
          kind: "weekdays",
          weekdays: [3, 6],
          everyWeeks: 1,
          startTime: null,
          endTime: null,
          endsOn: null,
        },
        targetKm: null,
      },
    });
  });

  it("turns a routine on fixed days into a number of times", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPlans();
    const panel = await openEdit("Vacuum");

    choose(panel, "When", "A number of times");
    type(within(panel).getByLabelText("How many"), "1");
    expect(sentence(panel)).toHaveTextContent("Vacuum, 1 time a week");
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    const changed = await row("Vacuum");
    expect(
      await within(changed).findByText("This week: 0 of 1 time"),
    ).toBeInTheDocument();
    expect(api.plans.requestsOf("PUT")[0]?.body).toMatchObject({
      rhythm: {
        kind: "frequency",
        period: "week",
        everyWeeks: 1,
        unit: "times",
        amount: 1,
      },
    });
  });

  it("pauses a routine, then resumes it", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPlans();

    fireEvent.click(
      within(await openEdit("Vacuum")).getByRole("button", {
        name: "Pause routine",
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
        name: "Resume routine",
      }),
    );
    await waitFor(() => {
      expect(
        api.plans.requestsOf("PUT").map((request) => request.body),
      ).toEqual([{ status: "paused" }, { status: "active" }]);
    });
  });

  it("deletes a routine after saying what happens to its past occurrences, and restores it from Archived", async () => {
    api.plans.plans = [vacuumPlan()];
    renderPlans();
    const panel = await openEdit("Vacuum");

    fireEvent.click(
      within(panel).getByRole("button", { name: "Delete routine" }),
    );
    const question = within(panel).getByRole("group", {
      name: DELETE_QUESTION,
    });
    expect(DELETE_QUESTION).toMatch(/What it already counted stays/);
    expect(api.plans.requestsOf("PUT")).toEqual([]);
    fireEvent.click(within(question).getByRole("button", { name: "Delete" }));

    const archived = await screen.findByRole("region", { name: "Archived" });
    expect(screen.queryByRole("listitem", { name: "Vacuum" })).toBeNull();
    expect(await screen.findByText(NO_PLAN_YET)).toBeInTheDocument();
    expect(
      within(archived).getByText("Every Wednesday · deleted on Wed 18 Nov"),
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

  it("shows the rates, the charts, the periods counted in an amount and one row per routine", async () => {
    api.plans.statistics = planStatistics();
    renderPlans("statistics");

    const kpis = await screen.findByLabelText("Routines kept");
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
    await screen.findByLabelText("Routines kept");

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
