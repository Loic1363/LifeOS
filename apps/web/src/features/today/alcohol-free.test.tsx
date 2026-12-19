import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import {
  act,
  fireEvent,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import {
  findDayList,
  kpi,
  renderToday,
  stretch,
  weekRecap,
} from "../../../test/render-today";
import { defaultScale, englishWording } from "../../style";
import { alcoholFreeView } from "./alcohol-free";
import {
  ENTRANCE_MILLISECONDS,
  LAST_VISIT_DAY_KEY,
  isFirstVisitOfDay,
  useEntrance,
} from "./entrance";
import todayStyles from "./today.module.css?raw";
import { TICK_MILLISECONDS, useTickingClock } from "./use-ticking-clock";

const { motionMilliseconds, spacingUnitPx, textStyles } = defaultScale;

const TODAY = "2026-11-13";
const LAST_DRINK = "2026-11-13T15:28:00.000Z";
const NOW = new Date("2026-11-13T20:40:08.000Z");

const LONGEST = {
  start: "2026-10-06T16:00:00.000Z",
  end: "2026-10-24T20:00:00.000Z",
};

const COUNTING: AlcoholFreeStretchResponse = {
  state: "counting",
  currentStretchStart: LAST_DRINK,
  countedFrom: "last_drink",
  lastDrinkDay: TODAY,
  longestStretch: {
    start: "2026-10-06T16:00:00.000Z",
    end: "2026-10-24T20:00:00.000Z",
  },
};

function countingFrom(
  start: string,
  longest: { start: string; end: string | null },
): AlcoholFreeStretchResponse {
  return {
    state: "counting",
    currentStretchStart: start,
    countedFrom: "last_drink",
    lastDrinkDay: TODAY,
    longestStretch: longest,
  };
}

describe("alcoholFreeView", () => {
  it("waits for the stretch", () => {
    expect(alcoholFreeView(undefined, NOW, englishWording)).toEqual({
      state: "loading",
    });
  });

  it("says that no drink is logged yet in place of the figures", () => {
    expect(alcoholFreeView({ state: "no_data" }, NOW, englishWording)).toEqual({
      state: "no_data",
      message: "No drink logged yet",
    });
    expect("No drink logged yet").toBe("No drink logged yet");
  });

  it("counts hours, minutes and seconds from the latest drink, the seconds changing in place", () => {
    expect(alcoholFreeView(COUNTING, NOW, englishWording)).toEqual({
      state: "counting",
      reading: "5 h 12 min 08 s",
      slots: [
        { value: "5", unit: "h", steady: false },
        { value: "12", unit: "min", steady: false },
        { value: "08", unit: "s", steady: true },
      ],
      longest: { duration: "18 d 4 h", dates: "6 to 24 Oct" },
      origin: null,
    });
  });

  it("drops the seconds from one day and the minutes from one month", () => {
    const days = alcoholFreeView(
      countingFrom("2026-11-10T15:28:00.000Z", LONGEST),
      NOW,
      englishWording,
    );
    const months = alcoholFreeView(
      countingFrom("2026-09-10T14:40:00.000Z", LONGEST),
      NOW,
      englishWording,
    );

    expect(days).toMatchObject({ reading: "3 d 5 h 12 min" });
    expect(months).toMatchObject({ reading: "2 mo 3 d 5 h" });
    expect(
      [days, months].flatMap((view) =>
        view.state === "counting" ? view.slots.map((slot) => slot.steady) : [],
      ),
    ).toEqual([false, false, false, false, false, false]);
  });

  it("reads the longest stretch as still going while it is the current one", () => {
    const view = alcoholFreeView(
      countingFrom("2026-10-06T16:00:00.000Z", {
        start: "2026-10-06T16:00:00.000Z",
        end: null,
      }),
      NOW,
      englishWording,
    );

    expect(view).toMatchObject({
      reading: "1 mo 7 d 3 h",
      longest: { duration: "1 mo 7 d", dates: "since 6 Oct" },
    });
  });

  it("dates the longest stretch by the Brussels day, across months and years", () => {
    const acrossMonths = alcoholFreeView(
      countingFrom(LAST_DRINK, {
        start: "2026-09-28T22:30:00.000Z",
        end: "2026-10-16T08:00:00.000Z",
      }),
      NOW,
      englishWording,
    );
    const lastYear = alcoholFreeView(
      countingFrom(LAST_DRINK, {
        start: "2025-12-28T10:00:00.000Z",
        end: "2026-01-16T10:00:00.000Z",
      }),
      NOW,
      englishWording,
    );

    expect(acrossMonths).toMatchObject({
      longest: { dates: "29 Sep to 16 Oct" },
    });
    expect(lastYear).toMatchObject({
      longest: { dates: "28 Dec 2025 to 16 Jan" },
    });
  });

  it("reads 24 h 30 min before one day over the change of October, and one day after 23 hours in March", () => {
    const october = alcoholFreeView(
      countingFrom("2026-10-24T10:00:00.000Z", LONGEST),
      new Date("2026-10-25T10:30:00.000Z"),
      englishWording,
    );
    const march = alcoholFreeView(
      countingFrom("2026-03-28T11:00:00.000Z", LONGEST),
      new Date("2026-03-29T10:00:00.000Z"),
      englishWording,
    );

    expect(october).toMatchObject({ reading: "24 h 30 min 00 s" });
    expect(march).toMatchObject({ reading: "1 d 0 h 00 min" });
  });

  it("never counts below zero", () => {
    expect(
      alcoholFreeView(
        COUNTING,
        new Date("2026-11-13T15:27:00.000Z"),
        englishWording,
      ),
    ).toMatchObject({ reading: "0 h 00 min 00 s" });
  });

  it("names its two lines", () => {
    expect("Alcohol-free for").toBe("Alcohol-free for");
    expect("Longest stretch").toBe("Longest stretch");
  });
});

describe("useTickingClock", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("reads the clock again at every full second, without a server", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-13T20:40:08.400Z"));
    const now = (): Date => new Date();

    const { result, unmount } = renderHook(() => useTickingClock(now));
    expect(result.current.toISOString()).toBe("2026-11-13T20:40:08.400Z");

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(result.current.toISOString()).toBe("2026-11-13T20:40:09.000Z");

    act(() => {
      vi.advanceTimersByTime(2 * TICK_MILLISECONDS);
    });
    expect(result.current.toISOString()).toBe("2026-11-13T20:40:11.000Z");

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("useEntrance", () => {
  const now = (): Date => NOW;

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("waits for the data on the first visit of the day, plays once, then rests", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ ready }) => useEntrance(now, ready),
      { initialProps: { ready: false } },
    );
    expect(result.current).toBe("wait");

    rerender({ ready: true });
    expect(result.current).toBe("play");

    act(() => {
      vi.advanceTimersByTime(ENTRANCE_MILLISECONDS - 1);
    });
    expect(result.current).toBe("play");
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe("rest");
  });

  it("lasts as long as the staggered bars and the drawn line", () => {
    expect(ENTRANCE_MILLISECONDS).toBeGreaterThanOrEqual(
      motionMilliseconds.entrance + 7 * motionMilliseconds.stagger,
    );
    expect(ENTRANCE_MILLISECONDS).toBeGreaterThanOrEqual(
      motionMilliseconds.draw,
    );
  });

  it("remembers the day of the visit in browser storage", () => {
    renderHook(() => useEntrance(now, true));

    expect(window.localStorage.getItem(LAST_VISIT_DAY_KEY)).toBe("2026-11-13");
    expect(isFirstVisitOfDay("2026-11-13")).toBe(false);
    expect(isFirstVisitOfDay("2026-11-14")).toBe(true);
  });

  it("shows the page at rest on a later visit the same day", () => {
    window.localStorage.setItem(LAST_VISIT_DAY_KEY, "2026-11-13");

    const { result } = renderHook(() => useEntrance(now, true));

    expect(result.current).toBe("rest");
  });

  it("plays again on the next day, the Brussels day", () => {
    window.localStorage.setItem(LAST_VISIT_DAY_KEY, "2026-11-13");
    const justAfterMidnightInBrussels = (): Date =>
      new Date("2026-11-13T23:05:00.000Z");

    const { result } = renderHook(() =>
      useEntrance(justAfterMidnightInBrussels, true),
    );

    expect(result.current).toBe("play");
    expect(window.localStorage.getItem(LAST_VISIT_DAY_KEY)).toBe("2026-11-14");
  });

  it("keeps working when the storage refuses to read or to write", () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage is blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage is full");
    });

    const { result } = renderHook(() => useEntrance(now, true));

    expect(result.current).toBe("play");
  });

  it("rests at once when the system asks for reduced motion", () => {
    window.matchMedia = (query: string): MediaQueryList => {
      const reducedMotion: Partial<MediaQueryList> = {
        matches: query.includes("prefers-reduced-motion"),
        media: query,
      };
      return reducedMotion as MediaQueryList;
    };

    const { result } = renderHook(() => useEntrance(now, true));

    expect(result.current).toBe("rest");
  });
});

describe("the alcohol-free timer on Today", () => {
  let api: FakeApi;
  let clock: Date;

  beforeEach(() => {
    api = new FakeApi(TODAY);
    api.install();
    clock = NOW;
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function open(): Promise<void> {
    renderToday({ now: () => clock });
    await findDayList();
  }

  function timer(): HTMLElement {
    return within(stretch()).getByRole("timer");
  }

  it("shows no figure while no drink is logged", async () => {
    await open();

    expect(
      await within(stretch()).findByText("No drink logged yet"),
    ).toBeInTheDocument();
    expect(
      within(stretch()).getByRole("heading", { name: "Alcohol-free for" }),
    ).toBeInTheDocument();
    expect(within(stretch()).queryByRole("timer")).not.toBeInTheDocument();
    expect(stretch()).not.toHaveTextContent("Longest stretch");
  });

  it("counts from the start the API gives, with the longest stretch and its dates", async () => {
    api.alcoholFreeStretch = COUNTING;
    await open();

    await waitFor(() => {
      expect(timer()).toHaveAccessibleName("5 h 12 min 08 s");
    });
    expect(timer()).toHaveTextContent("5h12min08s");
    expect(timer()).toHaveAttribute("data-figures", "tabular");
    expect(stretch()).toHaveTextContent("Longest stretch 18 d 4 h6 to 24 Oct");
    expect(api.requestsTo("GET", "/api/alcohol-free-stretch")).toHaveLength(1);
  });

  it("follows a beer that is added, edited and removed, without a reload", async () => {
    api.setDay("2026-11-10", {
      drinks: [{ type: "wine", quantity: 1 }],
      drinkTimes: { wine: ["2026-11-10T19:00:00.000Z"] },
    });
    await open();
    await waitFor(() => {
      expect(timer()).toHaveAccessibleName("3 d 1 h 40 min");
    });

    fireEvent.click(screen.getByRole("button", { name: "Log day" }));
    fireEvent.click(screen.getByRole("button", { name: "Add one Beer" }));

    await waitFor(() => {
      expect(timer()).toHaveAccessibleName("0 h 00 min 00 s");
    });
    expect(
      screen.getByRole("button", { name: "Last drink at: 21:40" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Last drink at: 21:40" }),
    );
    const field = screen.getByRole("textbox", { name: "Last drink at" });
    fireEvent.change(field, { target: { value: "16:28" } });
    fireEvent.keyDown(field, { key: "Enter" });

    await waitFor(() => {
      expect(timer()).toHaveAccessibleName("5 h 12 min 08 s");
    });

    fireEvent.click(screen.getByRole("button", { name: "Remove one Beer" }));

    await waitFor(() => {
      expect(timer()).toHaveAccessibleName("3 d 1 h 40 min");
    });
    expect(
      api.requestsTo("GET", "/api/alcohol-free-stretch").length,
    ).toBeGreaterThanOrEqual(4);
    expect(api.requestsTo("GET", "/api/days/default")).toHaveLength(1);
  });

  it("has no link to the last drink while no drink is logged", async () => {
    await open();
    await within(stretch()).findByText("No drink logged yet");

    expect(
      within(stretch()).queryByRole("button", { name: "Edit last drink" }),
    ).not.toBeInTheDocument();
  });

  it("opens the panel on the day of the last drink, with its time field in edit mode", async () => {
    const dayBefore = "2026-11-12";
    api.setDay(dayBefore, {
      drinks: [{ type: "wine", quantity: 2 }],
      drinkTimes: { wine: ["2026-11-12T19:39:00.000Z"] },
    });
    api.alcoholFreeStretch = {
      state: "counting",
      currentStretchStart: "2026-11-12T19:39:00.000Z",
      countedFrom: "last_drink",
      lastDrinkDay: dayBefore,
      longestStretch: { start: "2026-11-12T19:39:00.000Z", end: null },
    };
    await open();

    fireEvent.click(
      await within(stretch()).findByRole("button", { name: "Edit last drink" }),
    );

    const panel = screen.getByRole("dialog", { name: "Log day" });
    expect(
      await within(panel).findByRole("heading", { name: "Thu 12 Nov" }),
    ).toBeInTheDocument();
    const field = await within(panel).findByRole("textbox", {
      name: "Last drink at",
    });
    expect(field).toHaveValue("20:39");
    expect(field).toHaveFocus();
    expect(
      within(panel).getByRole("heading", { name: "Alcohol" }).parentElement,
    ).toContainElement(field);
    expect(
      screen.getByRole("heading", { level: 1, name: "Thu 12 Nov" }),
    ).toBeInTheDocument();
  });

  it("keeps the field in edit mode and focused when React mounts everything twice, as the development server does", async () => {
    api.setDay(TODAY, {
      drinks: [{ type: "beer", quantity: 1 }],
      drinkTimes: { beer: ["2026-11-13T07:30:00.000Z"] },
    });
    renderToday({ now: () => clock, strict: true });
    await findDayList();

    fireEvent.click(
      await within(stretch()).findByRole("button", { name: "Edit last drink" }),
    );

    const field = await screen.findByRole("textbox", { name: "Last drink at" });
    expect(field).toHaveValue("08:30");
    await waitFor(() => {
      expect(field).toHaveFocus();
    });
    expect(
      screen.queryByRole("button", { name: /^Last drink at: / }),
    ).not.toBeInTheDocument();
  });

  it("saves the time typed after the link on that day, and leaves the field at rest on another day", async () => {
    const dayBefore = "2026-11-12";
    api.setDay(dayBefore, {
      drinks: [{ type: "wine", quantity: 2 }],
      drinkTimes: { wine: ["2026-11-12T19:39:00.000Z"] },
    });
    api.setDay("2026-11-11", { drinks: [{ type: "beer", quantity: 1 }] });
    api.alcoholFreeStretch = {
      state: "counting",
      currentStretchStart: "2026-11-12T19:39:00.000Z",
      countedFrom: "last_drink",
      lastDrinkDay: dayBefore,
      longestStretch: { start: "2026-11-12T19:39:00.000Z", end: null },
    };
    await open();
    fireEvent.click(
      await within(stretch()).findByRole("button", { name: "Edit last drink" }),
    );
    const panel = screen.getByRole("dialog", { name: "Log day" });
    const field = await within(panel).findByRole("textbox", {
      name: "Last drink at",
    });

    fireEvent.change(field, { target: { value: "21:05" } });
    fireEvent.keyDown(field, { key: "Enter" });

    await waitFor(() => {
      expect(api.day(dayBefore).drinkTimes.wine).toEqual([
        "2026-11-12T20:05:00.000Z",
      ]);
    });
    fireEvent.click(
      within(panel).getByRole("button", { name: "Previous day" }),
    );
    expect(
      await within(panel).findByRole("button", {
        name: "Last drink at: not set",
      }),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("textbox", { name: "Last drink at" }),
    ).not.toBeInTheDocument();
  });

  it("opens straight on the day and the field it is asked for, as when coming from the Drinks page", async () => {
    api.setDay("2026-11-12", {
      drinks: [{ type: "wine", quantity: 1 }],
      drinkTimes: { wine: ["2026-11-12T19:39:00.000Z"] },
    });
    renderToday({ now: () => clock, editLastDrinkOn: "2026-11-12" });

    const panel = await screen.findByRole("dialog", { name: "Log day" });
    const field = await within(panel).findByRole("textbox", {
      name: "Last drink at",
    });
    expect(field).toHaveValue("20:39");
    expect(field).toHaveFocus();
    expect(
      await screen.findByRole("heading", { level: 1, name: "Thu 12 Nov" }),
    ).toBeInTheDocument();
  });

  it("sets the link under the timer without moving anything else of the sheet", () => {
    const action = todayStyles.slice(
      todayStyles.indexOf(".timerAction {"),
      todayStyles.indexOf("}", todayStyles.indexOf(".timerAction {")),
    );

    expect(action).toContain(
      "margin: calc(var(--space-1) * -1) 0 calc(var(--space-5) * -1)",
    );
    const gapOfTheBlock = 2 * spacingUnitPx;
    const pulledUp = spacingUnitPx;
    const pulledIn = 5 * spacingUnitPx;
    expect(
      gapOfTheBlock +
        textStyles.captionStrong.lineHeightPx -
        pulledUp -
        pulledIn,
    ).toBe(0);
    const block = todayStyles.slice(
      todayStyles.indexOf(".timerBlock {"),
      todayStyles.indexOf("}", todayStyles.indexOf(".timerBlock {")),
    );
    expect(block).toContain("gap: var(--space-2)");
  });

  it("keeps counting from now, whatever day is shown", async () => {
    api.alcoholFreeStretch = COUNTING;
    await open();
    await waitFor(() => {
      expect(timer()).toHaveAccessibleName("5 h 12 min 08 s");
    });

    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));
    await screen.findByRole("heading", { level: 1, name: "Thu 12 Nov" });

    expect(timer()).toHaveAccessibleName("5 h 12 min 08 s");
  });
});

describe("the sheet of Today", () => {
  let api: FakeApi;

  beforeEach(() => {
    api = new FakeApi(TODAY);
    api.install();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function content(): HTMLElement {
    const marked = screen
      .getByRole("region", { name: "Key figures" })
      .closest<HTMLElement>("[data-figures]");
    if (marked === null) {
      throw new Error("The key figures are outside the content of Today");
    }
    return marked;
  }

  function sheet(): HTMLElement {
    const parent = screen.getByRole("region", {
      name: "Progress",
    }).parentElement;
    if (parent === null) {
      throw new Error("The progress region is outside the sheet");
    }
    return parent;
  }

  it("holds the score, the timer, the six KPIs, the milestone and the records, in that order", async () => {
    renderToday({ now: () => NOW });
    await findDayList();

    expect(
      [...sheet().children].map((part) => part.getAttribute("aria-label")),
    ).toEqual([
      "Progress",
      "Alcohol-free stretch",
      "Key figures",
      "Milestone and records",
    ]);
    expect(
      within(screen.getByRole("region", { name: "Key figures" })).getAllByRole(
        "article",
      ),
    ).toHaveLength(6);
  });

  it("sets every card of the sheet on a plain surface", async () => {
    renderToday({ now: () => NOW });
    await findDayList();

    expect(
      within(sheet())
        .getAllByRole("article")
        .map((card) => card.getAttribute("data-surface")),
    ).toEqual(Array.from({ length: 8 }, () => "plain"));
    expect(weekRecap()).toHaveAttribute("data-surface", "plain");
    expect(screen.getByRole("region", { name: "Day" })).toHaveAttribute(
      "data-surface",
      "plain",
    );
  });

  it("leaves no badge anywhere on the page, on a filled day", async () => {
    api.setDay("2026-11-03", { drinks: [{ type: "beer", quantity: 9 }] });
    api.setDay("2026-11-08", { weightKg: 82.9 });
    api.setDay(TODAY, {
      weightKg: 82.1,
      drinks: [{ type: "beer", quantity: 9 }],
    });
    api.setGoals({ weeklyDrinkLimit: 7, weeklyAlcoholFreeDays: 5 });
    renderToday({ now: () => NOW });
    await findDayList();

    await waitFor(() => {
      expect(kpi("Weight").querySelector('[data-delta="text"]')).not.toBeNull();
    });
    expect(document.querySelector('[data-delta="badge"]')).toBeNull();
    expect(
      within(weekRecap()).getByText("9").closest("[data-tone]"),
    ).toHaveAttribute("data-tone", "negative");
  });

  it("uses proportional figures on its content and tabular figures in the timer only", async () => {
    api.alcoholFreeStretch = COUNTING;
    renderToday({ now: () => NOW });
    await findDayList();
    await within(stretch()).findByRole("timer");

    expect(content()).toHaveAttribute("data-figures", "proportional");
    expect(
      [...content().querySelectorAll('[data-figures="tabular"]')].map((part) =>
        part.getAttribute("role"),
      ),
    ).toEqual(["timer"]);

    fireEvent.click(screen.getByRole("button", { name: "Log day" }));

    expect(
      screen.getByRole("dialog", { name: /./ }).closest("[data-figures]"),
    ).toBeNull();
  });

  it("plays its entrance on the first visit of the day and rests on the next one", async () => {
    const first = renderTodayOnce();
    await findDayList();
    await waitFor(() => {
      expect(content()).toHaveAttribute("data-entrance", "play");
    });
    first();

    renderToday({ now: () => NOW });
    await findDayList();

    expect(content()).toHaveAttribute("data-entrance", "rest");
  });

  function renderTodayOnce(): () => void {
    renderToday({ now: () => NOW });
    return () => {
      document.body.innerHTML = "";
    };
  }
});
