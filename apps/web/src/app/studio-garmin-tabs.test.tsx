import { goalsSchema } from "@lifeos/contracts";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../test/fake-api";
import { filledGarminDays, runsOf } from "../../test/garmin-tab-fixtures";
import { SCORE } from "../../test/score-fixtures";
import { renderStyled, STUDIO_TODAY } from "../../test/studio-fixtures";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../test/viewport";

let api: FakeApi;

const tab = (name: RegExp): HTMLElement => screen.getByRole("tab", { name });

function fillGarmin(target: FakeApi): void {
  const days = filledGarminDays(STUDIO_TODAY);
  for (const day of days) {
    target.garmin.setDay({ ...day, running: { distanceM: 0, runs: 0 } });
  }
  for (const run of runsOf(days)) {
    target.garmin.addActivity(run);
  }
}

async function opened(path: string, language: "en" | "fr" = "en") {
  const router = renderStyled(api, path, { styleId: "studio", language });
  const main = await screen.findByRole("main");
  await screen.findByRole("tablist");
  await vi.waitFor(() => {
    expect(main).not.toHaveTextContent(/Loading…|Chargement/);
    expect(screen.getAllByRole("tab")[0]).not.toHaveTextContent(/^\D+–/);
  });
  return { main, router };
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-18T12:00:00+01:00"),
  });
  api = new FakeApi(STUDIO_TODAY);
  fillGarmin(api);
  api.goals = goalsSchema.parse({ weeklyRunningKm: 20 });
  api.score = SCORE;
  api.install();
  window.localStorage.clear();
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("Activity in tabs", () => {
  it("has the title and the date, then two tabs with a value and a small chart in the Activity colour", async () => {
    const { main } = await opened("/areas/activity");

    expect(main.querySelector("header")).toHaveTextContent(
      "ActivityWednesday 18 November 2026",
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(2);
    expect(tabs[0]).toHaveTextContent(/^Steps [\d,]+ steps today$/);
    expect(tabs[1]).toHaveTextContent(/^Running [\d.]+ of 20 km this week$/);
    for (const each of tabs) {
      expect(each.querySelector('[data-part="mini-bars"]')).not.toBeNull();
    }
    expect(tab(/^Steps/)).toHaveAttribute("aria-selected", "true");
  });

  it("opens Running with the mouse and the keyboard, with its own address", async () => {
    const { router } = await opened("/areas/activity");

    fireEvent.click(tab(/^Running/));
    expect(router.state.location.search).toBe("?view=running");
    expect(
      await screen.findByRole("heading", { name: "Kilometers per week" }),
    ).toBeInTheDocument();

    tab(/^Running/).focus();
    fireEvent.keyDown(tab(/^Running/), { key: "Home" });
    expect(tab(/^Steps/)).toHaveFocus();
    fireEvent.keyDown(tab(/^Steps/), { key: " " });
    expect(router.state.location.search).toBe("");
  });

  it.each([
    [
      "/areas/activity",
      ["Today", "Steps per day, 30 days", "By weekday, 12 weeks"],
      ["A day, 30 days", "Best day, 30 days", "Days at 10,000 or more"],
    ],
    [
      "/areas/activity?view=running",
      ["This week", "Kilometers per week", "Latest runs", "Score"],
      [
        "Pace, last 10 runs",
        "Longest run, 12 months",
        "Running criterion",
        "Running heart rate",
      ],
    ],
  ])("shows every block of %s", async (path, headings, figures) => {
    await opened(path);
    const panel = screen.getByRole("tabpanel");

    for (const name of headings) {
      expect(within(panel).getByRole("heading", { name })).toBeInTheDocument();
    }
    for (const label of figures) {
      expect(within(panel).getByText(label)).toBeInTheDocument();
    }
  });

  it("shows the matrix of steps on Steps and the runs on Running", async () => {
    await opened("/areas/activity");
    expect(
      screen.getByRole("heading", { name: /^Every day since/ }),
    ).toBeInTheDocument();
    fireEvent.click(tab(/^Running/));
    await vi.waitFor(() => {
      expect(
        document.querySelectorAll('[data-part="listed-run"]'),
      ).toHaveLength(6);
    });
    expect(screen.getByText("of 65")).toBeInTheDocument();
  });

  it("hides the goal without a weekly running goal", async () => {
    api.goals = goalsSchema.parse({});

    await opened("/areas/activity?view=running");

    expect(tab(/^Running/)).toHaveTextContent(/km this week$/);
    expect(document.querySelector('[data-part="goal-line"]')).toBeNull();
    expect(screen.queryByText(/at goal$/)).not.toBeInTheDocument();
  });

  it("shows the Garmin empty state inside the frame without data", async () => {
    api = new FakeApi(STUDIO_TODAY);
    api.install();

    renderStyled(api, "/areas/activity", { styleId: "studio" });
    expect(
      await screen.findByText("No Garmin data yet. Sync Garmin to import it."),
    ).toBeInTheDocument();
    expect(screen.getByRole("tablist")).toBeInTheDocument();
  });

  it("speaks French", async () => {
    await opened("/areas/activity", "fr");

    expect(screen.getAllByRole("tab")[0]).toHaveTextContent(
      /^Pas .+ pas aujourd’hui$|^Pas .+ pas aujourd'hui$/,
    );
    expect(
      screen.getByRole("heading", { name: "Aujourd’hui" }),
    ).toBeInTheDocument();
  });

  it("keeps the tabs and the panel on a phone", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    await opened("/areas/activity");

    expect(screen.getAllByRole("tab")).toHaveLength(2);
    expect(screen.getByRole("tabpanel")).toBeInTheDocument();
  });
});

describe("Heart in tabs", () => {
  it("has three tabs with a value and a small chart", async () => {
    const { main } = await opened("/areas/heart");

    expect(main.querySelector("header")).toHaveTextContent(
      "HeartWednesday 18 November 2026",
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((each) => each.textContent.split(" ")[0])).toEqual([
      "Resting",
      "Stress",
      "Body",
    ]);
    expect(tabs[0]).toHaveTextContent(/^Resting \d+ bpm$/);
    expect(tabs[1]).toHaveTextContent(/^Stress \d+ yesterday$/);
    expect(tabs[2]).toHaveTextContent(/^Body Battery \d+ low \d+ yesterday$/);
  });

  it.each([
    [
      "/areas/heart",
      ["Latest", "90 days", "Weekly average, 8 weeks"],
      ["30-day average", "Lowest, 90 days", "Trend"],
    ],
    [
      "/areas/heart?view=stress",
      ["Yesterday", "Days per level, 12 weeks", "Weekdays and weekends"],
      ["30-day average", "Calm days", "Highest day"],
    ],
    [
      "/areas/heart?view=body-battery",
      ["Today's high", "Low and high, 30 days", "After a run"],
      ["Average high, 30 days", "Average low, 30 days", "Fully charged"],
    ],
  ])("shows every block of %s", async (path, headings, figures) => {
    await opened(path);
    const panel = screen.getByRole("tabpanel");

    for (const name of headings) {
      expect(within(panel).getByRole("heading", { name })).toBeInTheDocument();
    }
    for (const label of figures) {
      expect(within(panel).getByText(label)).toBeInTheDocument();
    }
    expect(
      within(panel).getByRole("heading", { name: /^Every day since/ }),
    ).toBeInTheDocument();
  });

  it("moves between the three tabs with the arrows and opens Body Battery", async () => {
    const { router } = await opened("/areas/heart");

    tab(/^Resting/).focus();
    fireEvent.keyDown(tab(/^Resting/), { key: "ArrowLeft" });
    expect(tab(/^Body Battery/)).toHaveFocus();
    fireEvent.keyDown(tab(/^Body Battery/), { key: " " });
    expect(router.state.location.search).toBe("?view=body-battery");
  });

  it("shows the Garmin empty state without data", async () => {
    api = new FakeApi(STUDIO_TODAY);
    api.install();

    renderStyled(api, "/areas/heart", { styleId: "studio" });
    expect(
      await screen.findByText("No Garmin data yet. Sync Garmin to import it."),
    ).toBeInTheDocument();
  });

  it("speaks French", async () => {
    await opened("/areas/heart?view=stress", "fr");

    expect(
      screen.getAllByRole("tab").map((each) => each.textContent.split(" ")[0]),
    ).toEqual(["Repos", "Stress", "Body"]);
    expect(screen.getByRole("heading", { name: "Hier" })).toBeInTheDocument();
  });
});

describe("Activity and Heart in Atlas", () => {
  it.each([
    ["/areas/activity", "Running distance per week"],
    ["/areas/heart", "Resting heart rate"],
  ])("keeps the page of %s, without tabs", async (path, heading) => {
    renderStyled(api, path, { styleId: "atlas" });

    expect((await screen.findAllByText(heading)).length).toBeGreaterThan(0);
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    cleanup();
  });
});
