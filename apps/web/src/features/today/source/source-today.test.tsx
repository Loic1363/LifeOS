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
  kpi,
  progress,
  renderToday,
  weekRecap,
} from "../../../../test/render-today";
import { SCORE, scoreHistory } from "../../../../test/score-fixtures";
import { ENTRANCE_MILLISECONDS, LAST_VISIT_DAY_KEY } from "../entrance";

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

const BEER = { type: "beer", quantity: 1 } as const;
const WATER = { type: "water", quantity: 4 } as const;

function drinkEveryDayOneMoreThanLastWeek(): void {
  api.setDay("2026-11-02", { drinks: [{ ...BEER, quantity: 2 }] });
  api.setDay("2026-11-09", { drinks: [BEER] });
  api.setDay("2026-11-10", { drinks: [BEER] });
  api.setDay(TODAY, { drinks: [BEER] });
  api.setGoals({ weeklyAlcoholFreeDays: 5 });
}

function drinkOnMondayOnlyFewerThanLastWeek(): void {
  api.setDay("2026-11-02", { drinks: [{ ...BEER, quantity: 4 }] });
  api.setDay("2026-11-09", { drinks: [{ ...BEER, quantity: 2 }] });
  api.setDay("2026-11-10", { drinks: [WATER] });
  api.setDay(TODAY, { drinks: [WATER] });
  api.setGoals({ weeklyAlcoholFreeDays: 5 });
}

const contextLines = (figure: HTMLElement): readonly string[] =>
  [...figure.querySelectorAll("p")].slice(1).map((line) => line.textContent);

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

  it("labels the English criterion of the Learning ring English watching", async () => {
    await openSource();
    const learning = within(progress()).getByRole("group", {
      name: /^Learning, 84/,
    });

    fireEvent.focus(learning);

    expect(
      within(within(learning).getByRole("tooltip"))
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["English watching", "Reading", "Vocabulary"]);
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

  it("draws the key figures compact, each lit and opened through a surface that hugs its content", async () => {
    const onOpenArea = vi.fn();
    await openSource({ onOpenArea });
    const figures = screen.getByRole("region", { name: "Key figures" });
    const cells = [...figures.children];

    expect(cells).toHaveLength(5);
    for (const cell of cells) {
      const body = cell.firstElementChild;
      expect(cell.children).toHaveLength(1);
      expect(body).toHaveAttribute("data-linked", "true");
      expect(body?.querySelector("article")).toHaveAttribute(
        "data-density",
        "compact",
      );
      expect(body?.querySelector("button")).not.toBeNull();
    }
  });

  it("gives the alcohol figure one context line, its alcohol-free days, when no day was alcohol-free", async () => {
    drinkEveryDayOneMoreThanLastWeek();
    await openSource();

    const alcohol = kpi("Alcohol this week");
    await waitFor(() => {
      expect(alcohol).toHaveTextContent(
        /^Alcohol this week3drinks0 of 5 alcohol-free days$/,
      );
    });
    expect(contextLines(alcohol)).toEqual(["0 of 5 alcohol-free days"]);
  });

  it("gives the alcohol figure one context line, its alcohol-free days, when some days were alcohol-free", async () => {
    drinkOnMondayOnlyFewerThanLastWeek();
    await openSource();

    const alcohol = kpi("Alcohol this week");
    await waitFor(() => {
      expect(alcohol).toHaveTextContent(
        /^Alcohol this week2drinks2 of 5 alcohol-free days$/,
      );
    });
    expect(contextLines(alcohol)).toEqual(["2 of 5 alcohol-free days"]);
  });

  it("keeps the change against last week and the alcohol-free days on two lines in Classic", async () => {
    drinkEveryDayOneMoreThanLastWeek();
    renderToday({ now: NOON_ON_TODAY });
    await findDayList();

    const alcohol = kpi("Alcohol this week");
    await waitFor(() => {
      expect(alcohol).toHaveTextContent(
        "3drinks1 more than last week0 of 5 alcohol-free days",
      );
    });
    expect(contextLines(alcohol)).toEqual([
      "1 more than last week",
      "0 of 5 alcohol-free days",
    ]);
  });

  it("keeps the key figures of Classic at their regular density", async () => {
    renderToday({ now: NOON_ON_TODAY });
    await findDayList();

    const articles = [...sheet().querySelectorAll("article")].filter(
      (article) => article.hasAttribute("data-surface"),
    );
    expect(articles.length).toBeGreaterThan(0);
    expect(
      articles.filter((article) => article.hasAttribute("data-density")),
    ).toEqual([]);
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
      lowestWeight: null,
      mostSteps: null,
      bestRunningWeek: null,
      mostGymSessions: null,
    };
    await openSource();
    const records = screen.getByRole("region", {
      name: "Milestone and records",
    });

    await within(records).findByText("Longest run");
    expect(within(records).queryByText("Longest logging streak")).toBeNull();
  });
});

describe("the records of the Source hero", () => {
  const RECORDS = {
    longestRun: { activityId: 1, date: "2026-11-01", distanceM: 10000 },
    bestSleep: { date: "2026-11-03", score: 87 },
    longestStreak: { days: 55 },
    lowestWeight: { date: TODAY, weightKg: 81.6 },
    mostSteps: { date: "2026-10-30", steps: 23180 },
    bestRunningWeek: { date: "2026-11-08", distanceM: 26100 },
    mostGymSessions: { date: "2026-10-25", sessions: 4 },
  };

  it("shows the most recent records first, two in one column", async () => {
    api.records = {
      ...RECORDS,
      lowestWeight: { date: "2026-11-10", weightKg: 81.6 },
    };
    await openSource();
    const section = screen.getByRole("region", {
      name: "Milestone and records",
    });

    await within(section).findByText("Lowest weight");
    expect(
      within(section)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "Lowest weight 81.6 kgTue 10 Nov",
      "Best running week 26.1 kmSun 8 Nov",
    ]);
  });

  it("leaves out a lowest weight set today, the next record in its place", async () => {
    api.records = RECORDS;
    await openSource();
    const section = screen.getByRole("region", {
      name: "Milestone and records",
    });

    await within(section).findByText("Best running week");
    expect(within(section).queryByText("Lowest weight")).toBeNull();
    expect(
      within(section)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "Best running week 26.1 kmSun 8 Nov",
      "Best sleep, 30 nights 87Tue 3 Nov",
    ]);
  });

  it("hides a best running week under 5 km and a best gym week under 3 sessions, the next records in their rows", async () => {
    api.records = {
      ...RECORDS,
      bestRunningWeek: { date: "2026-11-08", distanceM: 4200 },
      mostGymSessions: { date: "2026-11-05", sessions: 1 },
    };
    await openSource();
    const section = screen.getByRole("region", {
      name: "Milestone and records",
    });

    await within(section).findByText("Best sleep, 30 nights");
    expect(within(section).queryByText("Best running week")).toBeNull();
    expect(within(section).queryByText("Gym sessions, best week")).toBeNull();
    expect(
      within(section)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "Best sleep, 30 nights 87Tue 3 Nov",
      "Longest run 10 kmSun 1 Nov",
    ]);
  });

  it("keeps a best gym week of 3 sessions in its row", async () => {
    api.records = {
      ...RECORDS,
      mostGymSessions: { date: "2026-11-09", sessions: 3 },
    };
    await openSource();
    const section = screen.getByRole("region", {
      name: "Milestone and records",
    });

    await within(section).findByText("Gym sessions, best week");
    expect(
      within(section)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "Gym sessions, best week 3Mon 9 Nov",
      "Best running week 26.1 kmSun 8 Nov",
    ]);
  });

  it("leaves the records of Classic as they were", async () => {
    api.records = RECORDS;
    renderToday({ now: NOON_ON_TODAY });
    await findDayList();

    const records = await within(sheet()).findByRole("list", {
      name: "Records",
    });
    expect(
      within(records)
        .getAllByRole("listitem")
        .map((row) => row.firstElementChild?.nextElementSibling?.textContent),
    ).toEqual([
      "Longest run 10 km",
      "Best sleep score in 30 nights 87",
      "Longest logging streak 55 days",
    ]);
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

describe("the rings of the Source hero", () => {
  const PI_POINTS: Readonly<Record<string, number>> = {
    health: 136,
    social: 141,
    learning: 9,
  };
  const DRAWN_OFFSETS = { health: "66", social: "53", learning: "97" };

  function scoreOfThePi(): void {
    api.score = {
      ...SCORE,
      pillars: SCORE.pillars.map((pillar) => ({
        ...pillar,
        points: PI_POINTS[pillar.key] ?? pillar.points,
      })),
    };
  }

  async function openWithShares(): Promise<void> {
    scoreOfThePi();
    renderToday({ now: NOON_ON_TODAY, styleId: "source" });
    await findDayList();
    await within(progress()).findByRole("group", { name: /^Health, 136/ });
  }

  function drawnOffsets(): Record<string, string | null> {
    return Object.fromEntries(
      [...progress().querySelectorAll<HTMLElement>("[data-pillar]")].map(
        (ring) => [
          ring.dataset["pillar"] ?? "",
          ring
            .querySelectorAll("circle")[1]
            ?.getAttribute("stroke-dashoffset") ?? null,
        ],
      ),
    );
  }

  function readShares(): readonly string[] {
    return [...progress().querySelectorAll("[data-pillar]")].map(
      (ring) => /\d+%/.exec(ring.textContent)?.[0] ?? "",
    );
  }

  it("draws each ring at its own share on a later display the same day", async () => {
    await openWithShares();

    expect(sheet().closest("[data-entrance]")).toHaveAttribute(
      "data-entrance",
      "rest",
    );
    expect(readShares()).toEqual(["34%", "47%", "3%"]);
    expect(drawnOffsets()).toEqual(DRAWN_OFFSETS);
  });

  it("draws each ring at its own share while the first display of the day fills them, and after", async () => {
    window.localStorage.clear();
    await openWithShares();

    await waitFor(() => {
      expect(sheet().closest("[data-entrance]")).toHaveAttribute(
        "data-entrance",
        "play",
      );
    });
    expect(drawnOffsets()).toEqual(DRAWN_OFFSETS);

    await waitFor(
      () => {
        expect(sheet().closest("[data-entrance]")).toHaveAttribute(
          "data-entrance",
          "rest",
        );
      },
      { timeout: ENTRANCE_MILLISECONDS * 3 },
    );
    expect(drawnOffsets()).toEqual(DRAWN_OFFSETS);
  });

  it("draws each ring at its own share under reduced motion", async () => {
    window.localStorage.clear();
    preferReducedMotion();
    await openWithShares();

    expect(sheet().closest("[data-entrance]")).toHaveAttribute(
      "data-entrance",
      "rest",
    );
    expect(drawnOffsets()).toEqual(DRAWN_OFFSETS);
  });
});

describe("the criteria of a ring on a 390 px screen", () => {
  const SCREEN_WIDTH = 390;
  const CRITERIA_WIDTH = 220;
  const RING_LEFT: Readonly<Record<string, number>> = {
    health: 36,
    social: 146,
    learning: 256,
  };

  function boxAt(left: number, width: number): DOMRect {
    return {
      left,
      right: left + width,
      width,
      top: 0,
      bottom: 0,
      height: 0,
      x: left,
      y: 0,
      toJSON: () => ({}),
    };
  }

  function criteriaShiftOf(name: RegExp): string {
    const ring = within(progress()).getByRole("group", { name });
    fireEvent.focus(ring);
    const shift = within(ring)
      .getByRole("tooltip")
      .style.getPropertyValue("--viewport-shift");
    fireEvent.blur(ring);
    return shift;
  }

  beforeEach(() => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      SCREEN_WIDTH,
    );
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function boxOf(this: HTMLElement): DOMRect {
        const pillar = this.parentElement?.getAttribute("data-pillar");
        return this.getAttribute("role") === "tooltip" &&
          typeof pillar === "string"
          ? boxAt(RING_LEFT[pillar] ?? 0, CRITERIA_WIDTH)
          : boxAt(0, 0);
      },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("moves the criteria of the Learning ring back inside the screen, and leaves the two that fit", async () => {
    await openSource();

    expect(criteriaShiftOf(/^Health, 236/)).toBe("");
    expect(criteriaShiftOf(/^Social, 200/)).toBe("");
    expect(criteriaShiftOf(/^Learning, 84/)).toBe("-102px");
  });
});
