import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { goalsSchema } from "@lifeos/contracts";
import { FakeApi } from "../../test/fake-api";
import { leftoverEnglishIn } from "../../test/leftover-english";
import {
  fillDrinks,
  fillSleep,
  renderStyled,
  STUDIO_TODAY,
  type StyledPage,
} from "../../test/studio-fixtures";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../test/viewport";

let api: FakeApi;

const STUDIO: StyledPage = { styleId: "studio" };

const openTab = (): string | null =>
  screen.getByRole("tab", { selected: true }).textContent;

const partsNamed = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
];

const headingsIn = (main: HTMLElement): readonly (string | null)[] =>
  within(main)
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);

async function opened(
  path = "/areas/sleep",
  page: Partial<StyledPage> = {},
): Promise<{ main: HTMLElement; router: ReturnType<typeof renderStyled> }> {
  const router = renderStyled(api, path, { ...STUDIO, ...page });
  const main = await screen.findByRole("main");
  await screen.findByRole("tablist");
  await vi.waitFor(() => {
    expect(main).not.toHaveTextContent(/Loading…|Chargement/);
    expect(within(main).getAllByRole("figure").length).toBeGreaterThan(0);
  });
  return { main, router };
}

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

describe("Sleep in tabs", () => {
  it("has the title, the night and the way to another night, then four tabs with their value", async () => {
    const { main } = await opened();
    const header = main.querySelector("header");

    expect(header).toHaveTextContent(
      "SleepNight of Tuesday 17 to Wednesday 18 NovemberGo to a night",
    );
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Last night 7 h 12 min ",
      "Duration 7 h 12 min avg 6 nights",
      "Stages 1 h 30 min deep last night",
      "Schedule 22:45 asleep",
    ]);
    expect(openTab()).toMatch(/^Last night/);
    expect(partsNamed("mini-stages")).toHaveLength(1);
    expect(partsNamed("mini-matrix")).toHaveLength(1);
    expect(partsNamed("mini-stacks")).toHaveLength(1);
    expect(partsNamed("mini-ranges")).toHaveLength(1);
  });

  it("keeps the main menu in the sidebar, with no pages of Sleep", async () => {
    await opened();

    expect(screen.getByRole("navigation", { name: "Main" })).toBeVisible();
    expect(
      screen.queryByRole("navigation", { name: "Sleep pages" }),
    ).toBeNull();
    expect(screen.queryByRole("group", { name: "Choose a night" })).toBeNull();
  });

  it("opens on Last night: the night, night by night, its stages, then the scores and the hours", async () => {
    const { main } = await opened();

    expect(headingsIn(main)).toEqual([
      "You slept",
      "Night by night",
      "Last night",
      "Score every night",
      "Hours per night",
      "Score per week",
    ]);
    expect(main.querySelectorAll('[data-part="night"]')).toHaveLength(7);
    const dial = partsNamed("dial-figure")[0];
    for (const fact of [
      "You slept",
      "7 h 12 min",
      "22:45 → 06:19",
      "Score 80",
      "+4 vs 28-night avg",
      "Best in 10 nights",
    ]) {
      expect(dial).toHaveTextContent(fact);
    }
    expect(
      within(main).getByRole("img", {
        name: "24-hour dial: asleep 22:45, up 06:19, 7 h 12 min",
      }),
    ).toBeInTheDocument();
  });

  it("compares the stages of the night with 7 nights by default, without chips, and with the night before on request", async () => {
    const { main } = await opened();
    const stages = within(main).getByRole("region", { name: "Last night" });
    const readings = (): (string | null)[] =>
      [...stages.querySelectorAll('[data-part="row-reading"]')].map(
        (reading) => reading.textContent,
      );

    expect(
      within(stages).getByRole("radio", { name: "7-night average" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(stages.querySelectorAll('[data-part="chip"]')).toHaveLength(0);
    expect(stages.querySelectorAll('[data-part="key-figure"]')).toHaveLength(0);
    expect(readings()[0]).toBe("6 n 20% (1 h 30) → last 20% (1 h 30)");
    expect(
      within(stages)
        .getAllByRole("radio")
        .map((radio) => radio.textContent),
    ).toEqual(["Prev", "7 n", "30 n"]);

    fireEvent.click(
      within(stages).getByRole("radio", { name: "Previous night" }),
    );

    expect(readings()[0]).toBe("Prev 20% (1 h 30) → last 20% (1 h 30)");
  });

  it("shows the 30 nights on request, and for the address of All nights", async () => {
    const { main } = await opened();

    fireEvent.click(
      within(main).getByRole("button", { name: "Show 30 nights" }),
    );
    expect(main.querySelectorAll('[data-part="night"]')).toHaveLength(30);
    fireEvent.click(
      within(main).getByRole("button", { name: "Show 7 nights" }),
    );
    await vi.waitFor(() => {
      expect(main.querySelectorAll('[data-part="night"]')).toHaveLength(7);
    });
  });

  it("grows the list below the seven nights and shrinks it back, under one time scale", async () => {
    const { main } = await opened();
    const names = (presence: string): string[] =>
      [
        ...main.querySelectorAll(
          `[data-part="night"][data-presence="${presence}"]`,
        ),
      ].map((row) => row.firstChild?.textContent ?? "");
    const hours = (): string[] =>
      [
        ...main.querySelectorAll<HTMLElement>(
          '[aria-hidden="true"] > div > span',
        ),
      ].map(
        (hour) =>
          `${hour.textContent} ${hour.style.getPropertyValue("--from")}`,
      );
    const seven = names("kept");
    const scale = hours();

    const toggle = within(main).getByRole("button", { name: "Show 30 nights" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);

    expect(names("kept")).toEqual(seven);
    expect(names("entering")).toHaveLength(23);
    expect(
      [...main.querySelectorAll('[data-part="night"]')]
        .slice(0, 7)
        .map((row) => row.firstChild?.textContent),
    ).toEqual(seven);
    expect(hours()).toEqual(scale);
    expect(
      within(main).getByRole("button", { name: "Show 7 nights" }),
    ).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(
      within(main).getByRole("button", { name: "Show 7 nights" }),
    );
    expect(names("leaving")).toHaveLength(23);
    expect(hours()).toEqual(scale);
    await vi.waitFor(() => {
      expect(names("leaving")).toHaveLength(0);
    });
    expect(
      [...main.querySelectorAll('[data-part="night"]')].map(
        (row) => row.firstChild?.textContent,
      ),
    ).toEqual(seven);
  });

  it("changes the list and the label at once with reduced motion", async () => {
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: true });
    const { main } = await opened();

    fireEvent.click(
      within(main).getByRole("button", { name: "Show 30 nights" }),
    );
    expect(
      main.querySelectorAll('[data-part="night"][data-presence="entering"]'),
    ).toHaveLength(0);
    expect(main.querySelectorAll('[data-part="night"]')).toHaveLength(30);

    fireEvent.click(
      within(main).getByRole("button", { name: "Show 7 nights" }),
    );
    expect(main.querySelectorAll('[data-part="night"]')).toHaveLength(7);
    expect(
      within(main).getByRole("button", { name: "Show 30 nights" }),
    ).toBeInTheDocument();
  });

  it("opens All nights on the 30 nights", async () => {
    const { main } = await opened("/areas/sleep?view=all-nights");

    expect(openTab()).toMatch(/^Last night/);
    expect(main.querySelectorAll('[data-part="night"]')).toHaveLength(30);
  });

  it("shows another night on request", async () => {
    const { main } = await opened();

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
    expect(headingsIn(main)).toContain("That night");
  });

  it("tells a night without a score and a night that was not recorded", async () => {
    const { main } = await opened();
    fireEvent.click(
      within(main).getByRole("button", { name: "Go to a night" }),
    );

    fireEvent.change(screen.getByLabelText("Night to show"), {
      target: { value: "2026-11-14" },
    });
    expect(partsNamed("dial-aside")[0]).toHaveTextContent("No score");
    fireEvent.change(screen.getByLabelText("Night to show"), {
      target: { value: "2026-11-13" },
    });
    expect(partsNamed("dial-figure")[0]).toHaveTextContent("Not recorded");
    expect(partsNamed("dial-aside")).toHaveLength(0);
    expect(partsNamed("dial-arc")).toHaveLength(0);
  });

  it.each([
    [
      "duration",
      "Duration",
      [
        "Average, 6 nights",
        "Hours every night",
        "Hours per night",
        "Missed this week",
      ],
    ],
    [
      "stages",
      "Stages",
      [
        "Deep sleep last night",
        "Stages, last 14 nights",
        "Deep sleep every night",
        "Deep sleep per night",
        "REM per night",
      ],
    ],
    [
      "schedule",
      "Schedule",
      [
        "Asleep last night",
        "Bed to wake, last 14 nights",
        "Bedtime every night",
        "Asleep per night",
        "Late nights per week",
      ],
    ],
  ] as const)("opens %s with its charts", async (view, name, headings) => {
    const { main } = await opened(`/areas/sleep?view=${view}`);

    expect(openTab()).toMatch(new RegExp(`^${name}`));
    expect(headingsIn(main)).toEqual(headings);
  });

  it("opens the former pages in the closest tab", async () => {
    await opened("/areas/sleep?view=rem");
    expect(openTab()).toMatch(/^Stages/);
  });

  it("moves between the tabs with their addresses, back and forward", async () => {
    const { router } = await opened();

    fireEvent.click(screen.getByRole("tab", { name: /^Schedule/ }));
    await vi.waitFor(() => {
      expect(router.state.location.search).toBe("?view=schedule");
    });
    expect(openTab()).toMatch(/^Schedule/);
    await router.navigate(-1);
    await vi.waitFor(() => {
      expect(openTab()).toMatch(/^Last night/);
    });
    expect(router.state.location.search).toBe("");
  });

  it("says when Garmin brought nothing yet", async () => {
    api = new FakeApi(STUDIO_TODAY);
    api.install();
    renderStyled(api, "/areas/sleep", STUDIO);

    expect(
      await screen.findByText("No Garmin data yet. Sync Garmin to import it."),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "Go to a night" })).toBeNull();
  });
});

const MARKED_DAYS = [
  {
    date: "2026-11-11",
    publicDays: [{ key: "armistice-day" as const, kind: "holiday" as const }],
    dayOff: true,
    outings: 1,
    alcoholicDrinks: 3,
  },
  {
    date: "2026-11-12",
    publicDays: [],
    dayOff: false,
    outings: 0,
    alcoholicDrinks: 2,
  },
  {
    date: "2026-11-15",
    publicDays: [],
    dayOff: true,
    outings: 0,
    alcoholicDrinks: 0,
  },
  {
    date: "2026-11-16",
    publicDays: [],
    dayOff: false,
    outings: 2,
    alcoholicDrinks: 1,
  },
];

function scoreMatrix(main: HTMLElement): HTMLElement {
  return within(main).getByRole("figure", { name: "Score every night" });
}

function readEveryNight(figure: HTMLElement): readonly string[] {
  const slider = within(figure).getByRole("slider");
  fireEvent.focus(slider);
  fireEvent.keyDown(slider, { key: "Home" });
  const count = Number(slider.getAttribute("aria-valuemax"));
  return Array.from({ length: count }, () => {
    const text = slider.getAttribute("aria-valuetext") ?? "";
    fireEvent.keyDown(slider, { key: "ArrowDown" });
    return text;
  });
}

describe("the score of every night", () => {
  it("stands alone with a round i, its chips, legend and line out of view", async () => {
    const { main } = await opened();
    const figure = scoreMatrix(main);
    const header = figure.querySelector<HTMLElement>(
      '[data-part="reveal-heading"]',
    );

    expect(header).not.toBeNull();
    expect(
      within(figure).getByRole("heading", { name: "Score every night" }),
    ).toBeVisible();
    expect(
      within(figure).getByRole("button", { name: "Key of the squares" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(figure.querySelector('[data-part="figure-chips"]')).toBeNull();
    expect(figure.querySelector('[data-part="chart-line"]')).toBeNull();
    expect(within(figure).queryByRole("list")).toBeNull();
  });

  it("reveals the 30-night average with its real count, the best and the 7 nights with theirs", async () => {
    const { main } = await opened();
    const figures = [
      ...scoreMatrix(main).querySelectorAll('[data-part="revealed"]'),
    ].map((figure) => figure.textContent);

    expect(figures).toEqual(["avg7628 n", "best80", "5 n78"]);
  });

  it("shows the figures on a tap of the header until the next tap", async () => {
    const { main } = await opened();
    const header = scoreMatrix(main).querySelector<HTMLElement>(
      '[data-part="reveal-heading"]',
    );
    const tap = (): void => {
      fireEvent(
        within(scoreMatrix(main)).getByRole("heading", {
          name: "Score every night",
        }),
        Object.assign(new MouseEvent("pointerup", { bubbles: true }), {
          pointerType: "touch",
        }),
      );
    };

    tap();
    expect(header).toHaveAttribute("data-shown", "true");
    tap();
    expect(header).toHaveAttribute("data-shown", "false");
  });

  it("holds the key in the box of the i: four levels, no score, not recorded and each marker", async () => {
    const { main } = await opened();
    fireEvent.focus(
      within(scoreMatrix(main)).getByRole("button", {
        name: "Key of the squares",
      }),
    );

    expect(
      screen.getByRole("note", { name: "Key of the squares" }),
    ).toHaveTextContent(
      [
        "Under 60",
        "60 to 79",
        "80 to 89",
        "90 and over",
        "No score",
        "Not recorded",
        "Public holiday or eve",
        "Day off",
        "Outing",
        "Alcoholic drinks",
      ].join(""),
    );
  });

  it("marks each night by the day it starts on, one marker by priority, every reason in its box", async () => {
    api.calendar.dayMarks = MARKED_DAYS;
    const { main } = await opened();
    const figure = scoreMatrix(main);

    expect(
      [
        ...figure.querySelectorAll<HTMLElement>('[data-part="night-marker"]'),
      ].map((icon) => icon.dataset["marker"]),
    ).toEqual(["star", "glass", "sun", "people"]);
    const readings = readEveryNight(figure);
    expect(readings).toContainEqual(
      expect.stringMatching(
        /^Thu 12 Nov: \d+ · Armistice Day · Day off · Outing · 3 drinks$/,
      ),
    );
    expect(readings).toContain("Fri 13 Nov: Not recorded · 2 drinks");
    expect(readings).toContainEqual(
      expect.stringMatching(/^Mon 16 Nov: \d+ · Day off$/),
    );
    expect(readings).toContainEqual(
      expect.stringMatching(/^Tue 17 Nov: 79 · 2 outings · 1 drink/),
    );
    expect(
      api.requestsTo("GET", "/api/calendar/day-marks")[0]?.query,
    ).toContain("from=2025-11-18&to=2026-11-17");
  });

  it("names the reasons and the key in French", async () => {
    api.calendar.dayMarks = MARKED_DAYS;
    const { main } = await opened("/areas/sleep", { language: "fr" });
    const figure = within(main).getByRole("figure", {
      name: "Score de chaque nuit",
    });

    expect(readEveryNight(figure)).toContainEqual(
      expect.stringMatching(/Armistice · Congé · Sortie · 3 verres$/),
    );
    fireEvent.focus(
      within(figure).getByRole("button", { name: "Légende des carrés" }),
    );
    expect(screen.getByRole("note")).toHaveTextContent(
      "Jour férié ou réveillonCongéSortieBoissons alcoolisées",
    );
    expect(
      [...figure.querySelectorAll('[data-part="revealed"]')].map(
        (each) => each.textContent,
      ),
    ).toEqual(["moy.7628 n", "record80", "5 n78"]);
  });
});

describe("the bottom row of Last night", () => {
  const bottomRow = (main: HTMLElement): HTMLElement | undefined =>
    [...main.querySelectorAll<HTMLElement>('[data-part="board-row"]')].at(-1);

  it("aligns the plots of the matrix and the two column charts when they stand side by side", async () => {
    const { main } = await opened();
    const row = bottomRow(main);

    expect(row).toHaveAttribute("data-plots", "aligned");
    expect(
      [...(row?.querySelectorAll("h2") ?? [])].map((h) => h.textContent),
    ).toEqual(["Score every night", "Hours per night", "Score per week"]);
    await vi.waitFor(() => {
      expect(row?.querySelectorAll('[data-fitted="true"]')).toHaveLength(2);
    });
    const [hours, weeks] = [
      ...(row?.querySelectorAll<HTMLElement>('[data-fitted="true"]') ?? []),
    ];
    expect(hours?.style.getPropertyValue("--plot-height")).not.toBe("");
    expect(hours?.style.getPropertyValue("--plot-height")).toBe(
      weeks?.style.getPropertyValue("--plot-height"),
    );
    expect(main.querySelectorAll('[data-plots="aligned"]')).toHaveLength(1);
  });

  it("leaves the stacked rows of the phone as they were", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    const { main } = await opened();

    expect(bottomRow(main)).not.toHaveAttribute("data-plots");
    expect(main.querySelectorAll('[data-fitted="true"]')).toHaveLength(0);
  });
});

describe("the sleep goals in the tabs", () => {
  it("say there is no target nor goal, and draw no target line, while none is set", async () => {
    const { main } = await opened("/areas/sleep?view=duration");

    expect(main).toHaveTextContent("No target");
    expect(partsNamed("target-line")).toHaveLength(0);
    expect(
      within(main).getByRole("region", { name: "Missed this week" }),
    ).toHaveTextContent("Missed this weekNo target");
  });

  it("draw the target of a night and add up what is missed this week", async () => {
    api.goals = goalsSchema.parse({
      nightlySleepMinutes: 480,
      bedtime: "22:30",
    });
    const { main } = await opened("/areas/sleep?view=duration");

    expect(main).toHaveTextContent("Target 8 h · met 0 of 29");
    expect(main).toHaveTextContent("−48 min a night");
    expect(partsNamed("target-line")).toHaveLength(1);
    expect(
      within(main).getByRole("region", { name: "Missed this week" }),
    ).toHaveTextContent("2 h 24 min under target");
  });

  it("colour the nights asleep after the bedtime goal, and count them a week", async () => {
    api.goals = goalsSchema.parse({ bedtime: "22:30" });
    const { main } = await opened("/areas/sleep?view=schedule");

    expect(main).toHaveTextContent("After 22:30");
    expect(
      main.querySelectorAll('[data-part="night-range"] [data-late="true"]')
        .length,
    ).toBeGreaterThan(0);
    expect(
      within(main).getByRole("figure", { name: "Late nights per week" }),
    ).toBeVisible();
  });

  it("show no late night and no goal without a bedtime goal", async () => {
    const { main } = await opened("/areas/sleep?view=schedule");

    expect(main.querySelectorAll('[data-late="true"]')).toHaveLength(0);
    expect(
      within(main).getByRole("region", { name: "Late nights per week" }),
    ).toHaveTextContent("Late nights per weekNo goal");
  });
});

describe("Sleep in tabs in French", () => {
  it("names its tabs and leaves no English", async () => {
    const french = "une phrase déjà écrite en français";
    api.insights.sleep = (api.insights.sleep ?? []).map((chart) => ({
      ...chart,
      insight:
        chart.insight === null
          ? null
          : {
              ...chart.insight,
              text: french,
              parts: [{ text: french, figure: false }],
            },
    }));
    const { main } = await opened("/areas/sleep", { language: "fr" });

    expect(
      screen.getAllByRole("tab").map((tab) => tab.textContent.split(" ")[0]),
    ).toEqual(["Dernière", "Durée", "Phases", "Horaires"]);
    expect(
      screen.getAllByRole("radio").map((radio) => radio.textContent),
    ).toEqual(["Veille", "7 n", "30 n"]);
    expect(leftoverEnglishIn(main)).toEqual([]);
  });
});

describe("Sleep in tabs on the phone", () => {
  it("has the four tabs, no floating bar and no list of pages", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    await opened("/areas/sleep?view=stages");

    expect(screen.getAllByRole("tab")).toHaveLength(4);
    expect(openTab()).toMatch(/^Stages/);
    expect(document.querySelector('[data-span="phone"]')).not.toBeNull();
    expect(
      screen.queryByRole("button", { name: "Show the page list" }),
    ).toBeNull();
  });
});
