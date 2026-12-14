import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../../test/fake-api";
import { progress, renderToday } from "../../../../test/render-today";
import { SCORE, scoreHistory } from "../../../../test/score-fixtures";
import { PLANS_TODAY, vacuumPlan } from "../../plans/plan-samples";
import { LAST_VISIT_DAY_KEY } from "../entrance";

const TODAY = "2026-11-11";
const NOON_ON_TODAY = (): Date => new Date("2026-11-11T11:00:00.000Z");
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
  await within(progress()).findByText("Level 5");
  await within(loggedToday()).findAllByRole("listitem");
  await within(targets()).findByText(/^ends /);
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

function targets(): HTMLElement {
  return screen.getByRole("region", { name: "Weekly targets" });
}

function loggedToday(): HTMLElement {
  return screen.getByRole("region", { name: "Logged today" });
}

function atlasDay(weekday = "Wednesday"): HTMLElement {
  return screen.getByRole("region", { name: weekday });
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
  it("lays Today out as a main column with the hero, the weekly targets and the day list, and a rail with Logged today then the records", async () => {
    await openAtlas();
    const [top, rail, rest] = [...frame().children];

    expect(frame()).toHaveAttribute("data-span", "split");
    expect(top).toContainElement(progress());
    expect(top).toContainElement(figures());
    expect(rail).toContainElement(loggedToday());
    expect(rail).toContainElement(records());
    expect(
      loggedToday().compareDocumentPosition(records()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(rest).toContainElement(targets());
    expect(rest).toContainElement(atlasDay());
    expect(
      targets().compareDocumentPosition(atlasDay()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole("region", { name: "This week" })).toBeNull();
    expect(screen.queryByText("On the road")).toBeNull();
    expect(
      screen.queryByRole("region", { name: "Alcohol-free stretch" }),
    ).toBeNull();
  });

  it("shows the weekly targets with their share, their progress and the end of the week", async () => {
    api.setGoals({ weeklyRunningKm: 20, weeklyDrinkLimit: 4 });
    api.weeklyTargets = {
      isoWeek: "2026-W46",
      from: "2026-11-09",
      to: "2026-11-15",
      through: TODAY,
      targets: [
        { key: "gym", amount: 1, target: 3 },
        { key: "englishEpisodes", amount: 2, target: 3 },
        { key: "reading", amount: 41, target: 70 },
        { key: "alcoholFreeDays", amount: 2, target: 5 },
        { key: "running", amount: 20.5, target: 20 },
      ],
      drinks: { count: 5, limit: 4 },
    };
    await openAtlas();

    expect(within(targets()).getByText("ends Sun 15 Nov")).toBeInTheDocument();
    expect(
      within(targets())
        .getAllByRole("listitem")
        .map((target) => target.textContent),
    ).toEqual([
      "33%Gym1 / 3 sessions2 sessions to go",
      "67%English episodes2 / 3 episodes1 episode to go",
      "59%Reading41 / 70 pages29 pages to go",
      "40%Alcohol-free days2 / 5 days5 of 4 drinks max",
      "100%Running20.5 / 20 kmReached",
    ]);
    expect(
      api.requestsTo("GET", "/api/weeks/2026-W46/targets").length,
    ).toBeGreaterThan(0);
  });

  it("opens the goals panel from the weekly targets", async () => {
    await openAtlas();

    fireEvent.click(
      within(targets()).getByRole("button", { name: "Edit goals" }),
    );

    expect(screen.getByRole("dialog", { name: "Goals" })).toBeInTheDocument();
  });

  it("lists what was logged in the rail and opens the entry panel from Edit", async () => {
    await openAtlas();

    expect(
      within(loggedToday())
        .getAllByRole("listitem")
        .map((row) => [row.getAttribute("aria-label"), row.dataset["state"]]),
    ).toEqual([
      ["Drinks", "text"],
      ["Workout", "empty"],
      ["Learning", "empty"],
      ["Mood", "score"],
      ["Energy", "score"],
    ]);
    expect(
      within(loggedToday()).getByRole("meter", { name: "Mood" }),
    ).toHaveAttribute("aria-valuetext", "4 / 5");
    expect(
      within(loggedToday()).getByRole("listitem", { name: "Workout" }),
    ).toHaveTextContent("Not logged");

    fireEvent.click(
      within(loggedToday()).getByRole("button", { name: "Edit the day" }),
    );

    expect(screen.getByRole("dialog", { name: "Log day" })).toBeInTheDocument();
  });

  it("leaves out of the day list what Logged today and the weekly targets show", async () => {
    await openAtlas();

    expect(
      within(atlasDay()).queryByRole("listitem", { name: "Drinks" }),
    ).toBeNull();
    expect(
      within(atlasDay()).queryByRole("listitem", { name: "Mood and energy" }),
    ).toBeNull();
    expect(
      within(atlasDay()).getByRole("heading", { level: 2 }),
    ).toHaveTextContent("Wednesday");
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

describe("the day list of Today in the Atlas style", () => {
  beforeEach(() => {
    api = new FakeApi(PLANS_TODAY);
    api.install();
    window.localStorage.setItem(LAST_VISIT_DAY_KEY, PLANS_TODAY);
    api.plans.plans = [vacuumPlan()];
  });

  async function openDay(): Promise<HTMLElement> {
    renderToday({ styleId: "atlas", onOpenPlans: vi.fn() });
    const day = await screen.findByRole("region", { name: "Wednesday" });
    await within(day).findByRole("listitem", { name: "Vacuum" });
    return day;
  }

  function groupLines(day: HTMLElement, title: string): readonly string[] {
    return within(within(day).getByRole("region", { name: title }))
      .getAllByRole("listitem")
      .map((line) => line.getAttribute("aria-label") ?? "");
  }

  it("counts the day in its header and offers Done as the primary button, Postpone and More", async () => {
    const day = await openDay();
    const vacuum = within(day).getByRole("listitem", { name: "Vacuum" });

    expect(day).toHaveTextContent(/^Wednesday2 to do/);
    expect(groupLines(day, "To do")).toEqual(["Vacuum", "Weight"]);
    expect(
      within(vacuum).getByRole("button", { name: "Done" }),
    ).toHaveAttribute("data-variant", "primary");
    expect(
      within(vacuum).getByRole("button", { name: "Postpone Vacuum" }),
    ).toBeInTheDocument();
    expect(
      within(vacuum).getByRole("button", { name: "More actions for Vacuum" }),
    ).toBeInTheDocument();
    expect(
      within(day).getByRole("button", { name: "All routines" }),
    ).toBeInTheDocument();
  });

  it("moves a routine done to Closed, with Undo, and back to To do when undone", async () => {
    const day = await openDay();

    fireEvent.click(
      within(within(day).getByRole("listitem", { name: "Vacuum" })).getByRole(
        "button",
        { name: "Done" },
      ),
    );

    await waitFor(() => {
      expect(groupLines(day, "Closed")).toEqual(["Vacuum"]);
    });
    expect(day).toHaveTextContent(/^Wednesday1 to do, 1 closed/);
    const closed = within(day).getByRole("listitem", { name: "Vacuum" });
    expect(closed).toHaveAttribute("data-mark", "done");

    fireEvent.click(
      within(closed).getByRole("button", { name: "Undo for Vacuum" }),
    );

    await waitFor(() => {
      expect(groupLines(day, "To do")).toContain("Vacuum");
    });
  });

  it("closes a declined routine with its name struck through", async () => {
    const day = await openDay();

    fireEvent.click(
      within(within(day).getByRole("listitem", { name: "Vacuum" })).getByRole(
        "button",
        { name: "More actions for Vacuum" },
      ),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Decline" }));

    await waitFor(() => {
      expect(groupLines(day, "Closed")).toEqual(["Vacuum"]);
    });
    const declined = within(day).getByRole("listitem", { name: "Vacuum" });
    expect(declined).toHaveAttribute("data-mark", "declined");
    expect(
      getComputedStyle(within(declined).getByText("Vacuum")).textDecoration,
    ).toContain("line-through");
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
    expect(within(targets()).getByRole("list")).toHaveAttribute(
      "data-columns",
      "4",
    );
    expect(atlasDay()).toHaveAttribute("data-layout", "aligned");
  });

  it("puts the key figures in three columns in a main column of 703 px", async () => {
    measuredAt(703);
    await openAtlas();

    expect(figures()).toHaveAttribute("data-columns", "3");
    expect(progress().parentElement).toHaveAttribute("data-span", "regular");
    expect(within(targets()).getByRole("list")).toHaveAttribute(
      "data-columns",
      "2",
    );
    expect(atlasDay()).toHaveAttribute("data-layout", "stacked");
  });

  it.each([
    [1167, "aligned"],
    [703, "stacked"],
    [358, "folded"],
  ])(
    "spans the whole list with the message of an empty day at %i px, and offers to plan a routine",
    async (width, layout) => {
      measuredAt(width);
      const onPlanRoutine = vi.fn();
      await openAtlas({ onOpenPlans: vi.fn(), onPlanRoutine });
      const day = atlasDay();
      const note = within(day).getByText(
        "Nothing to do, to watch or done today",
      );
      const block = note.parentElement;
      if (block === null) {
        throw new Error("The empty message has no block");
      }

      expect(day).toHaveAttribute("data-layout", layout);
      expect(day).toHaveTextContent(/^Wednesdaynothing to doAll routines/);
      expect(within(day).queryByRole("listitem")).toBeNull();
      expect(block.parentElement?.children).toHaveLength(1);
      expect(getComputedStyle(block).gridColumnStart).toBe("1");
      expect(getComputedStyle(block).gridColumnEnd).toBe("-1");
      expect(getComputedStyle(note).whiteSpace).not.toBe("nowrap");

      fireEvent.click(
        within(day).getByRole("button", { name: "Plan a routine" }),
      );

      expect(onPlanRoutine).toHaveBeenCalledOnce();
    },
  );

  it("stacks the level, the radar, the key figures and the records on a phone", async () => {
    measuredAt(358);
    await openAtlas();
    const [top, rail] = [...frame().children];
    const [score, radar] = [...progress().children];

    expect(progress().parentElement).toHaveAttribute("data-span", "narrow");
    expect(score).toContainElement(within(progress()).getByText("Level 5"));
    expect(radar).toContainElement(within(progress()).getByRole("figure"));
    expect(figures()).toHaveAttribute("data-columns", "2");
    expect(within(targets()).getByRole("list")).toHaveAttribute(
      "data-columns",
      "1",
    );
    expect(atlasDay()).toHaveAttribute("data-layout", "folded");
    expect(rail).toContainElement(loggedToday());
    expect(top?.compareDocumentPosition(rail as Node)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});
