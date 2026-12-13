import { cleanup, fireEvent, screen, within } from "@testing-library/react";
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

function fillToday(): void {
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
  api.alcoholFreeStretch = {
    state: "counting",
    currentStretchStart: "2026-11-05T06:48:00.000Z",
    countedFrom: "last_drink",
    lastDrinkDay: "2026-11-05",
    longestStretch: {
      start: "2026-08-01T00:00:00.000Z",
      end: "2026-08-10T06:00:00.000Z",
    },
  };
  api.records = {
    longestRun: { activityId: 7, date: "2026-11-08", distanceM: 10000 },
    bestSleep: { date: "2026-11-03", score: 88 },
    longestStreak: { days: 55 },
    lowestWeight: { date: "2026-11-09", weightKg: 82.4 },
    mostSteps: { date: "2026-10-15", steps: 23180 },
    bestRunningWeek: { date: "2026-11-08", distanceM: 26100 },
    mostGymSessions: { date: "2026-10-22", sessions: 4 },
  };
}

async function openAtlas(
  options: Parameters<typeof renderToday>[0] = {},
): Promise<void> {
  renderToday({ now: NOON_ON_TODAY, ...options, styleId: "atlas" });
  await findDayList();
  await within(progress()).findByText("Level 5");
}

function frame(): HTMLElement {
  const element = document.querySelector<HTMLElement>('[data-style="atlas"]');
  if (element === null) {
    throw new Error("Today has no Atlas frame");
  }
  return element;
}

function records(): HTMLElement {
  return screen.getByRole("region", { name: "Records" });
}

function figures(): HTMLElement {
  return screen.getByRole("region", { name: "Key figures" });
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  window.localStorage.setItem(LAST_VISIT_DAY_KEY, TODAY);
  fillToday();
});

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("Today in the Atlas style", () => {
  it("lays Today out as a main column with the hero, and a rail with the records", async () => {
    await openAtlas();
    const [top, rail, rest] = [...frame().children];

    expect(frame()).toHaveAttribute("data-span", "split");
    expect(top).toContainElement(progress());
    expect(top).toContainElement(figures());
    expect(rail).toContainElement(records());
    expect(rest).toContainElement(weekRecap());
    expect(rest).toContainElement(screen.getByRole("region", { name: "Day" }));
    expect(screen.queryByText("On the road")).toBeNull();
    expect(
      screen.queryByRole("region", { name: "Alcohol-free stretch" }),
    ).toBeNull();
  });

  it("keeps This week and the day list exactly as in Classic", async () => {
    renderToday({ now: NOON_ON_TODAY });
    await findDayList();
    await within(progress()).findByRole("progressbar", { name: "Health" });
    const classicWeek = withoutGeneratedIds(weekRecap().outerHTML);
    const classicDay = withoutGeneratedIds((await findDayList()).outerHTML);
    expect(document.querySelector('[data-style="atlas"]')).toBeNull();
    cleanup();

    await openAtlas();

    expect(withoutGeneratedIds(weekRecap().outerHTML)).toBe(classicWeek);
    expect(withoutGeneratedIds((await findDayList()).outerHTML)).toBe(
      classicDay,
    );
  });

  it("shows the level, the score, the level a month ago and the change in 30 days", async () => {
    await openAtlas();

    expect(
      within(progress()).getByRole("heading", { level: 3 }),
    ).toHaveTextContent("Evolution score");
    expect(within(progress()).getByText("Level 5")).toBeInTheDocument();
    expect(within(progress()).getByText("520")).toBeInTheDocument();
    expect(
      within(progress()).getByText("up from level 4 a month ago"),
    ).toBeInTheDocument();
    expect(within(progress()).getByText("+38 in 30 days")).toBeInTheDocument();
    expect(
      within(progress()).getByRole("img", {
        name: /^Evolution score per week over \d+ weeks/,
      }),
    ).toBeInTheDocument();
  });

  it("fills one segment per 100 points and says how far the next level is and which pillar rose the most", async () => {
    await openAtlas();
    const meter = within(progress()).getByRole("meter", {
      name: "Evolution score",
    });

    expect(meter).toHaveAttribute("aria-valuenow", "520");
    expect(meter).toHaveAttribute("aria-valuetext", "520 of 1000, level 5");
    expect(
      [...meter.children].map(
        (segment) => (segment as HTMLElement).dataset["fill"],
      ),
    ).toEqual([
      "full",
      "full",
      "full",
      "full",
      "full",
      "part",
      "empty",
      "empty",
      "empty",
      "empty",
    ]);
    expect(
      within(progress()).getByText("80 points").parentElement,
    ).toHaveTextContent(/^80 points to level 6$/);
    expect(
      within(progress()).getByText("Health +20").parentElement,
    ).toHaveTextContent(/^Biggest gain this month: Health \+20$/);
  });

  it("draws the three pillars on a radar, Health at the top, with their share and points", async () => {
    await openAtlas();
    const radar = within(progress()).getByRole("figure", {
      name: /^Pillars of the evolution score: Health, 236 of 400 points, 59%/,
    });

    expect(
      [...radar.querySelectorAll("p")].map((label) => label.textContent),
    ).toEqual([
      "Health 59%236 / 400",
      "Social 67%200 / 300",
      "Learning 28%84 / 300",
    ]);
  });

  it("shows the next milestone with what is left and its progress", async () => {
    api.corridor = {
      plan: null,
      points: [],
      status: null,
      nextThreshold: {
        thresholdKg: 100,
        fromKg: 111.5,
        remainingKg: 1.7,
        progress: 0.852174,
        estimatedDate: "2026-12-02",
      },
    };
    await openAtlas();

    const bar = await within(progress()).findByRole("progressbar", {
      name: "Next milestone: Under 100 kg",
    });
    expect(bar).toHaveAttribute("aria-valuenow", "85");
    expect(
      within(progress()).getByText("1.7 kg").parentElement,
    ).toHaveTextContent(/^1\.7 kg to go, about 3 weeks at your pace$/);
  });

  it("shows five key figures, the running alcohol-free stretch last, each opening its area page", async () => {
    const onOpenArea = vi.fn();
    await openAtlas({ onOpenArea });

    expect(
      within(figures())
        .getAllByRole("heading")
        .map((heading) => heading.textContent),
    ).toEqual([
      "Weight",
      "Sleep score",
      "Steps",
      "Resting heart rate",
      "Alcohol-free for",
    ]);
    const alcoholFree = within(figures()).getAllByRole("article").at(-1);
    expect(alcoholFree).toHaveTextContent(
      /^Alcohol-free for6 d 4 h12 min3 d 1 h to beat your record$/,
    );
    fireEvent.click(
      within(figures()).getByRole("button", { name: "Weight: open Body" }),
    );
    fireEvent.click(
      within(figures()).getByRole("button", {
        name: "Alcohol-free for: open Drinks",
      }),
    );
    expect(onOpenArea.mock.calls).toEqual([["body"], ["drinks"]]);
  });

  it("lists every qualifying record in the rail, the most recent first, without the streak", async () => {
    await openAtlas();

    expect(
      within(records()).getByRole("heading", { level: 2 }),
    ).toHaveTextContent("Records");
    expect(
      within(records())
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      expect.stringMatching(/^Lowest weight/),
      expect.stringMatching(/^Longest run/),
      expect.stringMatching(/^Best running week/),
      expect.stringMatching(/^Best sleep, 30 nights/),
      expect.stringMatching(/^Gym sessions, best week/),
      expect.stringMatching(/^Most steps in a day/),
    ]);
  });
});

describe("Today in the Atlas style by width", () => {
  function measuredAt(width: number): void {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
      width,
    );
  }

  it("stacks the rail under the key figures in a frame of 1000 px, with the two most recent records", async () => {
    measuredAt(1000);
    await openAtlas();

    expect(frame()).toHaveAttribute("data-span", "stacked");
    expect(figures()).toHaveAttribute("data-columns", "5");
    expect(within(records()).getAllByRole("listitem")).toHaveLength(2);
  });

  it("puts the key figures in three columns in a main column of 703 px", async () => {
    measuredAt(703);
    await openAtlas();

    expect(figures()).toHaveAttribute("data-columns", "3");
    expect(progress().parentElement).toHaveAttribute("data-span", "regular");
  });

  it("stacks the level, the radar, the key figures and the records on a phone", async () => {
    measuredAt(358);
    await openAtlas();
    const [top, rail] = [...frame().children];
    const [score, radar] = [...progress().children];

    expect(progress().parentElement).toHaveAttribute("data-span", "narrow");
    expect(score).toContainElement(within(progress()).getByText("Level 5"));
    expect(radar).toContainElement(within(progress()).getByRole("figure"));
    expect(figures()).toHaveAttribute("data-columns", "2");
    expect(top?.compareDocumentPosition(rail as Node)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});
