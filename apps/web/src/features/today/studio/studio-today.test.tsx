import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../../test/fake-api";
import {
  fakeStillMapModule,
  forgetDrawnMaps,
} from "../../../../test/fake-still-map";
import { renderToday } from "../../../../test/render-today";
import {
  INSTALLED_MAP,
  emptyRoadDay,
  readyRoadDay,
} from "../../../../test/road-fixtures";
import { SCORE, scoreHistory } from "../../../../test/score-fixtures";
import {
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../../../test/viewport";
import { PLANS_TODAY, vacuumPlan } from "../../plans/plan-samples";
import { ROAD_NOT_CONFIGURED_KEY } from "../atlas/road-memory";
import { LAST_VISIT_DAY_KEY } from "../entrance";

vi.mock("../../../ui/RouteMap/still-map", () => fakeStillMapModule());

const TODAY = PLANS_TODAY;
const NOON = (): Date => new Date(`${TODAY}T11:00:00.000Z`);
const EVENING = (): Date => new Date(`${TODAY}T19:30:00.000Z`);
const FRAME_AT_1920_PX = 1624;
const FRAME_ON_A_PHONE_PX = 358;

let api: FakeApi;

function fill(): void {
  api.score = SCORE;
  api.scoreHistory = scoreHistory("2026-05-20", TODAY, (index) => 386 + index);
  api.profile = { ...api.profile, displayName: "Alex Martin" };
  api.setDay(TODAY, { weightKg: 82.1, mood: null, energy: null });
  api.alcoholFreeStretch = {
    state: "counting",
    currentStretchStart: "2026-11-12T06:48:00.000Z",
    countedFrom: "last_drink",
    lastDrinkDay: "2026-11-12",
    longestStretch: {
      start: "2026-08-01T00:00:00.000Z",
      end: "2026-08-10T06:00:00.000Z",
    },
  };
  api.plans.plans = [vacuumPlan()];
  api.roadConfigured = true;
  api.roadMap = INSTALLED_MAP;
  api.roadDays = { [TODAY]: readyRoadDay(TODAY) };
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  fill();
  api.install();
  window.localStorage.setItem(LAST_VISIT_DAY_KEY, TODAY);
});

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  forgetDrawnMaps();
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

function frame(): HTMLElement {
  const element = document.querySelector<HTMLElement>(
    '[data-style="studio-today"]',
  );
  if (element === null) {
    throw new Error("Today has no Studio frame");
  }
  return element;
}

async function openStudio(now = NOON): Promise<void> {
  renderToday({ now, styleId: "studio", onOpenPlans: vi.fn(), onOpenArea });
  await screen.findByText("Level 5 · +38 in 30 days");
  await screen.findByRole("listitem", { name: "Vacuum" });
}

const onOpenArea = vi.fn();

function region(name: string | RegExp): HTMLElement {
  return screen.getByRole("region", { name });
}

function dayList(): HTMLElement {
  return screen.getByRole("region", { name: /^Left today/ });
}

describe("Today in Studio", () => {
  it("puts the greeting and the score at the left, the road and the list at the right, and the figures across the bottom", async () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
      FRAME_AT_1920_PX,
    );
    await openStudio();
    await screen.findByRole("region", { name: "On the road" });
    const [start, end, strip] = [...frame().children];

    expect(frame()).toHaveAttribute("data-span", "split");
    expect(start).toContainElement(region("Greeting"));
    expect(start).toContainElement(region("Evolution score"));
    expect(end).toContainElement(region("On the road"));
    expect(end).toContainElement(dayList());
    expect(strip).toContainElement(region("Key figures and weekly targets"));
    expect(
      region("On the road").compareDocumentPosition(dayList()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("leaves Logged today, the records, the radar and the weekly targets block out", async () => {
    await openStudio();

    for (const name of ["Logged today", "Records", "Weekly targets"]) {
      expect(screen.queryByRole("region", { name })).toBeNull();
    }
    expect(screen.queryByRole("img", { name: /pillars/i })).toBeNull();
  });

  it("lays everything in one column under 1120 px", async () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
      FRAME_ON_A_PHONE_PX,
    );
    await openStudio();

    expect(frame()).toHaveAttribute("data-span", "single");
  });

  it("keeps the header of the day and Log day", async () => {
    await openStudio();

    expect(screen.getByRole("button", { name: "Log day" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Previous day" }),
    ).toBeInTheDocument();
  });
});

describe("the greeting of Studio Today", () => {
  it("greets by the period of the day with the first name and the day's facts", async () => {
    await openStudio();
    const greeting = region("Greeting");

    expect(greeting).toHaveAttribute("data-period", "afternoon");
    expect(within(greeting).getByRole("heading")).toHaveTextContent(
      "Good afternoon, Alex",
    );
    expect(greeting).toHaveTextContent(
      "6 days without a drink, 1 routine left and a score up 38 points in 30 days.",
    );
    expect(greeting.querySelector("svg")).toHaveAttribute(
      "data-period",
      "afternoon",
    );
  });

  it("follows the evening", async () => {
    await openStudio(EVENING);

    expect(region("Greeting")).toHaveAttribute("data-period", "evening");
    expect(within(region("Greeting")).getByRole("heading")).toHaveTextContent(
      "Good evening, Alex",
    );
  });

  it("titles another day by its long date, without an icon", async () => {
    await openStudio();
    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));

    await waitFor(() => {
      expect(region("Greeting")).toHaveAttribute("data-period", "another-day");
    });
    expect(within(region("Greeting")).getByRole("heading")).toHaveTextContent(
      "Tuesday 17 November",
    );
    expect(region("Greeting").querySelector("svg")).toBeNull();
  });
});

describe("the score zone of Studio Today", () => {
  it("shows the score at the centre of the rings and one row per pillar", async () => {
    await openStudio();
    const zone = region("Evolution score");

    expect(within(zone).getByRole("figure")).toHaveAccessibleName(
      /^Evolution score 520 out of 1000\./,
    );
    expect(zone).toHaveTextContent("520");
    expect(
      within(zone)
        .getAllByRole("listitem")
        .map((row) => row.getAttribute("aria-label")),
    ).toEqual([
      "Health: 236 of 400 points, 59%, +20 in 30 days",
      "Social: 200 of 300 points, 67%, +6 in 30 days",
      "Learning: 84 of 300 points, 28%, +12 in 30 days",
    ]);
  });
});

describe("On the road in Studio Today", () => {
  async function road(state: string): Promise<HTMLElement> {
    await waitFor(() => {
      expect(region("On the road")).toHaveAttribute("data-state", state);
    });
    return region("On the road");
  }

  it("draws the day on the map with the home marker, then the row of figures", async () => {
    await openStudio();
    const ready = await road("ready");

    await within(ready).findByRole("img", { name: /^Map of the day's track/ });
    await waitFor(() => {
      expect(ready.querySelector('[data-part="home"]')).not.toBeNull();
    });
    expect(ready.querySelectorAll('[data-part="route"]')).toHaveLength(2);
    expect(ready).toHaveTextContent("65.2 km");
    expect(ready).toHaveTextContent("1 h 12 min");
    expect(within(ready).getByRole("list", { name: "Week 47" })).toBeTruthy();
    expect(ready).toHaveTextContent("Week");
    expect(ready).toHaveTextContent("Year");
    expect(within(ready).queryByRole("list", { name: "Stops" })).toBeNull();
  });

  it("says No drive today in place of the map, keeping the week, the month and the year", async () => {
    api.roadDays = { [TODAY]: emptyRoadDay(TODAY) };
    await openStudio();
    const empty = await road("empty");

    expect(empty).toHaveTextContent("No drive today");
    expect(empty.querySelector('[data-part="road-map"]')).toBeNull();
    expect(empty).toHaveTextContent("Month");
  });

  it("is absent when road data is not configured, and the list keeps its place", async () => {
    window.localStorage.setItem(ROAD_NOT_CONFIGURED_KEY, "yes");
    api.roadConfigured = false;
    await openStudio();

    expect(screen.queryByRole("region", { name: "On the road" })).toBeNull();
    expect(dayList()).toBeInTheDocument();
  });

  it("says in one line when road data cannot be read", async () => {
    api.roadDays = {
      [TODAY]: { state: "unavailable", date: TODAY, reason: "key_refused" },
    };
    await openStudio();

    expect(await road("unavailable")).toHaveTextContent(
      "Road data could not be read",
    );
  });
});

describe("Left today in Studio Today", () => {
  it("lists what is left, with the prompts to log drinks and mood that Logged today would show", async () => {
    await openStudio();
    const list = dayList();

    expect(within(list).getByRole("heading", { level: 2 })).toHaveTextContent(
      "Left today",
    );
    const toDo = within(list).getByRole("region", { name: "To do" });
    expect(
      within(toDo)
        .getAllByRole("listitem")
        .map((line) => line.getAttribute("aria-label")),
    ).toEqual(expect.arrayContaining(["Vacuum", "Drinks", "Mood and energy"]));
    expect(
      within(list).getByRole("button", { name: "All routines" }),
    ).toBeInTheDocument();
  });

  it("ticks a routine marked done, then moves it to Closed", async () => {
    await openStudio();
    const vacuum = within(dayList()).getByRole("listitem", { name: "Vacuum" });

    fireEvent.click(within(vacuum).getByRole("button", { name: "Done" }));

    expect(vacuum).toHaveAttribute("data-ticked", "true");
    await waitFor(() => {
      expect(
        within(
          within(dayList()).getByRole("region", { name: "Closed" }),
        ).getByRole("listitem", { name: "Vacuum" }),
      ).toHaveAttribute("data-mark", "done");
    });
  });
});

describe("the figure strip of Studio Today", () => {
  it("lines up the measured figures, the stretch and the weekly targets, each opening its area", async () => {
    await openStudio();
    const strip = region("Key figures and weekly targets");

    await waitFor(() => {
      expect(strip).toHaveTextContent("Dry days");
    });
    expect(strip).toHaveTextContent("Weight");
    expect(strip).toHaveTextContent("Alcohol-free");
    expect(strip).not.toHaveTextContent("Running");
    fireEvent.click(
      within(strip).getByRole("button", { name: "Weight: open Body" }),
    );
    expect(onOpenArea).toHaveBeenCalledWith("body");
  });

  it("adds Running when its weekly goal is above 0", async () => {
    api.setGoals({ weeklyRunningKm: 20 });
    await openStudio();

    await waitFor(() => {
      expect(region("Key figures and weekly targets")).toHaveTextContent(
        "Running",
      );
    });
  });
});

describe("the motion of Studio Today", () => {
  function watchAnimations(): ReturnType<typeof vi.fn> {
    const animate = vi.fn(() => ({
      cancel: vi.fn(),
      finished: Promise.resolve(),
    }));
    Object.defineProperty(Element.prototype, "animate", {
      configurable: true,
      writable: true,
      value: animate,
    });
    return animate;
  }

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "animate");
  });

  it("raises the sections one after another on the first display of the day", async () => {
    window.localStorage.removeItem(LAST_VISIT_DAY_KEY);
    const animate = watchAnimations();
    await openStudio();

    await waitFor(() => {
      expect(animate).toHaveBeenCalled();
    });
    const delays = animate.mock.calls
      .map(
        (call) =>
          (call as unknown as [Keyframe[], KeyframeAnimationOptions])[1],
      )
      .filter((options) => options.duration === 700)
      .map((options) => options.delay);
    expect(delays).toEqual([0, 80, 160, 240, 320]);
  });

  it("plays nothing with reduced motion", async () => {
    window.localStorage.removeItem(LAST_VISIT_DAY_KEY);
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: true });
    const animate = watchAnimations();
    await openStudio();
    fireEvent.click(
      within(
        within(dayList()).getByRole("listitem", { name: "Vacuum" }),
      ).getByRole("button", { name: "Done" }),
    );
    await waitFor(() => {
      expect(
        within(dayList()).getByRole("region", { name: "Closed" }),
      ).toBeInTheDocument();
    });

    expect(animate).not.toHaveBeenCalled();
    expect(document.querySelector('[data-part="confetti"]')).toBeNull();
  });

  it("plays no entrance on a later display of the same day", async () => {
    const animate = watchAnimations();
    await openStudio();

    expect(
      animate.mock.calls.filter(
        (call) =>
          (call as unknown as [Keyframe[], KeyframeAnimationOptions])[1]
            .duration === 700,
      ),
    ).toEqual([]);
  });
});
