import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../test/app-providers";
import { CAUSAL_OR_MEDICAL } from "../../test/cautious-words";
import { FakeApi } from "../../test/fake-api";
import {
  AFTERMATH_SENTENCE,
  DRIVERS_SENTENCE,
  aftermathAnswer,
  bestDaysAnswer,
  driversAnswer,
  fewDaysDrivers,
  progressAnswer,
} from "../../test/reading-fixtures";
import { createDataClient } from "../data";
import {
  bestDayMeasureOf,
  driversMeasureOf,
  outcomesOf,
  triggerOf,
} from "../features/statistics/reading-choices";
import { appRoutes } from "./routes";

const PATH = "/statistics/insights";

const TABS = [
  ["drivers", "Drivers", "Habits compared"],
  ["best-days", "Best days", "Best days against worst days"],
  ["aftermath", "Aftermath", "Day by day after the trigger"],
  ["progress", "Progress", "First days against last days"],
] as const;

let api: FakeApi;

function renderAt(path: string): ReturnType<typeof createMemoryRouter> {
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [`${PATH}/${path}`],
  });
  render(
    <AppProviders client={createDataClient({ retries: 0 })}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

async function rows(title: string): Promise<readonly string[]> {
  await screen.findByText(/^17 Sep to 15 Dec 2026/);
  return within(screen.getByRole("table", { name: title }))
    .getAllByRole("row")
    .map((row) => row.textContent);
}

function choose(button: string, option: string): void {
  fireEvent.click(screen.getByRole("button", { name: button }));
  fireEvent.click(screen.getByRole("option", { name: option }));
}

beforeEach(() => {
  api = new FakeApi("2026-12-15");
  api.readings = {
    "/statistics/drivers": (query) =>
      driversAnswer(driversMeasureOf(query.get("measure"))),
    "/statistics/best-days": (query) =>
      bestDaysAnswer(bestDayMeasureOf(query.get("measure"))),
    "/statistics/aftermath": (query) =>
      aftermathAnswer(
        triggerOf(query.get("trigger")),
        outcomesOf(query.get("outcomes")),
      ),
    "/statistics/progress": () => progressAnswer(),
  };
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the four reading tabs", () => {
  it.each(TABS)("open at their own address: %s", async (path, label, title) => {
    renderAt(path);

    expect((await rows(title)).length).toBeGreaterThan(1);
    expect(
      within(screen.getByRole("navigation", { name: "Insights" })).getByRole(
        "link",
        { name: label },
      ),
    ).toHaveAttribute("aria-current", "page");
  });

  it.each(TABS)(
    "keep their title and their table while %s loads",
    (path, _, title) => {
      renderAt(path);
      const table = screen.getByRole("table", { name: title });

      expect(table.closest('[data-state="loading"]')).toHaveAttribute(
        "aria-busy",
        "true",
      );
    },
  );

  it.each(TABS)("say that %s has no data", async (path) => {
    api.readings = {
      "/statistics/drivers": () => ({
        ...fewDaysDrivers("sleepScore"),
        state: "noData",
      }),
      "/statistics/best-days": () =>
        bestDaysAnswer("mood", { state: "noData", series: [] }),
      "/statistics/aftermath": () => ({
        ...aftermathAnswer("run", ["mood"]),
        state: "noData",
      }),
      "/statistics/progress": () =>
        progressAnswer({ state: "noData", areas: [] }),
    };
    renderAt(path);

    expect(
      await screen.findByText(/^No daily value since 17 Sep\./),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it.each(TABS)("offer to try again when %s fails", async (path, _, title) => {
    api.statisticsUnavailable = true;
    renderAt(path);

    expect(
      await screen.findByText("Couldn't load the insights"),
    ).toBeInTheDocument();
    api.statisticsUnavailable = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect((await rows(title)).length).toBeGreaterThan(1);
  });

  it.each(TABS)(
    "use no causal or medical word in %s",
    async (path, _, title) => {
      renderAt(path);
      await rows(title);
      const page = screen.getByRole("main").textContent;

      expect(page).not.toBe("");
      expect(CAUSAL_OR_MEDICAL.exec(page)).toBeNull();
    },
  );
});

describe("the notes of the reading tabs", () => {
  const ADJUSTED =
    "Differences leave out the slow trend and the weekday habit of each series; averages keep them.";

  it.each(TABS.slice(0, 3))(
    "say in %s what a difference leaves out and when a line reads Uncertain",
    async (path, _, title) => {
      renderAt(path);
      await rows(title);

      expect(screen.getByText(ADJUSTED)).toBeInTheDocument();
      expect(
        screen.getByText(
          /95 % interval\. A line reads Uncertain when its range crosses zero, or when chance alone/,
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText(/90 % interval|slow change/)).toBeNull();
    },
  );

  it("keep the 90 % interval of Progress, which measures change over time", async () => {
    renderAt("progress");
    await rows("First days against last days");

    expect(screen.getByText(/90 % interval/)).toBeInTheDocument();
    expect(screen.queryByText(ADJUSTED)).toBeNull();
  });
});

describe("Drivers", () => {
  it("shows each habit with its difference, its interval and its days", async () => {
    renderAt("drivers");

    expect(await rows("Habits compared")).toEqual([
      "HabitDifferenceAfter itWithout it",
      "3 or more alcoholic drinks−9 points−12 to −6 pointsAfter it62.112 daysWithout it71.376 days",
      "A runUncertain−2 to +5 pointsAfter it62.140 daysWithout it71.349 days",
      "An outingNeeds 2 more days with itAfter it–3 daysWithout it71.386 days",
      "A gym sessionNeeds 1 more day with it and 3 without itAfter it–4 daysWithout it–2 days",
    ]);
    expect(screen.getByText(DRIVERS_SENTENCE)).toBeInTheDocument();
    expect(
      screen.getByText(
        "Not compared, as measured together with Sleep score: A night under 6 hours.",
      ),
    ).toBeInTheDocument();
  });

  it("keeps the chosen measure in the address and asks for it", async () => {
    const router = renderAt("drivers?days=30");
    await rows("Habits compared");
    choose("Measure: Sleep score", "Mood");

    expect((await screen.findAllByText("62.1 / 5")).length).toBeGreaterThan(0);
    expect(router.state.location.search).toBe("?days=30&measure=mood");
    expect(api.requestsTo("GET", "/api/statistics/drivers")).toHaveLength(2);
  });

  it("says that the series itself needs two weeks of values", async () => {
    const answer = driversAnswer("sleepScore");
    const run = answer.habits.filter(({ habit }) => habit === "run");
    api.readings = {
      "/statistics/drivers": () => ({
        ...answer,
        habits: run.map((line) => ({ ...line, difference: null })),
      }),
    };
    renderAt("drivers");

    expect((await rows("Habits compared"))[1]).toContain(
      "Needs 14 days with a value",
    );
  });

  it("says how many days are missing for every habit at the start", async () => {
    api.readings = {
      "/statistics/drivers": () => fewDaysDrivers("sleepScore"),
    };
    renderAt("drivers");

    expect(
      await screen.findAllByText("Needs 5 more days with it and 2 without it"),
    ).toHaveLength(10);
    expect(screen.getByText("Nothing is clear yet.")).toBeInTheDocument();
  });
});

describe("Best days", () => {
  it("shows the two groups of days and when each series is read", async () => {
    renderAt("best-days");

    expect(await rows("Best days against worst days")).toEqual([
      "SeriesDifferenceBest days, mood 4 or moreWorst days, mood 2 or less",
      "StressThe same day−9 points−12 to −6 pointsBest days28.424 daysWorst days37.621 days",
      "CoffeeThe day beforeNeeds 1 more day among the worstBest days1.6 cups23 daysWorst days–4 days",
    ]);
    expect(
      screen.getByText(
        "Best days: mood 4 or more, 24 days. Worst days: mood 2 or less, 21 days.",
      ),
    ).toBeInTheDocument();
  });

  it("sets apart the series measured together with the sleep score", async () => {
    renderAt("best-days?measure=sleepScore");
    const shown = await rows("Best days against worst days");

    expect(shown[1]).toMatch(/^Coffee/);
    expect(shown[2]).toBe("Measured together with the sleep score");
    expect(shown[3]).toMatch(/^Stress/);
  });

  it("shows no table while there are too few days", async () => {
    api.readings = {
      "/statistics/best-days": () =>
        bestDaysAnswer("mood", {
          state: "tooFewDays",
          daysNeeded: 8,
          sentence: "Nothing is clear yet. 8 more days.",
          best: null,
          worst: null,
          series: [],
        }),
    };
    renderAt("best-days");

    expect(
      await screen.findByText("Nothing is clear yet. 8 more days."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
});

describe("Aftermath", () => {
  const TITLE = "Day by day after the trigger";

  it("gives each outcome its baseline and four moments", async () => {
    renderAt("aftermath");
    const shown = await rows(TITLE);

    expect(shown).toHaveLength(5);
    expect(shown[1]).toBe(
      "Sleep scoreBaseline 71.3, 48 daysThe trigger day−9 points−12 to −6 points12 daysThe next dayUncertain−2 to +5 points9 daysThe day afterNeeds 1 more day4 daysThe third dayNeeds 5 more days0 days",
    );
    expect(screen.getByText(AFTERMATH_SENTENCE)).toBeInTheDocument();
    expect(screen.getByText("Trigger found on 12 days.")).toBeInTheDocument();
  });

  it("fades a cell with the strength of its difference", async () => {
    renderAt("aftermath?outcomes=mood");
    await rows(TITLE);
    const strengths = screen
      .getAllByRole("cell")
      .map((cell) => cell.style.getPropertyValue("--effect-strength"));

    expect(strengths).toEqual(["0.8", "0", "0", "0"]);
  });

  it("changes the trigger and the outcomes, from one to four", async () => {
    const router = renderAt("aftermath");
    await rows(TITLE);
    const asked = (name: string) =>
      new URLSearchParams(router.state.location.search).get(name);

    expect(screen.queryByRole("button", { name: /Add outcome/ })).toBeNull();
    choose("Trigger: 3 or more alcoholic drinks", "A run");
    expect(asked("trigger")).toBe("run");
    fireEvent.click(screen.getByRole("button", { name: "Remove Energy" }));
    expect(asked("outcomes")).toBe("sleepScore,restingHeartRate,mood");
    choose("Outcome: Mood", "Steps");
    expect(asked("outcomes")).toBe("sleepScore,restingHeartRate,steps");
    choose("Grid: Add outcome", "Water");
    expect(asked("outcomes")).toBe("sleepScore,restingHeartRate,steps,water");
    for (const name of ["Sleep score", "Resting heart rate", "Steps"]) {
      fireEvent.click(screen.getByRole("button", { name: `Remove ${name}` }));
    }
    expect(asked("outcomes")).toBe("water");
    expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
  });

  it("says why an outcome is not compared", async () => {
    renderAt("aftermath?trigger=shortNight&outcomes=sleepScore,mood");

    expect((await rows(TITLE))[1]).toContain(
      'Not compared: measured together with "A night under 6 hours".',
    );
  });
});

describe("Progress", () => {
  it("groups the series by area, with a word for better and worse", async () => {
    renderAt("progress");
    const shown = await rows("First days against last days");

    expect(shown).toHaveLength(1 + 9 + 22);
    expect(shown).toContain("Mood and energy");
    expect(shown).toContain(
      "Stress−9 pointsBetter−12 to −6 pointsFirst 14 days4014 daysLast 14 days3113 days",
    );
    expect(shown.find((row) => row.startsWith("Sleep score"))).toContain(
      "−9 pointsWorse",
    );
    expect(shown.find((row) => row.startsWith("Coffee"))).toContain(
      "−9 pointsChanged",
    );
    expect(shown.find((row) => row.startsWith("Pages read"))).toContain(
      "Unchanged",
    );
    expect(shown.find((row) => row.startsWith("Weight"))).toContain(
      "Needs 4 more days in the first 14",
    );
    expect(shown.find((row) => row.startsWith("Mood"))).toBeDefined();
  });

  it("says how many days remain before it can compare", async () => {
    const sentence =
      "Progress compares your first 14 days with your last 14 days: 9 more days before it can compare.";
    api.readings = {
      "/statistics/progress": () =>
        progressAnswer({
          state: "tooFewDays",
          days: 20,
          daysRemaining: 9,
          sentence,
          areas: [],
        }),
    };
    renderAt("progress");

    expect(await screen.findByText(sentence)).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
});

describe("the choices kept in the address", () => {
  it("fall back to the defaults on an unknown name", () => {
    expect(driversMeasureOf("height")).toBe("sleepScore");
    expect(bestDayMeasureOf("steps")).toBe("mood");
    expect(triggerOf(null)).toBe("severalAlcoholicDrinks");
    expect(outcomesOf("height")).toEqual([
      "sleepScore",
      "restingHeartRate",
      "energy",
      "mood",
    ]);
  });

  it("keep each outcome once, and four at most", () => {
    expect(outcomesOf("mood,mood,steps")).toEqual(["mood", "steps"]);
    expect(outcomesOf("mood,energy,steps,water,coffee")).toHaveLength(4);
  });
});
