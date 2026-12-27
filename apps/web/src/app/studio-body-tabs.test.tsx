import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../test/fake-api";
import { renderStyled, STUDIO_TODAY } from "../../test/studio-fixtures";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../test/viewport";
import { addDays } from "../data";

let api: FakeApi;

const FIRST_DAY = addDays(STUDIO_TODAY, -100);
const TARGET_DATE = "2027-06-30";

const tab = (name: RegExp): HTMLElement => screen.getByRole("tab", { name });

const parts = (name: string): readonly Element[] => [
  ...document.querySelectorAll(`[data-part="${name}"]`),
];

function fillWeights(target: FakeApi): void {
  for (let back = 100; back >= 0; back -= 1) {
    const date = addDays(STUDIO_TODAY, -back);
    const drinks =
      back % 7 === 2
        ? [
            {
              type: "beer" as const,
              sizeMl: 500 as const,
              quantity: 3,
              abvPercent: 5,
            },
          ]
        : [];
    const weighed = back % 9 !== 4 || back === 0;
    target.setDay(date, {
      ...(weighed
        ? {
            weightKg:
              Math.round(
                (96 - (100 - back) * 0.04 + (back % 7 === 1 ? 0.5 : 0)) * 10,
              ) / 10,
          }
        : {}),
      drinks,
      mood: 3,
    });
  }
}

function setPlan(target: FakeApi): void {
  target.setGoals({
    planStartDate: FIRST_DAY,
    planStartWeightKg: 96,
    targetWeightKg: 86,
    targetWeightDate: TARGET_DATE,
  });
  target.corridor = {
    plan: {
      startDate: FIRST_DAY,
      startWeightKg: 96,
      targetDate: TARGET_DATE,
      targetWeightKg: 86,
    },
    headline: { code: "on_track", tone: "positive" },
    points: [
      { date: FIRST_DAY, fastKg: 96, slowKg: 96, middleKg: 96 },
      { date: STUDIO_TODAY, fastKg: 91.5, slowKg: 93, middleKg: 92.2 },
      { date: TARGET_DATE, fastKg: 86, slowKg: 86, middleKg: 86 },
    ],
    status: {
      date: STUDIO_TODAY,
      weightKg: 92,
      fastKg: 91.5,
      slowKg: 93,
      position: "inside",
      requiredKgPerWeek: -0.19,
    },
    corridorToday: { date: STUDIO_TODAY, fastKg: 91.5, slowKg: 93 },
    trend: {
      position: "on_track",
      kgPerWeek: -0.28,
      projectedDate: "2027-04-20",
      daysFromTargetDate: -71,
      points: [
        { date: addDays(STUDIO_TODAY, -27), weightKg: 93.1 },
        { date: STUDIO_TODAY, weightKg: 92 },
        { date: "2027-04-20", weightKg: 86 },
      ],
    },
  };
}

async function opened(path = "/areas/body", language: "en" | "fr" = "en") {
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
  fillWeights(api);
  setPlan(api);
  api.install();
  window.localStorage.clear();
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("Body in tabs", () => {
  it("has the title, the date and Edit goals, then three tabs with a value and a small chart", async () => {
    const { main } = await opened();

    expect(main.querySelector("header")).toHaveTextContent(
      /^BodyWednesday 18 November 2026/,
    );
    expect(
      screen.getByRole("button", { name: "Edit goals" }),
    ).toBeInTheDocument();
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveTextContent(/^Weight [\d.]+ kg$/);
    expect(tabs[1]).toHaveTextContent(/^Plan [\d.]+ On track$/);
    expect(tabs[2]).toHaveTextContent(/^Patterns [+−]?[\d.]+ kg after drinks$/);
    for (const each of tabs) {
      expect(each.querySelector('[data-part="mini-bars"]')).not.toBeNull();
    }
    expect(tab(/^Weight/)).toHaveAttribute("aria-selected", "true");
  });

  it("colours the bars of the small charts in Body step two or the neutral grey, never in a pale step", async () => {
    await opened();
    const marksOf = (name: RegExp): readonly (string | null)[] =>
      [...tab(name).querySelectorAll('[data-part="mini-bar"]')].map((bar) =>
        bar.getAttribute("data-mark"),
      );

    for (const name of [/^Weight/, /^Plan/, /^Patterns/]) {
      for (const mark of marksOf(name)) {
        expect(["area-two", "neutral", "zero"]).toContain(mark);
      }
    }
    expect(marksOf(/^Weight/)).toContain("area-two");
    expect(marksOf(/^Weight/)).not.toContain("neutral");
  });

  it("opens Plan and Patterns with the mouse and the keyboard, with their own address", async () => {
    const { router } = await opened();

    fireEvent.click(tab(/^Plan/));
    expect(router.state.location.search).toBe("?view=plan");
    expect(tab(/^Plan/)).toHaveAttribute("aria-selected", "true");

    tab(/^Plan/).focus();
    fireEvent.keyDown(tab(/^Plan/), { key: "ArrowRight" });
    expect(tab(/^Patterns/)).toHaveFocus();
    fireEvent.keyDown(tab(/^Patterns/), { key: " " });
    expect(router.state.location.search).toBe("?view=patterns");
    fireEvent.keyDown(tab(/^Patterns/), { key: "Home" });
    expect(tab(/^Weight/)).toHaveFocus();
  });

  it("shows on Weight only the strip of four figures and the large chart with its corridor, target, today, weight line and badges", async () => {
    await opened();
    const panel = screen.getByRole("tabpanel");

    const figures = within(panel).getAllByRole("term");
    expect(figures.map((term) => term.textContent)).toEqual([
      "Latest weight",
      "Lost since the start",
      "To go",
      "Plan",
    ]);
    expect(within(panel).getByText("On track")).toBeInTheDocument();
    expect(within(panel).getByText(/in 30 days/)).toBeInTheDocument();
    expect(parts("board-row")).toHaveLength(2);
    expect(parts("weight-band")).toHaveLength(1);
    expect(parts("weight-target")).toHaveLength(1);
    expect(parts("weight-today")).toHaveLength(1);
    expect(parts("weight-projection")).toHaveLength(1);
    expect(parts("weight-weigh-ins").length).toBeGreaterThan(0);
    expect(parts("weight-trend")).toHaveLength(0);
    expect(parts("weight-milestone").length).toBeGreaterThanOrEqual(2);
    expect(parts("line-area")).toHaveLength(0);
    expect(
      within(panel).getByRole("heading", { name: /^Since / }),
    ).toBeInTheDocument();
  });

  it("changes the period with its segments, the projection staying on All", async () => {
    await opened();
    const panel = screen.getByRole("tabpanel");

    fireEvent.click(within(panel).getByRole("radio", { name: "Last 30 days" }));
    expect(
      within(panel).getByRole("heading", { name: "Last 30 days" }),
    ).toBeInTheDocument();
    expect(parts("weight-projection")).toHaveLength(0);
    fireEvent.click(
      within(panel).getByRole("radio", { name: "Every weigh-in" }),
    );
    expect(parts("weight-projection")).toHaveLength(1);
  });

  it("shows every block of Plan", async () => {
    await opened("/areas/body?view=plan");
    const panel = screen.getByRole("tabpanel");

    expect(within(panel).getByText("Journey")).toBeInTheDocument();
    expect(within(panel).getByRole("img", { name: /%/ })).toBeInTheDocument();
    expect(within(panel).getByText("Pace, kg per week")).toBeInTheDocument();
    expect(within(panel).getByText(/than needed by/)).toBeInTheDocument();
    expect(within(panel).getByText("Target date")).toBeInTheDocument();
    expect(within(panel).getAllByText("At this pace")).toHaveLength(2);
    expect(
      within(panel).getByText("Trend per week, last 14 weeks"),
    ).toBeInTheDocument();
    expect(parts("zero-slot")).toHaveLength(14);
    expect(parts("timeline-row")).toHaveLength(4);
  });

  it("offers the way to the goals on Plan without a weight plan", async () => {
    api.corridor = { plan: null, points: [], status: null };
    api.setGoals({
      planStartDate: null,
      planStartWeightKg: null,
      targetWeightKg: null,
      targetWeightDate: null,
    });
    await opened("/areas/body?view=plan");
    const panel = screen.getByRole("tabpanel");

    expect(within(panel).getByText("No weight plan")).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Set your goals" }),
    ).toBeInTheDocument();
    expect(tab(/^Plan/)).toHaveTextContent(/No weight plan$/);
  });

  it("shows every block of Patterns", async () => {
    await opened("/areas/body?view=patterns");
    const panel = screen.getByRole("tabpanel");

    expect(within(panel).getByText("After a drinking day")).toBeInTheDocument();
    expect(
      within(panel).getByText(/the next morning, on average/),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText("Each weekday against your trend, 12 weeks"),
    ).toBeInTheDocument();
    expect(parts("zero-slot")).toHaveLength(7);
    expect(within(panel).getByText("Lightest day")).toBeInTheDocument();
    expect(within(panel).getByText("Heaviest day")).toBeInTheDocument();
    expect(
      within(panel).getByText("Longest run, 12 months"),
    ).toBeInTheDocument();
    expect(
      document.querySelectorAll('[data-mark="weigh-in-after-drinks"]').length,
    ).toBeGreaterThan(0);
    expect(within(panel).getByText("Weighed this month")).toBeInTheDocument();
    expect(within(panel).getByText("Morning pairs")).toBeInTheDocument();
  });

  it("says inside the frame that no weight is logged yet", async () => {
    api = new FakeApi(STUDIO_TODAY);
    setPlan(api);
    api.install();
    renderStyled(api, "/areas/body", { styleId: "studio" });
    expect(
      await screen.findByText("No weight logged yet. Log one from Today."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
  });

  it("speaks French", async () => {
    await opened("/areas/body", "fr");

    expect(tab(/^Poids/)).toHaveTextContent(/kg$/);
    expect(tab(/^Plan/)).toHaveTextContent(/Dans les temps$/);
    expect(tab(/^Habitudes/)).toBeInTheDocument();
    expect(screen.getByText("Dernier poids")).toBeInTheDocument();
  });

  it("keeps the tabs on the phone", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    await opened();

    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(parts("weight-chart")).toHaveLength(1);
  });

  it("keeps the earlier page in Atlas, without tabs", async () => {
    renderStyled(api, "/areas/body", { styleId: "atlas" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "Body" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).toBeNull();
    cleanup();
  });
});
