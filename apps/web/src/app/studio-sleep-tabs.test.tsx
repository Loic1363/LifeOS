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
