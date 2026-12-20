import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../test/fake-api";
import { leftoverEnglishIn } from "../../test/leftover-english";
import {
  fillDrinks,
  fillSleep,
  monthOfDrinks,
  renderStyled,
  STUDIO_TODAY,
} from "../../test/studio-fixtures";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../test/viewport";
import { DRINKS_VIEWS } from "../features/areas/studio/drinks-views";
import { SLEEP_VIEWS } from "../features/areas/studio/sleep-views";

let api: FakeApi;

const studioWindow = (): HTMLElement | null =>
  document.querySelector('[data-style="studio"]');

async function settled(): Promise<HTMLElement> {
  const main = await screen.findByRole("main");
  await vi.waitFor(() => {
    expect(main).not.toHaveTextContent(/Loading…|Chargement/);
    expect(within(main).getAllByRole("heading").length).toBeGreaterThan(0);
  });
  return main;
}

const SERVER_ERROR = {
  error: { code: "internal_error", message: "Failed", issues: [] },
};

const requestedPath = (asked: RequestInfo | URL): string =>
  asked instanceof Request ? asked.url : String(asked);

const withoutIds = (html: string): string =>
  html.replace(/_r_[a-z0-9]+_/g, "id").replace(/ data-entrance="[a-z]+"/g, "");

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-18T12:00:00+01:00"),
  });
  api = new FakeApi(STUDIO_TODAY);
  fillDrinks(api);
  fillSleep(api);
  api.install();
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("the pages Studio does not redesign", () => {
  it.each([
    "/",
    "/statistics/insights",
    "/areas/body",
    "/areas/heart",
    "/areas/social",
    "/areas/gym",
    "/routines",
  ])("show %s exactly as Atlas does", async (path) => {
    renderStyled(api, path, { styleId: "atlas" });
    await settled();
    await vi.waitFor(() => {
      expect(screen.getByRole("main").querySelector('[aria-busy="true"]')).toBe(
        null,
      );
    });
    const stable = async (): Promise<string> => {
      let before = "";
      await vi.waitFor(
        () => {
          const now = withoutIds(screen.getByRole("main").innerHTML);
          const same = now === before;
          before = now;
          expect(same).toBe(true);
        },
        { interval: 80 },
      );
      return before;
    };
    const atlas = await stable();
    cleanup();

    renderStyled(api, path, { styleId: "studio" });
    await settled();
    expect(studioWindow()).toBeNull();
    await vi.waitFor(() => {
      expect(withoutIds(screen.getByRole("main").innerHTML)).toBe(atlas);
    });
  });

  it.each([
    "/",
    "/areas/body",
    "/routines",
    "/statistics/insights",
    "/settings",
  ])("keep the sidebar of Atlas on %s", async (path) => {
    const sidebar = (): string =>
      withoutIds(screen.getByRole("navigation", { name: "Main" }).outerHTML);
    renderStyled(api, path, { styleId: "atlas" });
    await settled();
    await screen.findByRole("button", { name: "Edit My calendar" });
    const atlas = sidebar();
    cleanup();

    renderStyled(api, path, { styleId: "studio" });
    await settled();
    await vi.waitFor(() => {
      expect(sidebar()).toBe(atlas);
    });
  });

  it.each([
    ["atlas", null],
    ["studio", "true"],
  ] as const)(
    "have in %s a band across the sidebar: %s",
    async (styleId, band) => {
      for (const path of ["/", "/areas/drinks"]) {
        renderStyled(api, path, { styleId });
        const main = await settled();
        expect(
          main.closest("[data-layout]")?.getAttribute("data-band") ?? null,
        ).toBe(band);
        cleanup();
      }
    },
  );

  it.each([
    ["atlas", null],
    ["studio", "hidden"],
  ] as const)(
    "leave in %s the scrollbar of the sidebar: %s",
    async (styleId, scrollbar) => {
      for (const width of [WIDE_VIEWPORT_WIDTH, NARROW_VIEWPORT_WIDTH]) {
        setViewportWidth(width);
        renderStyled(api, "/areas/drinks", { styleId });
        const main = await settled();
        expect(
          main
            .closest("[data-layout]")
            ?.getAttribute("data-sidebar-scrollbar") ?? null,
        ).toBe(scrollbar);
        cleanup();
      }
    },
  );

  it("keep the logo and the top bar of Atlas on Drinks", async () => {
    const frame = (): string[] =>
      [
        screen.getByRole("link", { name: "LifeOS" }),
        screen.getAllByRole("banner")[0] ?? document.body,
      ].map((part) => withoutIds(part.outerHTML));
    renderStyled(api, "/areas/drinks", { styleId: "atlas" });
    await settled();
    await screen.findByRole("button", { name: /^Account/ });
    const atlas = frame();
    cleanup();

    renderStyled(api, "/areas/drinks", { styleId: "studio" });
    await settled();
    await vi.waitFor(() => {
      expect(frame()).toEqual(atlas);
    });
    expect(studioWindow()).not.toBeNull();
  });
});

describe("Drinks in Studio", () => {
  it("opens on the overview: strip, sentence, chart, week, ring, month and thirty days", async () => {
    renderStyled(api, "/areas/drinks", { styleId: "studio" });
    const main = await settled();

    expect(
      within(main).getByRole("heading", { level: 1, name: "Drinks" }),
    ).toBeVisible();
    expect(within(main).getByText("Wednesday 18 November 2026")).toBeVisible();
    expect(
      within(
        within(main).getByRole("group", { name: "Choose a day" }),
      ).getAllByRole("button"),
    ).toHaveLength(14);
    expect(main.querySelector('[data-part="sentence"]')).toHaveTextContent(
      "You have been alcohol-free for 7 days and counted 3 alcohol-free days this week.",
    );
    expect(
      within(main)
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Drinks per week",
      "This week, day by day",
      "Alcohol-free",
      "November so far",
      "Last 30 days",
    ]);
    expect(
      [...main.querySelectorAll('[data-part="column"]')]
        .map((column) => column.getAttribute("data-state"))
        .slice(-3),
    ).toEqual(["plain", "highlighted", "in-progress"]);
    expect(main).toHaveTextContent("7 d15 h 00 min");
    expect(
      screen.getByRole("navigation", { name: "Drinks pages" }).textContent,
    ).toBe(
      "OverviewAlcohol, this monthDrinks 6Alcohol-free days 14Energy 1,290Other drinks, todayWater 1 LCoffee 1Soda 0 clBody, this monthWeight +0.2 kg",
    );
    expect(main).toHaveTextContent("Limit 2");
    expect(main).toHaveTextContent("Standard units11.8");
    expect(main).toHaveTextContent("L on average over 29 days");
  });

  it("leaves the units and the average water to their pages when the columns are narrow", async () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1008);
    renderStyled(api, "/areas/drinks", { styleId: "studio" });
    const main = await settled();

    expect(studioWindow()).toHaveAttribute("data-span", "regular");
    expect(main).not.toHaveTextContent("Standard units");
    expect(main).toHaveTextContent("1 L today, 1.5 L at most");
    vi.restoreAllMocks();
  });

  it("gives the two goals on their pages, and says when they are not set", async () => {
    renderStyled(api, "/areas/drinks?view=drinks", { styleId: "studio" });
    expect(await settled()).toHaveTextContent("Weekly limit2 drinks");
    cleanup();
    renderStyled(api, "/areas/drinks?view=alcohol-free", { styleId: "studio" });
    const free = await settled();
    expect(free).toHaveTextContent("Target 5");
    expect(free).toHaveTextContent("Weekly target5 days");
    cleanup();

    api.setGoals({ weeklyDrinkLimit: null, weeklyAlcoholFreeDays: null });
    for (const [view, text] of [
      ["drinks", "Weekly limitNot set"],
      ["alcohol-free", "Weekly targetNot set"],
    ] as const) {
      renderStyled(api, `/areas/drinks?view=${view}`, { styleId: "studio" });
      const main = await settled();
      await vi.waitFor(() => {
        expect(main).toHaveTextContent(text);
      });
      cleanup();
    }
  });

  it("follows the chosen day in the date, the sentence and the week, and leaves the month on today", async () => {
    renderStyled(api, "/areas/drinks", { styleId: "studio" });
    const main = await settled();

    fireEvent.click(
      within(main).getByRole("button", {
        name: "Tuesday 10 November: 3 drinks",
      }),
    );

    expect(within(main).getByText("Tuesday 10 November 2026")).toBeVisible();
    expect(main.querySelector('[data-part="sentence"]')).toHaveTextContent(
      /^On Tuesday 10 November, you had 3 drinks with/,
    );
    const week = within(main).getByRole("region", {
      name: "That week, day by day",
    });
    expect(within(week).getAllByRole("listitem")).toHaveLength(7);
    expect(week).toHaveTextContent("9 Nov to 15 Nov");
    expect(
      within(main).getByRole("region", { name: "November so far" }),
    ).toBeVisible();
  });

  it("keeps the open page in the address, and an unknown one opens the overview", async () => {
    const router = renderStyled(api, "/areas/drinks?view=water", {
      styleId: "studio",
    });
    const main = await settled();
    expect(
      within(main).getByRole("heading", { level: 1, name: "Water" }),
    ).toBeVisible();

    fireEvent.click(screen.getByRole("link", { name: /^Coffee/ }));
    await within(main).findByRole("heading", { level: 1, name: "Coffee" });
    expect(router.state.location.search).toBe("?view=coffee");
    fireEvent.click(screen.getByRole("link", { name: "Overview" }));
    await within(main).findByRole("heading", { level: 1, name: "Drinks" });
    expect(router.state.location.search).toBe("");

    cleanup();
    renderStyled(api, "/areas/drinks?view=lemonade", { styleId: "studio" });
    expect(
      within(await settled()).getByRole("heading", {
        level: 1,
        name: "Drinks",
      }),
    ).toBeVisible();
  });

  it("opens the goals, and the day of the last drink on Today", async () => {
    const router = renderStyled(api, "/areas/drinks", { styleId: "studio" });
    const main = await settled();

    fireEvent.click(within(main).getByRole("button", { name: "Edit goals" }));
    expect(
      await screen.findByRole("dialog", { name: "Goals" }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(main).getByRole("button", { name: "Edit last drink" }),
    );
    await vi.waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    });
  });

  it("says what it cannot know: no drink, no goal, no impact, a failed answer", async () => {
    api = new FakeApi(STUDIO_TODAY);
    api.setGoals({ weeklyDrinkLimit: null, weeklyAlcoholFreeDays: null });
    api.install();
    renderStyled(api, "/areas/drinks", { styleId: "studio" });
    const main = await settled();
    await vi.waitFor(() => {
      expect(main).toHaveTextContent("No alcoholic drink is logged yet.");
    });
    expect(main).toHaveTextContent("No drink logged yet");
    expect(
      within(main).queryByRole("button", { name: "Edit last drink" }),
    ).toBeNull();

    cleanup();
    api.drinkStatistics = monthOfDrinks({
      weightImpact: { monthKg: 0.2, withoutAlcohol: null, nextMonth: null },
    });
    renderStyled(api, "/areas/drinks?view=weight", { styleId: "studio" });
    await vi.waitFor(() => {
      expect(screen.getByRole("main")).toHaveTextContent(
        "The change without alcohol and the pace need more weights and more days.",
      );
    });
  });

  it("offers to retry when the server fails", async () => {
    const answer = globalThis.fetch;
    let failing = true;
    vi.stubGlobal(
      "fetch",
      (...request: Parameters<typeof fetch>): Promise<Response> =>
        failing && requestedPath(request[0]).includes("/api/weeks?")
          ? Promise.resolve(Response.json(SERVER_ERROR, { status: 500 }))
          : answer(...request),
    );
    renderStyled(api, "/areas/drinks", { styleId: "studio" });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load the drinks");
    failing = false;
    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    await vi.waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });

  it("puts the ring first and a bar of five tabs at the bottom on the phone", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderStyled(api, "/areas/drinks?view=energy", { styleId: "studio" });
    const main = await settled();
    const bar = within(main).getByRole("navigation", {
      name: "Drinks sections",
    });

    expect(
      within(bar)
        .getAllByRole("link")
        .map((tab) => [tab.textContent, tab.getAttribute("aria-current")]),
    ).toEqual([
      ["Overview", null],
      ["Alcohol", "page"],
      ["Water", null],
      ["Coffee", null],
      ["Weight", null],
    ]);
    fireEvent.click(within(bar).getByRole("link", { name: "Overview" }));
    await within(main).findByRole("heading", { level: 1, name: "Drinks" });
    expect(
      within(main).getAllByRole("heading", { level: 2 })[0],
    ).toHaveTextContent("Alcohol-free");
    expect(main.querySelector('[data-part="sentence"]')).toHaveTextContent(
      "You have been alcohol-free for 7 days with 1 L of water and 1 coffee today.",
    );
  });
});

describe("the day matrices and the dot columns in Studio", () => {
  const squaresIn = (main: HTMLElement): HTMLElement[] => [
    ...main.querySelectorAll<HTMLElement>('[data-part="matrix-day"]'),
  ];

  async function openedOn(path: string): Promise<HTMLElement> {
    renderStyled(api, path, { styleId: "studio" });
    return settled();
  }

  beforeEach(() => {
    api.statisticsStart = {
      chosen: "2026-10-19",
      firstDay: "2026-10-20",
      from: "2026-10-19",
    };
  });

  it.each([
    ["drinks", "Every day since 19 October"],
    ["alcohol-free", "Every day since 19 October"],
    ["water", "Every day since 19 October"],
    ["coffee", "Every day since 19 October"],
    ["soda", "Every day since 19 October"],
    ["weight", "Energy from alcohol and soda, every day since 19 October"],
  ])(
    "show on %s every day since the start of the statistics",
    async (view, title) => {
      const main = await openedOn(`/areas/drinks?view=${view}`);
      const squares = squaresIn(main);

      expect(within(main).getByRole("figure", { name: title })).toBeVisible();
      expect(squares).toHaveLength(31);
      expect(squares[0]).toHaveAttribute("data-mark", "missing");
      expect(
        squares.slice(1).map((square) => square.dataset["mark"]),
      ).not.toContain("missing");
      expect(squares.at(-1)).toHaveAttribute("data-today", "true");
    },
  );

  it.each([
    "/areas/drinks",
    "/areas/drinks?view=energy",
    ...SLEEP_VIEWS.map((view) => `/areas/sleep?view=${view}`),
  ])("leave %s as it was", async (path) => {
    const main = await openedOn(path);

    expect(squaresIn(main)).toHaveLength(0);
    expect(main.querySelector('[data-part="dot-column"]')).toBeNull();
  });

  it("mark the current stretch, and start after a later fresh start", async () => {
    const main = await openedOn("/areas/drinks?view=alcohol-free");
    expect(
      squaresIn(main).filter(({ dataset }) => dataset["mark"] === "stretch"),
    ).toHaveLength(8);
    cleanup();

    api.updates.freshStart = {
      ...api.updates.freshStart,
      categoryStarts: {
        ...api.updates.freshStart.categoryStarts,
        drinks: "2026-11-09",
      },
    };
    const later = await openedOn("/areas/drinks?view=water");
    await vi.waitFor(() => {
      expect(squaresIn(later)).toHaveLength(10);
    });
    expect(later).toHaveTextContent("Every day since 9 November");
  });

  it("read the days of Weight with the keyboard, both energies included", async () => {
    const main = await openedOn("/areas/drinks?view=weight");
    const reader = within(main).getByRole("slider");

    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "ArrowUp" });
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Tue 17 Nov: 140 kcal · alcohol 0 kcal, soda 140 kcal",
    );
    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Tue 10 Nov: 645 kcal · alcohol 645 kcal, soda 0 kcal",
    );
  });

  it("count the drinks of a week in dots on Drinks, against the limit", async () => {
    api.setGoals({ weeklyDrinkLimit: 3, weeklyAlcoholFreeDays: 5 });
    const main = await openedOn("/areas/drinks?view=drinks");
    const lastWeek = [...main.querySelectorAll('[data-part="dot-column"]')].at(
      -2,
    );

    expect(
      [...(lastWeek?.querySelectorAll("[data-mark]") ?? [])].map((dot) =>
        dot.getAttribute("data-mark"),
      ),
    ).toEqual(["dot-drink", "dot-drink", "dot-drink"]);
    expect(main).toHaveTextContent("Full column: 3 drinks, the limit");
    expect(main.querySelector('[data-part="column"]')).toBeNull();
  });
});

describe("Sleep in Studio", () => {
  it("opens on last night, and shows another night on request", async () => {
    renderStyled(api, "/areas/sleep", { styleId: "studio" });
    const main = await settled();

    expect(
      within(main).getByText("Night of Tuesday 17 to Wednesday 18 November"),
    ).toBeVisible();
    expect(
      within(main).getByRole("img", { name: "Sleep score: 80 of 100" }),
    ).toBeVisible();
    expect(main.querySelectorAll('[data-part="night"]')).toHaveLength(7);
    expect(main).toHaveTextContent("Score of 100");
    expect(main).not.toHaveTextContent("The number beside");

    fireEvent.click(
      within(main).getByRole("button", { name: "Go to a night" }),
    );
    const field = screen.getByLabelText("Night to show");
    expect(field).toHaveAttribute("min", "2026-10-20");
    expect(field).toHaveAttribute("max", STUDIO_TODAY);
    fireEvent.change(field, { target: { value: "2026-10-28" } });
    expect(
      within(main).getByText("Night of Tuesday 27 to Wednesday 28 October"),
    ).toBeVisible();
    expect(
      main.querySelector('[data-part="night"][data-current="true"]'),
    ).toHaveTextContent("Wed 28 Oct");
    expect(
      within(
        within(main).getByRole("group", { name: "Choose a night" }),
      ).getByRole("button", { pressed: true }),
    ).toHaveAccessibleName(/28 October/);
  });

  it("tells a night without a score and a night that was not recorded", async () => {
    renderStyled(api, "/areas/sleep", { styleId: "studio" });
    const main = await settled();

    fireEvent.click(
      within(main).getByRole("button", {
        name: "Night to Saturday 14 November: no score",
      }),
    );
    expect(main).toHaveTextContent("This night has no score.");
    expect(
      within(main).getByRole("img", { name: "No score for this night" }),
    ).toBeVisible();
    fireEvent.click(
      within(main).getByRole("button", {
        name: "Night to Friday 13 November: not recorded",
      }),
    );
    expect(main).toHaveTextContent(
      "No sleep is recorded for the night to Friday 13 November.",
    );
  });

  it("gives each stage its nights, its averages and its longest and shortest", async () => {
    renderStyled(api, "/areas/sleep?view=deep", { styleId: "studio" });
    const main = await settled();

    expect(
      within(main).getByRole("figure", { name: "Deep sleep per night" }),
    ).toBeVisible();
    expect(
      within(main)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual([
      "Last night",
      "7-night average",
      "30-night average",
      "Longest",
      "Shortest",
    ]);
  });

  it("says when Garmin brought nothing yet", async () => {
    api = new FakeApi(STUDIO_TODAY);
    api.install();
    renderStyled(api, "/areas/sleep", { styleId: "studio" });

    expect(
      await screen.findByText("No Garmin data yet. Sync Garmin to import it."),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "Go to a night" })).toBeNull();
  });
});

describe.each(["en", "fr"] as const)("the Studio pages in %s", (language) => {
  const VIEWS = [
    ...DRINKS_VIEWS.map((view) => ["drinks", view] as const),
    ...SLEEP_VIEWS.map((view) => ["sleep", view] as const),
  ];
  const WITH_SENTENCE = ["overview", "last-night"];

  it.each(VIEWS)("have no note under a chart on %s, %s", async (area, view) => {
    for (const width of [WIDE_VIEWPORT_WIDTH, NARROW_VIEWPORT_WIDTH]) {
      setViewportWidth(width);
      renderStyled(api, `/areas/${area}?view=${view}`, {
        styleId: "studio",
        language,
      });
      const main = await settled();

      for (const chart of main.querySelectorAll("figure")) {
        const drawing = chart.lastElementChild;
        expect(chart.children).toHaveLength(3);
        expect(chart.firstElementChild?.tagName).toBe("FIGCAPTION");
        expect(drawing?.querySelectorAll("p:not([aria-hidden])")).toHaveLength(
          0,
        );
        expect(chart.nextElementSibling?.tagName).not.toBe("P");
      }
      expect(main).not.toHaveTextContent(/Each bar runs|Chaque barre va/);
      cleanup();
    }
  });

  it.each(VIEWS)(
    "have their sentence in the header, or none, on %s, %s",
    async (area, view) => {
      renderStyled(api, `/areas/${area}?view=${view}`, {
        styleId: "studio",
        language,
      });
      const main = await settled();
      const sentences = [...main.querySelectorAll('[data-part="sentence"]')];
      const header = main.querySelector("header");

      expect(sentences).toHaveLength(WITH_SENTENCE.includes(view) ? 1 : 0);
      for (const sentence of sentences) {
        expect(header?.lastElementChild).toContainElement(
          sentence as HTMLElement,
        );
        expect(header?.nextElementSibling).toHaveAttribute("role", "group");
      }
    },
  );
});

describe("Studio in French", () => {
  const FRENCH = "une phrase déjà écrite en français";

  beforeEach(() => {
    for (const area of ["drinks", "sleep"] as const) {
      api.insights[area] = (api.insights[area] ?? []).map((chart) => ({
        ...chart,
        insight:
          chart.insight === null
            ? null
            : {
                ...chart.insight,
                text: FRENCH,
                parts: [{ text: FRENCH, figure: false }],
              },
      }));
    }
  });

  it.each([
    ...DRINKS_VIEWS.map((view) => ["drinks", view] as const),
    ...SLEEP_VIEWS.map((view) => ["sleep", view] as const),
  ])("leaves no English on %s, %s", async (area, view) => {
    for (const width of [WIDE_VIEWPORT_WIDTH, NARROW_VIEWPORT_WIDTH]) {
      setViewportWidth(width);
      renderStyled(api, `/areas/${area}?view=${view}`, {
        styleId: "studio",
        language: "fr",
      });
      const main = await settled();
      expect(studioWindow()?.closest("[lang]")).toBe(document.documentElement);
      expect(leftoverEnglishIn(main)).toEqual([]);
      const navigation = screen.queryByRole("navigation", {
        name: /^Pages de (Boissons|Sommeil)$/,
      })?.parentElement;
      expect(navigation == null).toBe(width === NARROW_VIEWPORT_WIDTH);
      expect(navigation ? leftoverEnglishIn(navigation) : []).toEqual([]);
      cleanup();
    }
    expect(
      api.requestsTo("GET", `/api/insights/${area}`).at(-1)?.query,
    ).toContain("language=fr");
  });

  it("leaves the Atlas pages in English, with their English sentences", async () => {
    renderStyled(api, "/areas/drinks", { styleId: "atlas", language: "fr" });
    const main = await settled();

    expect(
      within(main)
        .getByRole("heading", { level: 1, name: "Drinks" })
        .closest("[lang]"),
    ).toHaveAttribute("lang", "en");
    await vi.waitFor(() => {
      expect(
        api.requestsTo("GET", "/api/insights/drinks").at(-1)?.query,
      ).toContain("language=en");
    });
  });
});
