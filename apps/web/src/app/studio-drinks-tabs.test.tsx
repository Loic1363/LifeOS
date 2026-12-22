import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
import { addDays } from "../data";
import { DRINKS_TABS } from "../features/areas/studio/tabs/drinks-tabs";

let api: FakeApi;

const IN_TABS: StyledPage = { styleId: "studio", drinksLayout: "tabs" };
const FRENCH = "une phrase déjà écrite en français";

const tab = (name: RegExp): HTMLElement => screen.getByRole("tab", { name });

const openTab = (): string | null =>
  screen.getByRole("tab", { selected: true }).textContent;

const partsNamed = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
];

async function opened(
  path = "/areas/drinks",
  page: Partial<StyledPage> = {},
): Promise<{ main: HTMLElement; router: ReturnType<typeof renderStyled> }> {
  const router = renderStyled(api, path, { ...IN_TABS, ...page });
  const main = await screen.findByRole("main");
  await screen.findByRole("tablist");
  await vi.waitFor(() => {
    expect(main).not.toHaveTextContent(/Loading…|Chargement/);
    expect(main).not.toHaveTextContent("–");
    expect(partsNamed("matrix-day").length).toBeGreaterThan(0);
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

describe("Drinks in tabs", () => {
  it("has the title, the date and the last drink in its header, then the five tabs and the panel", async () => {
    const { main } = await opened();
    const header = main.querySelector("header");

    expect(header).toHaveTextContent(
      "DrinksWednesday 18 November 2026Edit last drink",
    );
    expect(header?.nextElementSibling?.firstElementChild).toHaveAttribute(
      "role",
      "tablist",
    );
    expect(screen.getAllByRole("tab").map((each) => each.textContent)).toEqual([
      "Alcohol 7 d 15 h without",
      "Water 1 L today",
      "Coffee 1 today",
      "Energy 1,290 kcal this month",
      "Weight +0.2 kg from alcohol",
    ]);
    expect(partsNamed("mini-columns")).toHaveLength(5);
    expect(main.querySelector('[data-part="sentence"]')).toBeNull();
    expect(main.querySelector('[data-part="path"]')).toBeNull();
    expect(screen.queryByRole("group", { name: "Choose a day" })).toBeNull();
  });

  it("gives each tab the color of its small chart for its hover: coral for drinks, slate for amounts", async () => {
    await opened();

    expect(
      screen.getAllByRole("tab").map((each) => each.dataset["accent"]),
    ).toEqual(["coral", "slate", "slate", "coral", "coral"]);
    expect(
      partsNamed("mini-columns").map((each) => each.dataset["tone"]),
    ).toEqual(["drinks", "amount", "amount", "drinks", "drinks"]);
  });

  it("leaves the sidebar on the main menu", async () => {
    await opened();
    const menu = screen.getByRole("navigation", { name: "Main" });

    expect(within(menu).getByRole("link", { name: "Today" })).toBeVisible();
    expect(within(menu).getByRole("link", { name: "Drinks" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.queryByRole("navigation", { name: "Drinks pages" }),
    ).toBeNull();
    expect(partsNamed("leads-to-pages")).toEqual([]);
  });

  it("opens on Alcohol: the counter, the days, the month and the three charts", async () => {
    const { main } = await opened();

    expect(
      within(main)
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Alcohol-free for",
      expect.stringMatching(/^Every day since /) as string,
      "Alcohol-free days per week",
      "Drinks per week",
      "Weight this month",
    ]);
    expect(screen.getByRole("timer")).toHaveTextContent("7 d15 h00 min");
    expect(
      screen.getByRole("img", { name: /^7 of 18 days · Longest 18 d 4 h/ })
        .children,
    ).toHaveLength(19);
    expect(
      screen.getByRole("img", {
        name: "7 of 18 days · Longest 18 d 4 h · 6 to 24 Oct",
      }),
    ).toBeInTheDocument();
    expect(partsNamed("counter")[0]).toHaveTextContent(
      "Longest 18 d 4 hYou match it on Sunday 29 November at 01:00",
    );
    expect(
      partsNamed("key-figure").map((figure) => figure.textContent),
    ).toEqual([
      "Drinks in November6−2 drinks · −25 %from 8 by 18 Oct · 11.8 standard units",
      "Alcohol-free days14 of 17 days logged3 this week",
      "Alcohol energy1,290 kcal0.17 kg of body weight",
    ]);
  });

  it.each(["alcohol", "water", "coffee", "energy", "weight"])(
    "keeps two chips at most and one short line under each title on %s",
    async (view) => {
      const { main } = await opened(
        view === "alcohol" ? undefined : `/areas/drinks?view=${view}`,
      );
      const blocks = [
        ...main.querySelectorAll<HTMLElement>(
          'figure, section, [data-part="key-figure"]',
        ),
      ];

      for (const block of blocks) {
        const own = (selector: string) =>
          [...block.querySelectorAll<HTMLElement>(selector)].filter(
            (element) =>
              element.parentElement?.closest(
                'figure, section, [data-part="key-figure"]',
              ) === block,
          );
        expect(own('[data-part="chip"]').length).toBeLessThanOrEqual(2);
        const lines = own(
          '[data-part="chart-line"], [data-part="insight"], [data-part="figure-line"]',
        );
        expect(lines.length).toBeLessThanOrEqual(1);
        for (const line of lines) {
          expect(line.textContent.length).toBeLessThanOrEqual(50);
        }
      }
      expect(
        main.querySelectorAll('[data-part="chip"]').length,
      ).toBeGreaterThan(0);
    },
  );

  it("writes the number of drinks in the squares of the days with drinks, and nowhere else", async () => {
    await opened();
    const days = partsNamed("matrix-day");

    expect(
      new Set(
        days
          .filter(({ dataset }) => dataset["mark"] === "drinks-three")
          .map((day) => day.textContent),
      ),
    ).toEqual(new Set(["3"]));
    expect(
      days
        .filter(({ dataset }) => dataset["mark"] !== "drinks-three")
        .every((day) => day.textContent === ""),
    ).toBe(true);
    expect(
      days.filter(({ dataset }) => dataset["mark"] === "stretch"),
    ).toHaveLength(8);
    cleanup();

    await opened("/areas/drinks?view=water");
    expect(
      partsNamed("matrix-day").every((day) => day.textContent === ""),
    ).toBe(true);
  });

  it("shows two weeks of 34 drinks, in dots beside the full column", async () => {
    api.setGoals({ weeklyDrinkLimit: 7, weeklyAlcoholFreeDays: 5 });
    for (let back = 3; back < 17; back += 1) {
      api.setDay(addDays(STUDIO_TODAY, -back), {
        drinks: [
          {
            type: "beer",
            sizeMl: 330,
            quantity: back % 7 === 0 ? 10 : 4,
            abvPercent: 5,
          },
        ],
      });
    }
    const { main } = await opened();
    const week = partsNamed("dot-column").at(-2);

    expect(week).toHaveTextContent("34");
    expect(week?.querySelectorAll('[data-mark="dot-drink"]')).toHaveLength(7);
    expect(week?.querySelectorAll('[data-mark="dot-over"]')).toHaveLength(27);
    expect(main).toHaveTextContent("Limit 7 · 7 left");
  });

  it("opens the goals from the weekly drinks, and says when none is set", async () => {
    await opened();
    fireEvent.click(screen.getByRole("button", { name: "Edit goals" }));
    expect(
      await screen.findByRole("dialog", { name: "Goals" }),
    ).toBeInTheDocument();
    cleanup();

    api.setGoals({ weeklyDrinkLimit: null, weeklyAlcoholFreeDays: null });
    const { main } = await opened();
    expect(main).toHaveTextContent("No limit");
    expect(main).toHaveTextContent("No target");
    expect(partsNamed("target-line")).toEqual([]);
  });
});

describe("the last drink", () => {
  it("opens on Today, on its day", async () => {
    const { router } = await opened();
    const button = screen.getByRole("button", { name: "Edit last drink" });

    expect(button).not.toHaveAttribute("aria-disabled");
    fireEvent.click(button);
    await vi.waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    });
  });

  it.each([
    [
      "en",
      "Edit last drink",
      "No alcoholic drink is logged yet, so there is none to edit.",
    ],
    [
      "fr",
      "Modifier le dernier verre",
      "Aucun verre d’alcool n’est encore noté\u00a0: il n’y en a pas à modifier.",
    ],
  ] as const)(
    "cannot be edited in %s when none was ever logged, and says why",
    async (language, label, reason) => {
      api = new FakeApi(STUDIO_TODAY);
      api.install();
      const router = renderStyled(api, "/areas/drinks", {
        ...IN_TABS,
        language,
      });
      const button = await screen.findByRole("button", { name: label });
      await vi.waitFor(() => {
        expect(button).toHaveAttribute("aria-disabled", "true");
      });

      expect(button).toHaveAttribute("title", reason);
      expect(button).toHaveAccessibleDescription(reason);
      fireEvent.click(button);
      expect(router.state.location.pathname).toBe("/areas/drinks");
      expect(tab(/^(Alcohol|Alcool)/)).toHaveTextContent(
        language === "en" ? "– no drink yet" : "– aucun verre",
      );
    },
  );
});

describe("the addresses of the tabs", () => {
  it("follow the open tab, and work with back and forward", async () => {
    const { router } = await opened();

    fireEvent.click(tab(/^Water/));
    await vi.waitFor(() => {
      expect(openTab()).toMatch(/^Water/);
    });
    expect(router.state.location.search).toBe("?view=water");
    fireEvent.keyDown(tab(/^Weight/), { key: " " });
    await vi.waitFor(() => {
      expect(router.state.location.search).toBe("?view=weight");
    });
    await router.navigate(-1);
    await vi.waitFor(() => {
      expect(openTab()).toMatch(/^Water/);
    });
    await router.navigate(-1);
    await vi.waitFor(() => {
      expect(openTab()).toMatch(/^Alcohol/);
    });
    expect(router.state.location.search).toBe("");
    await router.navigate(1);
    await vi.waitFor(() => {
      expect(openTab()).toMatch(/^Water/);
    });
  });

  it.each([
    ["alcohol", /^Alcohol/],
    ["overview", /^Alcohol/],
    ["drinks", /^Alcohol/],
    ["alcohol-free", /^Alcohol/],
    ["soda", /^Energy/],
    ["energy", /^Energy/],
    ["water", /^Water/],
    ["coffee", /^Coffee/],
    ["weight", /^Weight/],
    ["lemonade", /^Alcohol/],
  ])("open the closest tab from ?view=%s", async (view, name) => {
    await opened(`/areas/drinks?view=${view}`);

    expect(openTab()).toMatch(name);
  });

  it.each([
    ["alcohol", "Drinks"],
    ["energy", "Energy"],
    ["water", "Water"],
    ["coffee", "Coffee"],
    ["weight", "Weight"],
  ])(
    "open the closest page of the sidebar layout from ?view=%s",
    async (view, title) => {
      renderStyled(api, `/areas/drinks?view=${view}`, {
        styleId: "studio",
        drinksLayout: "sidebar",
      });

      expect(
        await screen.findByRole("heading", { level: 1, name: title }),
      ).toBeVisible();
      expect(
        screen.getByRole("navigation", { name: "Drinks pages" }),
      ).toBeVisible();
      expect(screen.queryByRole("tablist")).toBeNull();
    },
  );
});

describe.each([WIDE_VIEWPORT_WIDTH, NARROW_VIEWPORT_WIDTH])(
  "the tabs at %i px",
  (width) => {
    beforeEach(() => {
      setViewportWidth(width);
    });

    it.each(DRINKS_TABS)("leave no English in French on %s", async (view) => {
      api.insights.drinks = (api.insights.drinks ?? []).map((chart) => ({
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
      const { main } = await opened(`/areas/drinks?view=${view}`, {
        language: "fr",
      });

      expect(leftoverEnglishIn(main)).toEqual([]);
      expect(
        api.requestsTo("GET", "/api/insights/drinks").at(-1)?.query,
      ).toContain("language=fr");
    });

    it.each(DRINKS_TABS)("have no note under a chart on %s", async (view) => {
      const { main } = await opened(`/areas/drinks?view=${view}`);

      for (const chart of main.querySelectorAll("figure")) {
        const drawing = chart.lastElementChild;
        expect(chart.children).toHaveLength(3);
        expect(drawing?.querySelectorAll("p:not([aria-hidden])")).toHaveLength(
          0,
        );
        expect(chart.nextElementSibling?.tagName).not.toBe("P");
      }
    });
  },
);

describe("Drinks in tabs on the phone", () => {
  it("has the five tabs, no floating bar and no list of pages", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    const { main } = await opened("/areas/drinks?view=coffee");

    expect(screen.getAllByRole("tab")).toHaveLength(5);
    expect(openTab()).toMatch(/^Coffee/);
    expect(
      screen.queryByRole("navigation", { name: "Drinks sections" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Show the page list" }),
    ).toBeNull();
    expect(within(main).queryByText("Mon")).toBeNull();
  });
});

describe("a failed answer", () => {
  it("can be asked again", async () => {
    const answer = globalThis.fetch;
    let failing = true;
    vi.stubGlobal(
      "fetch",
      (...request: Parameters<typeof fetch>): Promise<Response> => {
        const [asked] = request;
        const path = asked instanceof Request ? asked.url : String(asked);
        return failing && path.includes("/api/weeks?")
          ? Promise.resolve(
              Response.json(
                {
                  error: {
                    code: "internal_error",
                    message: "Failed",
                    issues: [],
                  },
                },
                { status: 500 },
              ),
            )
          : answer(...request);
      },
    );
    renderStyled(api, "/areas/drinks", IN_TABS);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load the drinks");
    failing = false;
    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    await vi.waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });
});
