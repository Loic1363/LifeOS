import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  STATISTICS_COMPARISON_MINIMUM_DAYS,
  STATISTICS_PROGRESS_MINIMUM_DAYS,
  STATISTICS_PROGRESS_WINDOW_DAYS,
} from "@lifeos/contracts";
import { FakeApi } from "../../test/fake-api";
import {
  aftermathAnswer,
  bestDaysAnswer,
  driversAnswer,
  progressAnswer,
} from "../../test/reading-fixtures";
import { TWELVE_DAYS, linkedStatistics } from "../../test/statistics-fixtures";
import { renderStyled } from "../../test/studio-fixtures";
import {
  bestDayMeasureOf,
  driversMeasureOf,
  outcomesOf,
  triggerOf,
} from "../features/statistics/reading-choices";
import { wordingOf } from "../style";

const PATH = "/statistics/insights";

let api: FakeApi;

function shownText(element: Element): string {
  const copy = element.cloneNode(true);
  if (!(copy instanceof HTMLElement)) {
    return "";
  }
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) {
    hidden.remove();
  }
  return copy.textContent;
}

function tab(name: string): HTMLElement {
  return screen.getByRole("tab", { name: new RegExp(`^${name}`) });
}

async function tabsRead(): Promise<readonly string[]> {
  await vi.waitFor(() => {
    expect(tab("My charts")).toHaveTextContent("chart");
    expect(tab("Progress")).toHaveTextContent("better");
    expect(tab("Aftermath")).toHaveTextContent("recover");
    expect(tab("What helps")).toHaveTextContent("after");
    expect(tab("Overview")).toHaveTextContent("links found");
  });
  return screen.getAllByRole("tab").map(shownText);
}

beforeEach(() => {
  api = new FakeApi("2026-12-15");
  api.statistics = linkedStatistics;
  api.readings = {
    "/statistics/drivers": (query) =>
      driversAnswer(driversMeasureOf(query.get("measure"))),
    "/statistics/best-days": (query) =>
      bestDaysAnswer(bestDayMeasureOf(query.get("measure"))),
    "/statistics/aftermath": (query) =>
      aftermathAnswer(
        triggerOf(query.get("trigger")),
        outcomesOf(query.get("outcomes")),
      ),
    "/statistics/progress": () => progressAnswer(),
  };
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Insights in Studio", () => {
  it("shows five tabs, each with its value from the answers", async () => {
    renderStyled(api, PATH, { styleId: "studio" });

    expect(await tabsRead()).toEqual([
      "Overview 2 links found",
      "What helps −9 after 3+ drinks",
      "Aftermath 1 day to recover",
      "Progress 1 of 21 better",
      "My charts 0 charts",
    ]);
    expect(tab("Overview")).toHaveAttribute("aria-selected", "true");
  });

  it("names its tabs in French", async () => {
    renderStyled(api, PATH, { styleId: "studio", language: "fr" });

    await vi.waitFor(() => {
      expect(tab("Vue d’ensemble")).toHaveTextContent("liens trouvés");
    });
    expect(
      screen.getAllByRole("tab").map((each) => shownText(each).split(" ")[0]),
    ).toEqual(["Vue", "Ce", "Après-coup", "Progrès", "Mes"]);
    expect(tab("Ce qui aide")).toHaveAttribute(
      "href",
      "/statistics/insights/drivers",
    );
    expect(tab("Mes graphiques")).toHaveAccessibleName(/^Mes graphiques/);
    expect(within(tab("Mes graphiques")).getByText("Graphes")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it.each([
    ["all-series", "Overview"],
    ["best-days", "What helps"],
    ["drivers", "What helps"],
    ["aftermath", "Aftermath"],
    ["progress", "Progress"],
    ["my-charts", "My charts"],
  ])("opens %s on the tab %s", async (path, name) => {
    renderStyled(api, `${PATH}/${path}`, { styleId: "studio" });

    await tabsRead();
    expect(tab(name)).toHaveAttribute("aria-selected", "true");
  });

  it("goes to the address of a tab, keeping the period", async () => {
    const router = renderStyled(api, `${PATH}?days=90`, { styleId: "studio" });
    await tabsRead();

    expect(tab("What helps")).toHaveAttribute(
      "href",
      `${PATH}/drivers?days=90`,
    );
    fireEvent.click(tab("What helps"));

    expect(router.state.location.pathname).toBe(`${PATH}/drivers`);
    expect(router.state.location.search).toBe("?days=90");
  });

  it("offers the period on Overview only", async () => {
    const router = renderStyled(api, PATH, { styleId: "studio" });
    await tabsRead();
    const period = screen.getByRole("radiogroup", { name: "Period" });

    expect(
      within(period)
        .getAllByRole("radio")
        .map((each) => each.textContent),
    ).toEqual(["Since start", "30 d", "90 d", "365 d"]);
    fireEvent.click(within(period).getByRole("radio", { name: "90 days" }));
    expect(router.state.location.search).toBe("?days=90");

    fireEvent.click(tab("Progress"));
    await vi.waitFor(() => {
      expect(tab("Progress")).toHaveAttribute("aria-selected", "true");
    });
    expect(screen.queryByRole("radiogroup", { name: "Period" })).toBeNull();
  });

  it("gives the reading tabs their real period since the start", async () => {
    renderStyled(api, `${PATH}/drivers`, { styleId: "studio" });

    expect(
      await screen.findByText("Since 17 Sep · 90 days"),
    ).toBeInTheDocument();
  });

  it("uses the default habit and measure for the tab values, whatever is picked inside", async () => {
    renderStyled(api, `${PATH}/drivers?measure=mood`, { styleId: "studio" });
    await tabsRead();

    expect(
      api
        .requestsTo("GET", "/api/statistics/drivers")
        .map(({ query }) => new URLSearchParams(query).get("measure")),
    ).toContain("sleepScore");
  });

  it("fills the whole main area in Studio, as the area pages do, and nowhere else", async () => {
    const bleeding = (): string | null =>
      screen
        .getByRole("main")
        .closest("[data-bleed]")
        ?.getAttribute("data-bleed") ?? null;

    const studio = renderStyled(api, PATH, { styleId: "studio" });
    await tabsRead();
    expect(bleeding()).toBe("true");

    await studio.navigate("/areas/body");
    expect(await screen.findByRole("tablist")).toBeInTheDocument();
    expect(bleeding()).toBe("true");

    await studio.navigate("/");
    await vi.waitFor(() => {
      expect(bleeding()).toBe("false");
    });
  });

  it("keeps Insights inside its frame in the other styles", async () => {
    renderStyled(api, PATH, { styleId: "atlas" });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Insights" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main").closest("[data-bleed]")).toHaveAttribute(
      "data-bleed",
      "false",
    );
  });
});

describe("the Overview of Insights in Studio", () => {
  async function matrix(): Promise<HTMLElement> {
    return screen.findByRole("group", { name: "What goes together" });
  }

  it("draws one dot per link, named for a screen reader, the strongest chosen first", async () => {
    renderStyled(api, PATH, { styleId: "studio" });
    const dots = within(await matrix()).getAllByRole("button");

    expect(dots.map((dot) => dot.getAttribute("aria-label"))).toEqual([
      "Alcoholic drinks and Sleep score, opposite, next night, strong, 88 days",
      "Coffee and Sleep duration, opposite, next night, light, 80 days",
    ]);
    expect(
      within(await matrix()).getByRole("button", { pressed: true }),
    ).toHaveAccessibleName(/^Alcoholic drinks and Sleep score/);
  });

  it("tells the chosen pair: its direction and timing, its points and three figures", async () => {
    renderStyled(api, PATH, { styleId: "studio" });
    const pair = await screen.findByRole("region", { name: "Selected pair" });

    expect(
      within(pair).getByText(
        "When one goes up, the other goes down, next night.",
      ),
    ).toBeInTheDocument();
    const scatter = within(pair).getByRole("img", {
      name: "89 days of Alcoholic drinks against Sleep score, next night",
    });
    expect(scatter.querySelectorAll("circle")).toHaveLength(89);
    expect(scatter.querySelectorAll("line")).toHaveLength(2);
    expect(
      within(pair)
        .getAllByRole("definition")
        .map((each) => each.textContent),
    ).toEqual(["Strong", "next night", "88 days"]);
    expect(
      within(pair).getByText(
        "A link says two series move together. It is never a cause.",
      ),
    ).toBeInTheDocument();
  });

  it("chooses another pair with its dot", async () => {
    renderStyled(api, PATH, { styleId: "studio" });
    fireEvent.click(
      within(await matrix()).getByRole("button", {
        name: /^Coffee and Sleep duration/,
      }),
    );
    const pair = screen.getByRole("region", { name: "Selected pair" });

    expect(within(pair).getAllByText("Light")).toHaveLength(2);
    expect(
      within(pair).getByRole("img", {
        name: /^\d+ days of Coffee against Sleep duration/,
      }),
    ).toBeInTheDocument();
    expect(
      within(await matrix()).getByRole("button", {
        name: /^Coffee and Sleep duration/,
      }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("ends with the matrix and the pair detail", async () => {
    renderStyled(api, PATH, { styleId: "studio" });
    await screen.findByRole("region", { name: "Selected pair" });
    const panel = screen.getByRole("tabpanel");

    expect(
      within(panel)
        .getAllByRole("region")
        .map((region) => region.getAttribute("aria-label") ?? region.id),
    ).toHaveLength(2);
    expect(
      within(panel).getByRole("region", { name: "What goes together" }),
    ).toBeInTheDocument();
    for (const gone of [
      "All series together",
      "Weekday averages",
      "Today",
      "This week",
    ]) {
      expect(within(panel).queryByRole("region", { name: gone })).toBeNull();
    }
    expect(
      within(panel).queryByRole("button", { name: "Show in the chart" }),
    ).toBeNull();
    expect(
      within(panel).queryByRole("group", { name: "Series of the chart" }),
    ).toBeNull();
  });

  it("opens the old All series address at the top of Overview", async () => {
    const scrolled = vi.spyOn(Element.prototype, "scrollIntoView");
    const router = renderStyled(api, `${PATH}/all-series`, {
      styleId: "studio",
    });

    expect(
      await screen.findByRole("region", { name: "Selected pair" }),
    ).toBeInTheDocument();
    expect(tab("Overview")).toHaveAttribute("aria-selected", "true");
    expect(router.state.location.pathname).toBe(`${PATH}/all-series`);
    expect(scrolled).not.toHaveBeenCalled();
  });

  it.each([
    ["falls with the drinks", -3, true],
    ["rises with the drinks", 3, false],
  ])(
    "draws the trend line of a pair opposite only when the sleep score %s: %s, drawn %s",
    async (_, step, drawn) => {
      api.statistics = (asked) => {
        const answer = linkedStatistics(asked);
        const drinks =
          answer.series.find(({ key }) => key === "alcoholicDrinks")?.values ??
          [];
        return {
          ...answer,
          series: answer.series.map((series) =>
            series.key === "sleepScore"
              ? {
                  ...series,
                  values: series.values.map(
                    (_value, day) => 70 + step * (drinks[day - 1] ?? 1),
                  ),
                }
              : series,
          ),
        };
      };
      renderStyled(api, PATH, { styleId: "studio" });
      const pair = await screen.findByRole("region", { name: "Selected pair" });
      const trend = within(pair)
        .getByRole("img", { name: /of Alcoholic drinks against Sleep score/ })
        .querySelector('[data-part="scatter-trend"]');

      if (!drawn) {
        expect(trend).toBeNull();
        return;
      }
      const [, fromY, , toY] = (trend?.getAttribute("d") ?? "")
        .split(" ")
        .filter((part) => part !== "M" && part !== "L")
        .map(Number);
      expect(trend).toHaveAttribute("pathLength", "1");
      expect(toY).toBeGreaterThan(fromY ?? Number.POSITIVE_INFINITY);
    },
  );

  it("says how many paired days are still needed when there is no link", async () => {
    api.statistics = (asked) => ({
      ...linkedStatistics(asked),
      links: [],
      readiness: TWELVE_DAYS,
    });
    renderStyled(api, PATH, { styleId: "studio" });

    expect(
      await screen.findByText(
        "Links need 21 days with both values. The closest pair has 12: 9 more days.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "What goes together" }),
    ).toBeNull();
    expect(tab("Overview")).toHaveTextContent("9 more days");
  });
});

describe("the reading tabs of Insights in Studio", () => {
  it("draws one row per habit in What helps, with its difference and its days", async () => {
    renderStyled(api, `${PATH}/drivers`, { styleId: "studio" });
    const rows = await screen.findByRole("list", { name: "Habits compared" });

    expect(
      within(rows)
        .getAllByRole("listitem")
        .map((row) => row.getAttribute("aria-label")),
    ).toEqual([
      "3 or more alcoholic drinks: 62.1 with it, 71.3 without it, −9 points",
      "A run: 62.1 with it, 71.3 without it, +1 point, uncertain",
      "An outing: – with it, 71.3 without it, Needs 2 more days with it",
      "A gym session: – with it, – without it, Needs 1 more day with it and 3 without it",
    ]);
    expect(
      within(rows).getByText("Uncertain", { selector: "span[data-level]" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Unfavorable: 3 or more alcoholic drinks go with a lower sleep score the next night (−9 points).",
      ),
    ).toBeInTheDocument();
  });

  it("switches What helps to its Best days mode at the address of Best days", async () => {
    const router = renderStyled(api, `${PATH}/drivers`, { styleId: "studio" });
    const modes = await screen.findByRole("radiogroup", {
      name: "What helps mode",
    });
    fireEvent.click(within(modes).getByRole("radio", { name: "Best days" }));

    expect(router.state.location.pathname).toBe(`${PATH}/best-days`);
    const rows = await screen.findByRole("list", {
      name: "Best days against worst days",
    });
    expect(within(rows).getAllByRole("listitem")[0]).toHaveAccessibleName(
      "Stress: 28.4 on the best days, 37.6 on the worst days, −9 points",
    );
    expect(tab("What helps")).toHaveAttribute("aria-selected", "true");
  });

  it("picks the habit of Aftermath among pills and draws four bars per outcome", async () => {
    const router = renderStyled(api, `${PATH}/aftermath`, {
      styleId: "studio",
    });
    const pills = await screen.findByRole("group", { name: "Trigger" });

    expect(
      within(pills).getByRole("button", { pressed: true }),
    ).toHaveTextContent("3 or more alcoholic drinks");
    const sleep = await screen.findByRole("list", { name: "Sleep score" });
    expect(
      within(sleep)
        .getAllByRole("listitem")
        .map((bar) => bar.getAttribute("aria-label")),
    ).toEqual([
      "The trigger day: −9 points",
      "The next day: Uncertain, not clear",
      "The day after: Needs 1 more day, not clear",
      "The third day: Needs 5 more days, not clear",
    ]);
    expect(screen.getAllByText("Clear until the trigger day")).toHaveLength(4);

    fireEvent.click(within(pills).getByRole("button", { name: "A run" }));
    expect(router.state.location.search).toBe("?trigger=run");
  });

  it("counts the better series in Progress and draws a tile only for the series with a verdict", async () => {
    renderStyled(api, `${PATH}/progress`, { styleId: "studio" });
    const tiles = await screen.findByRole("list", {
      name: "First days against last days",
    });

    expect(
      screen.getByText("of 21 series are better than in your first 14 days"),
    ).toBeInTheDocument();
    expect(within(tiles).getAllByRole("listitem")).toHaveLength(21);
    expect(
      within(tiles).queryByRole("listitem", { name: /^Weight:/ }),
    ).toBeNull();
    expect(screen.getByText("Not enough days yet: Weight")).toBeInTheDocument();
    expect(within(tiles).queryByText("Too few days")).toBeNull();
    const stress = within(tiles).getByRole("listitem", { name: /^Stress:/ });
    expect(stress).toHaveAttribute("data-better", "true");
    expect(stress.querySelectorAll('[data-part="progress-band"]')).toHaveLength(
      2,
    );
    expect(
      stress.querySelectorAll('[data-part="progress-level"]'),
    ).toHaveLength(2);
    for (const curve of tiles.querySelectorAll("path")) {
      expect(curve).toHaveAttribute("pathLength", "1");
    }
    expect(
      api
        .requestsTo("GET", "/api/statistics/insights")
        .some(({ query }) => !new URLSearchParams(query).has("days")),
    ).toBe(true);
  });

  it("shows My charts as tiles with their controls and a New chart tile", async () => {
    api.charts.hold({
      title: "Sleep and drinks",
      type: "lines",
      series: ["sleepScore", "alcoholicDrinks"],
      days: 90,
    });
    renderStyled(api, `${PATH}/my-charts`, { styleId: "studio" });
    const tiles = await screen.findByRole("list", { name: "My charts" });

    expect(
      within(tiles).getByRole("group", { name: "Actions of Sleep and drinks" }),
    ).toBeInTheDocument();
    expect(tab("My charts")).toHaveTextContent("1 chart");
    fireEvent.click(within(tiles).getByRole("button", { name: /New chart/ }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });
});

describe("the notes of the reading tabs of Insights in Studio", () => {
  const statistics = wordingOf("en").messages.statistics;

  it.each([
    [
      "drivers",
      [
        statistics.drivers.note(STATISTICS_COMPARISON_MINIMUM_DAYS),
        statistics.readings.adjustedDifferenceNote,
        statistics.readings.adjustedIntervalNote,
      ],
    ],
    [
      "best-days",
      [
        statistics.bestDays.note,
        statistics.readings.adjustedDifferenceNote,
        statistics.readings.adjustedIntervalNote,
      ],
    ],
    [
      "aftermath",
      [
        statistics.aftermath.triggerDays(12),
        statistics.aftermath.note,
        statistics.readings.adjustedDifferenceNote,
        statistics.readings.adjustedIntervalNote,
      ],
    ],
    [
      "progress",
      [
        statistics.progress.note(
          STATISTICS_PROGRESS_WINDOW_DAYS,
          STATISTICS_PROGRESS_MINIMUM_DAYS,
        ),
        statistics.readings.intervalNote,
      ],
    ],
  ])(
    "keeps the notes of %s behind the information button only",
    async (path, lines) => {
      renderStyled(api, `${PATH}/${path}`, { styleId: "studio" });
      const button = await screen.findByRole("button", {
        name: "How this is measured",
      });
      const panel = screen.getByRole("tabpanel");

      for (const line of lines) {
        expect(within(panel).queryByText(line)).toBeNull();
      }
      fireEvent.click(button);
      const notes = screen.getByRole("dialog", {
        name: "How this is measured",
      });
      for (const line of lines) {
        expect(within(notes).getByText(line)).toBeInTheDocument();
      }
      fireEvent.keyDown(notes, { key: "Escape" });
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(button).toHaveFocus();
    },
  );

  it("puts the button right after the headline sentence", async () => {
    renderStyled(api, `${PATH}/aftermath`, { styleId: "studio" });
    const button = await screen.findByRole("button", {
      name: "How this is measured",
    });

    expect(
      button.closest("div")?.querySelector('[role="status"]'),
    ).toHaveTextContent(/\S/);

    cleanup();
    renderStyled(api, `${PATH}/progress`, { styleId: "studio" });
    const progressButton = await screen.findByRole("button", {
      name: "How this is measured",
    });
    expect(progressButton.closest("div")).toHaveTextContent(
      "of 21 series are better than in your first 14 days",
    );
  });

  it("names the button in French", async () => {
    renderStyled(api, `${PATH}/aftermath`, {
      styleId: "studio",
      language: "fr",
    });

    expect(
      await screen.findByRole("button", { name: "Comment c’est mesuré" }),
    ).toBeInTheDocument();
  });
});
