import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { renderToday, weekRecap } from "../../../test/render-today";
import {
  PLANS_TODAY,
  gymPlan,
  longRunPlan,
  overdueSheetsPlan,
  planOccurrence,
  readingGoalPlan,
  vacuumPlan,
} from "../plans/plan-samples";
import {
  DAY_PLANS_TITLE,
  NOTHING_PLANNED_THAT_DAY,
  NOTHING_PLANNED_TODAY,
  TODAY_PLANS_TITLE,
  nothingPlannedLine,
} from "./TodayPlans";

let api: FakeApi;

function plansSection(name = TODAY_PLANS_TITLE): Promise<HTMLElement> {
  return screen.findByRole("region", { name });
}

function tile(section: HTMLElement, title: string): HTMLElement {
  const found = within(section)
    .getAllByRole("article")
    .find((article) => within(article).queryByRole("heading", { name: title }));
  if (found === undefined) {
    throw new Error(`No plan tile is titled ${title}`);
  }
  return found;
}

beforeEach(() => {
  api = new FakeApi(PLANS_TODAY);
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the plans of Today", () => {
  it("stay away while there is no plan at all", async () => {
    renderToday();
    await screen.findByRole("region", { name: "This week" });
    await waitFor(() => {
      expect(
        api.plans.requestsOf("GET").map((request) => request.path),
      ).toContain("/plans/day");
    });

    expect(
      screen.queryByRole("region", { name: TODAY_PLANS_TITLE }),
    ).toBeNull();
  });

  it("come between the day and the week, with what is due today and what is overdue", async () => {
    api.plans.plans = [
      vacuumPlan(),
      overdueSheetsPlan(),
      gymPlan(),
      longRunPlan(),
    ];
    renderToday();
    const section = await plansSection();

    expect(
      within(section)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Vacuum", "Change the sheets", "Home routine"]);
    expect(
      section.compareDocumentPosition(weekRecap()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen
        .getByRole("region", { name: "Milestone and records" })
        .compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("show the time, the state and the last day of the window of each occurrence", async () => {
    api.plans.plans = [vacuumPlan(), gymPlan()];
    renderToday();
    const section = await plansSection();
    const vacuum = tile(section, "Vacuum");
    const gym = tile(section, "Home routine");

    expect(within(vacuum).getByText("Any time of the day")).toBeInTheDocument();
    expect(
      within(vacuum).getByText("By Fri 20 Nov at the latest"),
    ).toBeInTheDocument();
    expect(
      within(vacuum).getByRole("img", { name: "Planned" }),
    ).toBeInTheDocument();
    expect(vacuum).toHaveAttribute("data-tone", "home");
    expect(within(gym).getByText("18:30–19:30")).toBeInTheDocument();
    expect(gym).toHaveAttribute("data-tone", "gym");
  });

  it("flag an overdue occurrence", async () => {
    api.plans.plans = [overdueSheetsPlan()];
    renderToday();
    const sheets = tile(await plansSection(), "Change the sheets");

    expect(within(sheets).getByText("Due since 2 days")).toBeInTheDocument();
    expect(sheets).toHaveAttribute("data-flagged", "true");
  });

  it("mark an occurrence as done, then undo it", async () => {
    api.plans.plans = [vacuumPlan()];
    renderToday();
    const section = await plansSection();

    fireEvent.click(
      within(tile(section, "Vacuum")).getByRole("button", { name: "Done" }),
    );

    expect(
      await within(section).findByRole("img", { name: "Done on Wed 18 Nov" }),
    ).toBeInTheDocument();
    expect(tile(section, "Vacuum")).toHaveAttribute("data-state", "done");
    fireEvent.click(
      within(tile(section, "Vacuum")).getByRole("button", {
        name: "Undo for Vacuum",
      }),
    );

    expect(
      await within(section).findByRole("img", { name: "Planned" }),
    ).toBeInTheDocument();
    expect(
      api.plans
        .requestsOf("PUT")
        .map((request) => (request.body as { action: string }).action),
    ).toEqual(["done", "reset"]);
  });

  it("decline an occurrence, which stays on the day as declined", async () => {
    api.plans.plans = [vacuumPlan()];
    renderToday();
    const section = await plansSection();

    fireEvent.click(
      within(tile(section, "Vacuum")).getByRole("button", {
        name: "Decline Vacuum",
      }),
    );

    expect(
      await within(section).findByRole("img", { name: "Declined" }),
    ).toBeInTheDocument();
    expect(tile(section, "Vacuum")).toHaveAttribute("data-state", "declined");
  });

  it("postpone an occurrence, which leaves today for its new day", async () => {
    api.plans.plans = [vacuumPlan()];
    renderToday();
    const section = await plansSection();
    const vacuum = tile(section, "Vacuum");

    fireEvent.click(
      within(vacuum).getByRole("button", { name: "Postpone Vacuum" }),
    );
    fireEvent.click(within(vacuum).getByRole("button", { name: "Move" }));

    expect(
      await within(section).findByText(
        `${NOTHING_PLANNED_TODAY} · next: Vacuum on Thu 19 Nov`,
      ),
    ).toBeInTheDocument();
    expect(within(section).queryByRole("article")).toBeNull();
  });

  it("show a postponed, a missed and a reached period goal with their marks", async () => {
    api.plans.plans = [vacuumPlan({ next: null })];
    api.plans.settled = [
      planOccurrence({
        planId: 1,
        title: "Clean",
        dueOn: "2026-11-16",
        plannedOn: PLANS_TODAY,
        state: "postponed",
        postponedFrom: "2026-11-16",
      }),
      planOccurrence({
        planId: 1,
        title: "Water the plants",
        dueOn: "2026-11-17",
        shownOn: PLANS_TODAY,
        state: "missed",
        actions: ["done"],
      }),
      {
        ...(readingGoalPlan().current ?? planOccurrence()),
        shownOn: PLANS_TODAY,
        state: "done",
        doneOn: PLANS_TODAY,
        actions: [],
        goal: {
          period: "week",
          unit: "pages",
          target: 100,
          amount: 120,
          percent: 120,
        },
      },
    ];
    renderToday();
    const section = await plansSection();

    expect(
      within(tile(section, "Clean")).getByRole("img", {
        name: "Postponed from Mon 16 Nov",
      }),
    ).toBeInTheDocument();
    expect(tile(section, "Water the plants")).toHaveAttribute(
      "data-flagged",
      "true",
    );
    expect(
      within(tile(section, "Water the plants")).getByRole("img", {
        name: "Missed",
      }),
    ).toBeInTheDocument();
    expect(
      within(tile(section, "Weekly reading")).getByText(
        "120 of 100 pages · 120 %",
      ),
    ).toBeInTheDocument();
  });

  it("start the routine of a gym plan and lead to all the plans", async () => {
    const started: number[] = [];
    const opened = vi.fn();
    api.plans.plans = [gymPlan()];
    renderToday({
      onStartRoutine: (routineId) => started.push(routineId),
      onOpenPlans: opened,
    });
    const section = await plansSection();

    fireEvent.click(
      within(tile(section, "Home routine")).getByRole("button", {
        name: "Start",
      }),
    );
    fireEvent.click(within(section).getByRole("button", { name: "All plans" }));

    expect(started).toEqual([4]);
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it("say that nothing is planned today, with what comes next", async () => {
    api.plans.plans = [longRunPlan()];
    renderToday();
    const section = await plansSection();

    expect(
      within(section).getByText(
        `${NOTHING_PLANNED_TODAY} · next: Long run on Sun 22 Nov`,
      ),
    ).toBeInTheDocument();
  });

  it("show the plans of another day under another title", async () => {
    api.plans.plans = [vacuumPlan()];
    renderToday();
    await plansSection();

    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));

    const earlier = await plansSection(DAY_PLANS_TITLE);
    expect(
      within(earlier).getByText(NOTHING_PLANNED_THAT_DAY),
    ).toBeInTheDocument();
  });
});

describe("the line of a day with nothing planned", () => {
  const day = {
    date: PLANS_TODAY,
    today: PLANS_TODAY,
    hasPlans: true,
    items: [],
    next: null,
  };

  it("names the next occurrence today, and nothing for another day", () => {
    expect(nothingPlannedLine(day)).toBe(NOTHING_PLANNED_TODAY);
    expect(
      nothingPlannedLine({
        ...day,
        next: planOccurrence({ title: "Vacuum", dueOn: "2026-11-21" }),
      }),
    ).toBe(`${NOTHING_PLANNED_TODAY} · next: Vacuum on Sat 21 Nov`);
    expect(nothingPlannedLine({ ...day, date: "2026-11-17" })).toBe(
      NOTHING_PLANNED_THAT_DAY,
    );
  });
});
