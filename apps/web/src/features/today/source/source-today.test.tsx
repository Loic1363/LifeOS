import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../../test/fake-api";
import {
  findDayList,
  progress,
  renderToday,
  weekRecap,
} from "../../../../test/render-today";
import { SCORE, scoreHistory } from "../../../../test/score-fixtures";
import { LAST_VISIT_DAY_KEY } from "../entrance";

const TODAY = "2026-11-11";
const NOON_ON_TODAY = (): Date => new Date("2026-11-11T11:00:00.000Z");
const GENERATED_IDS = /_r_[0-9a-z]+_/g;

const withoutGeneratedIds = (html: string): string =>
  html.replaceAll(GENERATED_IDS, "_r_");

let api: FakeApi;

function fillScore(): void {
  api.score = SCORE;
  api.scoreHistory = scoreHistory(
    "2026-05-20",
    TODAY,
    (index) => 386 + index * 2,
  );
  api.setDay(TODAY, {
    weightKg: 82.1,
    drinks: [{ type: "water", quantity: 6 }],
    mood: 4,
    energy: 2,
  });
  api.streak = { current: 3, longest: 12 };
}

function preferReducedMotion(): void {
  window.matchMedia = (query: string): MediaQueryList => {
    const list: Partial<MediaQueryList> = {
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    return list as MediaQueryList;
  };
}

async function openSource(
  options: Parameters<typeof renderToday>[0] = {},
): Promise<void> {
  renderToday({ now: NOON_ON_TODAY, ...options, styleId: "source" });
  await findDayList();
  await within(progress()).findByRole("group", { name: /^Health, 236/ });
}

const sheet = (): HTMLElement => {
  const element = progress().parentElement;
  if (element === null) {
    throw new Error("the hero has no sheet");
  }
  return element;
};

const layer = (key: string): Element | null =>
  progress().querySelector(`[data-layer="${key}"]`);

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  window.localStorage.setItem(LAST_VISIT_DAY_KEY, TODAY);
  fillScore();
});

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("Today in the Source style", () => {
  it("replaces the top block of Today with the Source hero, and only that", async () => {
    await openSource();

    expect(sheet()).toHaveAttribute("data-style", "source");
    expect(within(progress()).queryByRole("progressbar")).toBeNull();
    expect(
      within(progress()).getByRole("figure", {
        name: "Evolution score per week by pillar",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Alcohol-free stretch" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Milestone and records" }),
    ).toBeInTheDocument();
  });

  it("keeps This week and the day list exactly as in Classic", async () => {
    renderToday({ now: NOON_ON_TODAY });
    await findDayList();
    await within(progress()).findByRole("progressbar", { name: "Health" });
    const classicWeek = withoutGeneratedIds(weekRecap().outerHTML);
    const classicDay = withoutGeneratedIds((await findDayList()).outerHTML);
    cleanup();

    await openSource();

    expect(withoutGeneratedIds(weekRecap().outerHTML)).toBe(classicWeek);
    expect(withoutGeneratedIds((await findDayList()).outerHTML)).toBe(
      classicDay,
    );
  });

  it("gives the score out of 1000, its change in 30 days and the pillar that rose the most", async () => {
    await openSource();

    expect(
      within(progress()).getByRole("heading", { level: 3 }),
    ).toHaveTextContent("Evolution score");
    expect(progress()).toHaveTextContent(
      "Evolution score520520/ 1000+38 in 30 days · biggest gain Health +20",
    );
  });

  it("shows three rings, Health, Social, Learning, with their share and points", async () => {
    await openSource();

    expect(
      within(progress())
        .getAllByRole("group", { name: /points/ })
        .map((ring) => [
          ring.getAttribute("aria-label"),
          ring.children[0]?.textContent,
          ring.children[1]?.textContent,
        ]),
    ).toEqual([
      ["Health, 236 of 400 points, 59%", "59%", "Health236 / 400"],
      ["Social, 200 of 300 points, 67%", "67%", "Social200 / 300"],
      ["Learning, 84 of 300 points, 28%", "28%", "Learning84 / 300"],
    ]);
  });

  it("isolates a pillar in the chart and shows its criteria while its ring has the keyboard focus, as on hover", async () => {
    await openSource();
    const social = within(progress()).getByRole("group", {
      name: /^Social, 200/,
    });

    fireEvent.focus(social);
    expect(layer("social")).toHaveAttribute("data-dimmed", "false");
    expect(layer("health")).toHaveAttribute("data-dimmed", "true");
    expect(layer("learning")).toHaveAttribute("data-dimmed", "true");
    const criteria = within(social).getByRole("tooltip");
    expect(criteria).toBeVisible();
    expect(criteria).toHaveTextContent("Social · last 30 days of habits");
    expect(social).toHaveAttribute("aria-describedby", criteria.id);

    fireEvent.blur(social);
    expect(layer("health")).toHaveAttribute("data-dimmed", "false");
    expect(
      within(social).getByRole("tooltip", { hidden: true }),
    ).not.toBeVisible();

    fireEvent.mouseEnter(social);
    expect(layer("learning")).toHaveAttribute("data-dimmed", "true");
    fireEvent.mouseLeave(social);
    expect(layer("learning")).toHaveAttribute("data-dimmed", "false");
  });

  it("reads the chart week by week from the keyboard with its total and each pillar", async () => {
    await openSource();
    const reader = within(progress()).getByRole("slider");

    fireEvent.focus(reader);

    expect(reader.getAttribute("aria-valuetext")).toMatch(
      /^9 Nov – 11 Nov: Total 436, Health 218, Social 131, Learning 87$/,
    );
  });

  it("shows the key figures without the streak, each one leading to its area page", async () => {
    const onOpenArea = vi.fn();
    await openSource({ onOpenArea });
    const figures = screen.getByRole("region", { name: "Key figures" });

    expect(
      within(figures)
        .getAllByRole("heading")
        .map((heading) => heading.textContent),
    ).toEqual([
      "Weight",
      "Sleep score",
      "Steps",
      "Resting heart rate",
      "Alcohol this week",
    ]);
    fireEvent.click(
      within(figures).getByRole("button", { name: "Sleep score: open Sleep" }),
    );
    fireEvent.click(
      within(figures).getByRole("button", {
        name: "Alcohol this week: open Drinks",
      }),
    );
    expect(onOpenArea.mock.calls).toEqual([["sleep"], ["drinks"]]);
  });

  it("draws the markers of the hero as round dots, and leaves those of the day list square", async () => {
    await openSource();

    const heroMarkers = [...sheet().querySelectorAll("[data-shape]")].map(
      (marker) => marker.getAttribute("data-shape"),
    );
    expect(heroMarkers.length).toBeGreaterThan(5);
    expect(new Set(heroMarkers)).toEqual(new Set(["dot"]));
    const listMarkers = [
      ...(await findDayList()).querySelectorAll("[data-shape]"),
    ].map((marker) => marker.getAttribute("data-shape"));
    expect(new Set(listMarkers)).not.toContain("dot");
  });

  it("drops the longest logging streak from the records", async () => {
    api.records = {
      longestRun: { activityId: 1, date: "2026-11-01", distanceM: 10000 },
      bestSleep: { date: "2026-11-03", score: 87 },
      longestStreak: { days: 55 },
    };
    await openSource();
    const records = screen.getByRole("region", {
      name: "Milestone and records",
    });

    await within(records).findByText("Longest run");
    expect(within(records).queryByText("Longest logging streak")).toBeNull();
  });
});

describe("the motion of the Source hero", () => {
  it("counts the score up and fills the rings on the first display of the day, the score spoken at once", async () => {
    window.localStorage.clear();
    await openSource();

    await waitFor(() => {
      expect(sheet().closest("[data-entrance]")).toHaveAttribute(
        "data-entrance",
        "play",
      );
    });
    expect(Number(screen.getByTestId("score-shown").textContent)).toBeLessThan(
      520,
    );
    expect(progress()).toHaveTextContent("520/ 1000");
  });

  it("shows the score and the rings at rest on a later display the same day", async () => {
    await openSource();

    expect(sheet().closest("[data-entrance]")).toHaveAttribute(
      "data-entrance",
      "rest",
    );
    expect(screen.getByTestId("score-shown")).toHaveTextContent("520");
  });

  it("neither counts up nor fills under reduced motion, even on the first display of the day", async () => {
    window.localStorage.clear();
    preferReducedMotion();
    await openSource();

    expect(sheet().closest("[data-entrance]")).toHaveAttribute(
      "data-entrance",
      "rest",
    );
    expect(screen.getByTestId("score-shown")).toHaveTextContent("520");
  });
});
