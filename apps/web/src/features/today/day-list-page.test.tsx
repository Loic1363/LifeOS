import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { garminNight, garminRun } from "../../../test/fake-garmin-api";
import {
  dayGroup,
  dayGroupLines,
  dayLine,
  findDayList,
  kpi,
  renderToday,
  weekRecap,
} from "../../../test/render-today";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { addDays } from "../../data";
import {
  PLANS_TODAY,
  gymPlan,
  longRunPlan,
  planOccurrence,
  planPeriod,
  readingGoalPlan,
  sheetsPlan,
  stretchingPlan,
  vacuumPlan,
} from "../plans/plan-samples";

const TODAY = PLANS_TODAY;
const YESTERDAY = "2026-11-17";
const SETS = [
  { exerciseId: 1, reps: 12 },
  { exerciseId: 1, reps: 10 },
  { exerciseId: 1, reps: 8 },
];

let api: FakeApi;

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function logEverything(): void {
  api.setDay(TODAY, {
    weightKg: 82.1,
    drinks: [
      { type: "water", quantity: 6 },
      { type: "coffee", quantity: 2 },
      { type: "beer", quantity: 3 },
    ],
    outings: [
      {
        description: "Museum of fine arts",
        start: "10:45",
        end: "12:45",
        people: ["Ines"],
      },
    ],
    mood: 4,
    energy: 2,
  });
}

async function shownGroup(title: string): Promise<HTMLElement> {
  const day = await findDayList();
  return within(day).findByRole("region", { name: title });
}

function lineIn(group: string, name: string): HTMLElement {
  return within(dayGroup(group)).getByRole("listitem", { name });
}

function panelSection(name: string): HTMLElement {
  return within(screen.getByRole("dialog", { name: "Log day" })).getByRole(
    "region",
    { name },
  );
}

describe("the list of Today", () => {
  it("replaces the plans card and the day tiles, after the week, under the Day heading", async () => {
    api.plans.plans = [vacuumPlan()];
    renderToday();
    const day = await findDayList();

    expect(
      within(day).getByRole("heading", { level: 2, name: "Day" }),
    ).toBeInTheDocument();
    expect(
      weekRecap().compareDocumentPosition(day) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Today's plans" })).toBeNull();
    expect(screen.queryByRole("list", { name: "Day tiles" })).toBeNull();
    expect(within(day).queryAllByRole("article")).toEqual([]);
  });

  it("asks for the weight, the drinks and the mood on an empty day, watches the gym week, and has no Done group", async () => {
    renderToday();
    const day = await findDayList();
    await within(day).findByRole("region", { name: "To watch" });

    expect(
      within(day)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["To do today3", "To watch1"]);
    expect(dayGroupLines("To do today")).toEqual([
      "Weight",
      "Drinks",
      "Mood and energy",
    ]);
    expect(dayLine("Weight")).toHaveTextContent("WeightBodyNot loggedLog");
    expect(dayGroupLines("To watch")).toEqual(["Gym this week"]);
    expect(within(day).queryByRole("region", { name: "Done" })).toBeNull();
  });

  it("moves what is logged to Done, each with its value and its context, and no longer asks for it", async () => {
    logEverything();
    api.gym.addWorkout({ sets: SETS });
    renderToday();
    await shownGroup("Done");

    await waitFor(() => {
      expect(dayGroupLines("Done")).toEqual([
        "Drinks",
        "Outing",
        "Workout",
        "Mood and energy",
      ]);
    });
    expect(dayLine("Drinks")).toHaveTextContent(
      "DrinksDrinks3 beers · 1.5 LWater 1.5 L · coffee 2 cups",
    );
    expect(dayLine("Outing")).toHaveTextContent(
      "OutingSocialMuseum of fine arts10:45 to 12:45 · with Ines",
    );
    expect(dayLine("Mood and energy")).toHaveTextContent(
      "Mood and energyDayMood 4/5 · Energy 2/5",
    );
    expect(
      within(await findDayList()).queryByRole("region", {
        name: "To do today",
      }),
    ).toBeNull();
  });

  it.each([
    ["Log weight", "Weight", "Body"],
    ["Log drinks", "Drinks", "Drinks"],
    ["Log mood and energy", "Mood and energy", "How do you feel?"],
  ])(
    "opens the entry panel at its section from %s",
    async (button, line, section) => {
      renderToday();
      await findDayList();

      fireEvent.click(
        within(dayLine(line)).getByRole("button", { name: button }),
      );

      expect(panelSection(section)).toContainElement(
        document.activeElement as HTMLElement,
      );
    },
  );

  it.each([
    ["Edit drinks", "Drinks", "Drinks"],
    ["Edit outings", "Outing", "Outings"],
    ["Edit workouts", "Workout", "Gym"],
    ["Edit mood and energy", "Mood and energy", "How do you feel?"],
  ])(
    "opens the entry panel at its section from %s",
    async (button, line, section) => {
      logEverything();
      api.gym.addWorkout({ sets: SETS });
      renderToday();
      await shownGroup("Done");
      await waitFor(() => {
        expect(dayGroupLines("Done")).toContain("Workout");
      });

      fireEvent.click(
        within(dayLine(line)).getByRole("button", { name: button }),
      );

      await waitFor(() => {
        expect(panelSection(section)).toContainElement(
          document.activeElement as HTMLElement,
        );
      });
    },
  );

  it("keeps Log day at the top, which opens the panel on the body", async () => {
    renderToday();
    await findDayList();

    fireEvent.click(screen.getByRole("button", { name: "Log day" }));

    expect(panelSection("Body")).toContainElement(
      document.activeElement as HTMLElement,
    );
  });
});

describe("the routines in the list of Today", () => {
  it("lists what is due today, then the next routine with All routines, and watches the frequencies", async () => {
    const onOpenPlans = vi.fn();
    api.plans.plans = [
      vacuumPlan(),
      stretchingPlan(),
      gymPlan(),
      longRunPlan(),
    ];
    renderToday({ onOpenPlans });
    await shownGroup("To do today");

    await waitFor(() => {
      expect(dayGroupLines("To do today")).toEqual([
        "Vacuum",
        "Home routine",
        "Weight",
        "Drinks",
        "Mood and energy",
        "Next: Long run",
      ]);
    });
    expect(
      within(dayGroup("To do today")).getByRole("heading", { level: 3 }),
    ).toHaveTextContent("To do today5");
    expect(dayLine("Vacuum")).toHaveTextContent(
      "VacuumHomeAny time of the day",
    );
    expect(dayGroupLines("To watch")).toEqual(["Gym this week", "Stretching"]);
    expect(dayLine("Stretching")).toHaveTextContent(
      "StretchingOther2 times to go1 of 3 times · ends Sun 22 Nov",
    );
    expect(dayLine("Next: Long run")).toHaveTextContent(
      "Next: Long runActivitySun 22 Nov, 8 km or more",
    );

    fireEvent.click(
      within(dayLine("Next: Long run")).getByRole("button", {
        name: "All routines",
      }),
    );
    expect(onOpenPlans).toHaveBeenCalledTimes(1);
  });

  it("marks a routine done from its line, which moves to Done, then undoes it", async () => {
    api.plans.plans = [vacuumPlan()];
    renderToday();
    await shownGroup("To do today");
    await waitFor(() => {
      expect(dayGroupLines("To do today")).toContain("Vacuum");
    });

    fireEvent.click(
      within(dayLine("Vacuum")).getByRole("button", { name: "Done" }),
    );

    await waitFor(() => {
      expect(dayGroupLines("Done")).toEqual(["Vacuum"]);
    });
    expect(api.plans.requestsOf("PUT").at(-1)).toMatchObject({
      path: `/plans/1/occurrences/${TODAY}`,
      body: { action: "done", doneOn: TODAY },
    });
    expect(dayLine("Vacuum")).toHaveTextContent("Done on Wed 18 Nov");
    expect(dayGroupLines("To do today")).not.toContain("Vacuum");

    fireEvent.click(
      within(dayLine("Vacuum")).getByRole("button", {
        name: "Undo for Vacuum",
      }),
    );

    await waitFor(() => {
      expect(dayGroupLines("To do today")).toContain("Vacuum");
    });
    expect(api.plans.requestsOf("PUT").at(-1)?.body).toMatchObject({
      action: "reset",
    });
  });

  it("offers no other day for a routine on a fixed day", async () => {
    api.plans.plans = [vacuumPlan()];
    renderToday();
    await shownGroup("To do today");
    await waitFor(() => {
      expect(dayGroupLines("To do today")).toContain("Vacuum");
    });

    expect(
      within(dayLine("Vacuum")).queryByRole("button", {
        name: "Mark Vacuum as done on another day",
      }),
    ).toBeNull();
  });

  it("settles the next time of a frequency on today with Done, from To watch, and keeps one line for it", async () => {
    api.plans.plans = [stretchingPlan()];
    renderToday();
    await shownGroup("To watch");
    await waitFor(() => {
      expect(dayGroupLines("To watch")).toContain("Stretching");
    });

    fireEvent.click(
      within(dayLine("Stretching")).getByRole("button", { name: "Done" }),
    );

    await waitFor(() => {
      expect(lineIn("To watch", "Stretching")).toHaveTextContent(
        "StretchingOther1 time to go2 of 3 times · ends Sun 22 Nov",
      );
    });
    expect(api.plans.requestsOf("PUT").at(-1)).toMatchObject({
      path: "/plans/7/occurrences/2026-11-17",
      body: { action: "done", doneOn: TODAY },
    });
    expect(
      within(await findDayList()).queryByRole("region", { name: "Done" }),
    ).toBeNull();
    expect(
      within(await findDayList()).getAllByRole("listitem", {
        name: "Stretching",
      }),
    ).toHaveLength(1);
  });

  it("shows a frequency once, under Done with its progress, when its last time reaches the target, and undoes it from there", async () => {
    api.plans.plans = [sheetsPlan()];
    renderToday();
    await shownGroup("To watch");
    await waitFor(() => {
      expect(dayGroupLines("To watch")).toContain("Change the sheets");
    });

    fireEvent.click(
      within(dayLine("Change the sheets")).getByRole("button", {
        name: "Done",
      }),
    );

    await waitFor(() => {
      expect(dayGroupLines("Done")).toEqual(["Change the sheets"]);
    });
    expect(dayLine("Change the sheets")).toHaveTextContent(
      "Change the sheetsHome1 of 1 timeGoal reachedEnds Sun 22 Nov",
    );
    expect(dayGroupLines("To watch")).toEqual(["Gym this week"]);

    fireEvent.click(
      within(dayLine("Change the sheets")).getByRole("button", {
        name: "Undo for Change the sheets",
      }),
    );

    await waitFor(() => {
      expect(dayGroupLines("To watch")).toContain("Change the sheets");
    });
    expect(
      within(await findDayList()).queryByRole("region", { name: "Done" }),
    ).toBeNull();
  });

  it("marks a time of a frequency done on another day of its period", async () => {
    api.plans.plans = [stretchingPlan()];
    renderToday();
    await shownGroup("To watch");
    await waitFor(() => {
      expect(dayGroupLines("To watch")).toContain("Stretching");
    });

    fireEvent.click(
      within(dayLine("Stretching")).getByRole("button", {
        name: "Mark Stretching as done on another day",
      }),
    );
    fireEvent.change(within(dayLine("Stretching")).getByLabelText("Done on"), {
      target: { value: "2026-11-16" },
    });
    fireEvent.click(
      within(dayLine("Stretching")).getByRole("button", { name: "Mark done" }),
    );

    await waitFor(() => {
      expect(api.plans.requestsOf("PUT").at(-1)?.body).toMatchObject({
        action: "done",
        doneOn: "2026-11-16",
      });
    });
    await waitFor(() => {
      expect(dayLine("Stretching")).toHaveTextContent("1 time to go");
    });
    expect(
      within(await findDayList()).queryByRole("region", { name: "Done" }),
    ).toBeNull();
  });

  it("declines a routine, which sits under Done with its cross and Undo", async () => {
    api.plans.plans = [vacuumPlan()];
    renderToday();
    await shownGroup("To do today");
    await waitFor(() => {
      expect(dayGroupLines("To do today")).toContain("Vacuum");
    });

    fireEvent.click(
      within(dayLine("Vacuum")).getByRole("button", { name: "Decline Vacuum" }),
    );

    await waitFor(() => {
      expect(dayGroupLines("Done")).toEqual(["Vacuum"]);
    });
    expect(
      within(dayLine("Vacuum")).getByRole("img", { name: "Declined" }),
    ).toBeInTheDocument();
    expect(
      within(dayLine("Vacuum")).getByRole("button", {
        name: "Undo for Vacuum",
      }),
    ).toBeInTheDocument();
  });

  it("declines the only time of a period, which leaves To watch for one line under Done with its cross and Undo, then undoes it", async () => {
    api.plans.plans = [sheetsPlan()];
    renderToday();
    await shownGroup("To watch");
    await waitFor(() => {
      expect(dayGroupLines("To watch")).toContain("Change the sheets");
    });
    expect(dayLine("Change the sheets")).toHaveTextContent(
      "Change the sheetsHome1 time to go0 of 1 time · ends Sun 22 Nov",
    );

    fireEvent.click(
      within(dayLine("Change the sheets")).getByRole("button", {
        name: "Decline Change the sheets",
      }),
    );

    await waitFor(() => {
      expect(dayGroupLines("Done")).toEqual(["Change the sheets"]);
    });
    expect(dayGroupLines("To watch")).toEqual(["Gym this week"]);
    expect(dayLine("Change the sheets")).toHaveTextContent(
      "Change the sheetsHome0 of 1 timeDeclined",
    );
    expect(
      within(dayGroup("Done")).getAllByRole("img", { name: "Declined" }),
    ).toHaveLength(1);

    fireEvent.click(
      within(dayGroup("Done")).getByRole("button", {
        name: "Undo for Change the sheets",
      }),
    );

    await waitFor(() => {
      expect(dayGroupLines("To watch")).toContain("Change the sheets");
    });
    expect(
      within(await findDayList()).queryByRole("region", { name: "Done" }),
    ).toBeNull();
  });

  it("postpones a routine, which leaves today and becomes the next routine", async () => {
    api.plans.plans = [vacuumPlan()];
    renderToday();
    await shownGroup("To do today");
    await waitFor(() => {
      expect(dayGroupLines("To do today")).toContain("Vacuum");
    });

    fireEvent.click(
      within(dayLine("Vacuum")).getByRole("button", {
        name: "Postpone Vacuum",
      }),
    );
    fireEvent.click(
      within(dayLine("Vacuum")).getByRole("button", { name: "Move" }),
    );

    await waitFor(() => {
      expect(dayGroupLines("To do today")).toEqual([
        "Weight",
        "Drinks",
        "Mood and energy",
        "Next: Vacuum",
      ]);
    });
    expect(api.plans.requestsOf("PUT").at(-1)?.body).toMatchObject({
      action: "postpone",
      to: "2026-11-19",
    });
    expect(dayLine("Next: Vacuum")).toHaveTextContent("TomorrowThu 19 Nov");
  });

  it("starts the gym routine of a routine from its line", async () => {
    const onStartRoutine = vi.fn();
    api.plans.plans = [gymPlan()];
    renderToday({ onStartRoutine });
    await shownGroup("To do today");
    await waitFor(() => {
      expect(dayGroupLines("To do today")).toContain("Home routine");
    });

    fireEvent.click(
      within(dayLine("Home routine")).getByRole("button", { name: "Start" }),
    );

    expect(onStartRoutine).toHaveBeenCalledWith(4);
  });

  it("watches a period counted in an amount with what is missing, and acts on it from its line", async () => {
    api.plans.plans = [readingGoalPlan()];
    renderToday();
    await shownGroup("To watch");

    await waitFor(() => {
      expect(dayGroupLines("To watch")).toEqual([
        "Gym this week",
        "Weekly reading",
      ]);
    });
    expect(dayLine("Weekly reading")).toHaveTextContent(
      "Weekly readingLearning60 pages to go40 of 100 pages · ends Sun 22 Nov",
    );
    expect(
      within(dayLine("Weekly reading")).getByRole("progressbar", {
        name: "Progress of Weekly reading",
      }),
    ).toHaveAttribute("aria-valuenow", "40");
    expect(
      within(dayLine("Gym this week")).getByRole("progressbar", {
        name: "Progress of Gym this week",
      }),
    ).toHaveAttribute("aria-valuetext", "0 of 3 sessions");

    fireEvent.click(
      within(dayLine("Weekly reading")).getByRole("button", {
        name: "Decline Weekly reading",
      }),
    );

    await waitFor(() => {
      expect(dayGroupLines("Done")).toEqual(["Weekly reading"]);
    });
    expect(dayGroupLines("To watch")).toEqual(["Gym this week"]);
  });

  it("shows a period whose amount is reached under Done with its percentage", async () => {
    const reached = planOccurrence({
      ...(readingGoalPlan().next ?? {}),
      state: "done",
      doneOn: YESTERDAY,
      resolvedBy: "automatic",
      actions: ["decline"],
      goal: {
        period: "week",
        unit: "pages",
        target: 100,
        amount: 120,
        percent: 120,
      },
    });
    api.plans.plans = [
      readingGoalPlan({
        next: null,
        period: planPeriod({
          planId: 5,
          category: "reading",
          title: "Weekly reading",
          unit: "pages",
          target: 100,
          amount: 120,
          percent: 120,
          standing: "done",
          toActOn: reached,
        }),
      }),
    ];
    renderToday();
    await shownGroup("Done");

    expect(dayLine("Weekly reading")).toHaveTextContent(
      "Weekly readingLearning120 of 100 pages120 %Done on Tue 17 Nov",
    );
  });

  it("is titled To do on another day, with the routines of that day and nothing to watch", async () => {
    api.plans.plans = [vacuumPlan(), readingGoalPlan(), stretchingPlan()];
    renderToday();
    await shownGroup("To do today");

    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));

    const day = await findDayList();
    await within(day).findByRole("region", { name: "To do" });
    await waitFor(() => {
      expect(dayGroupLines("To do")).toEqual([
        "Weight",
        "Drinks",
        "Mood and energy",
      ]);
    });
    expect(within(day).queryByRole("region", { name: "To watch" })).toBeNull();
    expect(
      within(day).queryByRole("region", { name: "To do today" }),
    ).toBeNull();
  });
});

describe("the run in the list of Today", () => {
  it("is written on the running routine done that day, with the record it set", async () => {
    const done = planOccurrence({
      planId: 4,
      category: "running",
      title: "Long run",
      targetKm: 8,
      state: "done",
      doneOn: TODAY,
      resolvedBy: "automatic",
      actions: ["decline"],
    });
    api.plans.plans = [longRunPlan()];
    api.plans.settled = [done];
    api.garmin.addActivity(
      garminRun(71, TODAY, 10_000, {
        startLocal: `${TODAY}T09:30:00`,
        durationSeconds: 3260,
      }),
    );
    api.records = {
      longestRun: { activityId: 71, date: TODAY, distanceM: 10_000 },
      bestSleep: null,
      longestStreak: null,
      lowestWeight: null,
      mostSteps: null,
      bestRunningWeek: null,
      mostGymSessions: null,
    };
    renderToday();
    await shownGroup("Done");

    await waitFor(() => {
      expect(dayLine("Long run")).toHaveTextContent(
        "Long runActivity10 km · 5:26 /kmLongest run09:30 to 10:24 · routine of 8 km or more",
      );
    });
    expect(dayGroupLines("Done")).toEqual(["Long run"]);
    expect(
      within(dayLine("Long run")).getByRole("button", {
        name: "Decline Long run",
      }),
    ).toBeInTheDocument();
  });

  it("opens Activity from its own line when no routine carries it", async () => {
    const onOpenArea = vi.fn();
    api.garmin.addActivity(garminRun(71, TODAY, 5000));
    renderToday({ onOpenArea });
    await shownGroup("Done");

    fireEvent.click(
      within(dayLine("Run")).getByRole("button", { name: "Open Activity" }),
    );
    fireEvent.click(
      within(dayLine("Gym this week")).getByRole("button", {
        name: "Open Gym",
      }),
    );

    expect(onOpenArea.mock.calls).toEqual([["activity"], ["gym"]]);
  });
});

describe("the list of Today beside the top of the page", () => {
  function fillTheTop(): void {
    api.setDay("2026-11-16", { weightKg: 82.9 });
    logEverything();
    for (let offset = 1; offset <= 7; offset += 1) {
      api.garmin.setDay({
        date: addDays(TODAY, -offset),
        steps: 8787,
        restingHeartRate: 54,
        sleep: garminNight({ score: 72 }),
      });
    }
    api.garmin.setDay({
      date: TODAY,
      steps: 9842,
      restingHeartRate: 52,
      minHeartRate: 47,
      maxHeartRate: 171,
      sleep: garminNight({
        score: 78,
        totalSeconds: 7 * 3600 + 12 * 60,
        startLocal: `${TODAY}T01:30:00`,
        endLocal: `${TODAY}T07:51:00`,
      }),
    });
    api.garmin.addActivity(garminRun(1, "2026-11-16", 10_200));
    api.garmin.addActivity(
      garminRun(2, TODAY, 8200, { durationSeconds: 8.2 * 322 }),
    );
    api.setGoals({
      weeklyRunningKm: 20,
      weeklyDrinkLimit: 7,
      weeklyAlcoholFreeDays: 5,
    });
    api.streak = { current: 12, longest: 39 };
  }

  it("repeats none of its figures: no weight, sleep score, steps, heart rate, streak, weekly alcohol or weekly running total", async () => {
    fillTheTop();
    renderToday();
    const day = await findDayList();
    await waitFor(() => {
      expect(dayGroupLines("To watch")).toContain("Running this week");
    });

    expect(kpi("Weight")).toHaveTextContent("82.1");
    expect(kpi("Sleep score")).toHaveTextContent("78");
    expect(kpi("Steps")).toHaveTextContent("9,842");
    expect(kpi("Resting heart rate")).toHaveTextContent("52");
    expect(kpi("Streak")).toHaveTextContent("12");
    expect(
      within(weekRecap()).getByRole("progressbar", {
        name: "Running this week",
      }),
    ).toHaveAttribute("aria-valuetext", "18.4 of 20 km");

    expect(day).not.toHaveTextContent(/82\.1|\bkg\b/);
    expect(day).not.toHaveTextContent(/\b78\b|9,842|bpm|7 h 12 min/);
    expect(day).not.toHaveTextContent(/18\.4|of 20 km/);
    expect(day).not.toHaveTextContent(/of 7|\bmax\b|alcohol-free|streak/i);
    expect(day).not.toHaveTextContent(/milestone|to the target|record/i);
    expect(dayLine("Running this week")).toHaveTextContent(
      "Running this weekActivity1.6 km to goEnds Sun 22 Nov",
    );
  });

  it("gives the weight no line once it is logged", async () => {
    fillTheTop();
    renderToday();
    const day = await findDayList();
    await within(day).findByRole("region", { name: "Done" });

    expect(within(day).queryByRole("listitem", { name: "Weight" })).toBeNull();
  });
});

describe("the routine actions of the list on a phone", () => {
  async function phoneWithVacuum(): Promise<void> {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    api.plans.plans = [vacuumPlan()];
    renderToday();
    await shownGroup("To do today");
    await waitFor(() => {
      expect(dayGroupLines("To do today")).toContain("Vacuum");
    });
  }

  function openMore(): HTMLElement {
    fireEvent.click(
      within(dayLine("Vacuum")).getByRole("button", {
        name: "More actions for Vacuum",
      }),
    );
    return screen.getByRole("menu", { name: "More actions for Vacuum" });
  }

  it("holds Decline and Postpone in a menu beside Done", async () => {
    await phoneWithVacuum();

    expect(
      within(openMore())
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Decline", "Postpone"]);
  });

  it("holds Another day and Decline in a menu beside Done for a time of a frequency", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    api.plans.plans = [stretchingPlan()];
    renderToday();
    await shownGroup("To watch");
    await waitFor(() => {
      expect(dayGroupLines("To watch")).toContain("Stretching");
    });

    expect(
      within(dayLine("Stretching")).getByRole("button", { name: "Done" }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dayLine("Stretching")).getByRole("button", {
        name: "More actions for Stretching",
      }),
    );

    expect(
      within(screen.getByRole("menu", { name: "More actions for Stretching" }))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Another day", "Decline"]);
  });

  it("declines from the menu, and the routine moves to Done", async () => {
    await phoneWithVacuum();

    fireEvent.click(
      within(openMore()).getByRole("menuitem", { name: "Decline" }),
    );

    await waitFor(() => {
      expect(dayGroupLines("Done")).toEqual(["Vacuum"]);
    });
    expect(api.plans.requestsOf("PUT").at(-1)?.body).toMatchObject({
      action: "decline",
    });
  });

  it("postpones from the menu, with the day chosen in the line", async () => {
    await phoneWithVacuum();

    fireEvent.click(
      within(openMore()).getByRole("menuitem", { name: "Postpone" }),
    );
    fireEvent.click(
      within(dayLine("Vacuum")).getByRole("button", { name: "Move" }),
    );

    await waitFor(() => {
      expect(api.plans.requestsOf("PUT").at(-1)?.body).toMatchObject({
        action: "postpone",
        to: "2026-11-19",
      });
    });
  });

  it("is used with the keyboard: arrows move, Escape closes and gives the focus back", async () => {
    await phoneWithVacuum();
    const trigger = within(dayLine("Vacuum")).getByRole("button", {
      name: "More actions for Vacuum",
    });
    trigger.focus();

    const menu = openMore();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(
      within(menu).getByRole("menuitem", { name: "Decline" }),
    ).toHaveFocus();
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(
      within(menu).getByRole("menuitem", { name: "Postpone" }),
    ).toHaveFocus();
    fireEvent.keyDown(menu, { key: "Escape" });

    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveFocus();
    expect(api.plans.requestsOf("PUT")).toEqual([]);
  });

  it("is not used on a wide screen, where every action stays visible", async () => {
    api.plans.plans = [vacuumPlan()];
    renderToday();
    await shownGroup("To do today");
    await waitFor(() => {
      expect(dayGroupLines("To do today")).toContain("Vacuum");
    });

    expect(
      within(dayLine("Vacuum"))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Done", "Decline", "Postpone"]);
    expect(screen.queryByRole("button", { name: /More actions/ })).toBeNull();
  });
});

describe("the list of Today on a phone", () => {
  it("keeps every line and every action, with the area as its colour square", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    api.plans.plans = [vacuumPlan()];
    renderToday();
    await shownGroup("To do today");
    await waitFor(() => {
      expect(dayGroupLines("To do today")).toContain("Vacuum");
    });

    expect(
      within(dayLine("Vacuum"))
        .getAllByRole("button")
        .map(
          (button) => button.getAttribute("aria-label") ?? button.textContent,
        ),
    ).toEqual(["Done", "More actions for Vacuum"]);
    expect(
      within(dayLine("Vacuum")).getByText("Home").parentElement,
    ).toHaveAttribute("data-narrow", "square");
    expect(
      within(dayLine("Weight")).getByRole("button", { name: "Log weight" }),
    ).toBeInTheDocument();
  });
});
