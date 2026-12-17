import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../test/app-providers";
import { FakeApi } from "../../test/fake-api";
import {
  ENOUGH_DAYS,
  TWELVE_DAYS,
  linkedStatistics,
  statisticsAnswer,
} from "../../test/statistics-fixtures";
import { appRoutes } from "./routes";
import { createDataClient } from "../data";

const PATH = "/statistics/insights";

let api: FakeApi;

function renderAt(path = PATH): ReturnType<typeof createMemoryRouter> {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders client={createDataClient({ retries: 0 })}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

function chart(): HTMLElement {
  return screen.getByRole("region", { name: "Series together" });
}

async function links(): Promise<HTMLElement> {
  return screen.findByRole("region", { name: "Strongest links" });
}

function shownSeries(): readonly string[] {
  return within(chart())
    .getAllByRole("button", { name: /^Series: / })
    .map((button) => button.textContent);
}

beforeEach(() => {
  api = new FakeApi("2026-12-15");
  api.statistics = linkedStatistics;
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the place of Insights", () => {
  it.each(["atlas", "classic", "source"])(
    "opens from Statistics in the sidebar in the style %s",
    async (styleId) => {
      api.settings = { themeId: "default", styleId };
      const router = renderAt("/routines");
      const section = screen.getByRole("region", { name: "Statistics" });
      const entries = within(section).getAllByRole("link");

      expect(entries.map((entry) => entry.textContent)).toEqual(["Insights"]);
      fireEvent.click(within(section).getByRole("link", { name: "Insights" }));

      expect(router.state.location.pathname).toBe(PATH);
      expect(
        await screen.findByRole("heading", { level: 1, name: "Insights" }),
      ).toBeInTheDocument();
      expect(await links()).toBeInTheDocument();
    },
  );

  it("stands right after Milestones", () => {
    renderAt();
    const milestones = screen.getByRole("region", { name: "Milestones" });

    expect(milestones.nextElementSibling).toBe(
      screen.getByRole("region", { name: "Statistics" }),
    );
  });
});

describe("the chart", () => {
  it("starts with the strongest link since the start date, smoothed and said so", async () => {
    renderAt();
    await links();

    expect(shownSeries()).toEqual(["Alcoholic drinks", "Sleep score"]);
    expect(within(chart()).getByText("7-day average")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Since 17 Sep" })).toBeChecked();
    expect(
      screen.getByText("17 Sep to 15 Dec 2026, 90 days."),
    ).toBeInTheDocument();
  });

  it("draws daily values at 30 days", async () => {
    const router = renderAt();
    await links();
    fireEvent.click(screen.getByRole("radio", { name: "30 days" }));

    expect(await screen.findByText(/30 days are too few/)).toBeInTheDocument();
    expect(router.state.location.search).toBe("?days=30");
    expect(within(chart()).queryByText("7-day average")).toBeNull();
  });

  it("changes, adds and removes a series, from two to four", async () => {
    renderAt();
    await links();
    const choose = (button: string | RegExp, option: string): void => {
      fireEvent.click(within(chart()).getByRole("button", { name: button }));
      fireEvent.click(within(chart()).getByRole("option", { name: option }));
    };

    expect(
      within(chart()).queryByRole("button", { name: /^Remove/ }),
    ).toBeNull();
    choose("Series: Sleep score", "Energy");
    expect(shownSeries()).toEqual(["Alcoholic drinks", "Energy"]);
    choose(/Add series/, "Steps");
    choose(/Add series/, "Mood");
    expect(shownSeries()).toEqual([
      "Alcoholic drinks",
      "Energy",
      "Steps",
      "Mood",
    ]);
    expect(
      within(chart()).queryByRole("button", { name: /Add series/ }),
    ).toBeNull();
    fireEvent.click(
      within(chart()).getByRole("button", { name: "Remove Steps" }),
    );
    expect(shownSeries()).toEqual(["Alcoholic drinks", "Energy", "Mood"]);
  });

  it("does not offer a series that is already shown", async () => {
    renderAt();
    await links();
    fireEvent.click(
      within(chart()).getByRole("button", { name: /Add series/ }),
    );

    expect(within(chart()).getAllByRole("option")).toHaveLength(20);
    expect(
      within(chart()).queryByRole("option", { name: "Sleep score" }),
    ).toBeNull();
  });
});

describe("the strongest links", () => {
  it("are ranked, and each says its strength, delay and days", async () => {
    renderAt();

    expect(
      within(await links())
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "More alcoholic drinks go with a lower sleep scoreStrong, the next night, 88 days",
      "More coffees go with a shorter nightLight, the next night, 80 days",
    ]);
  });

  it("show their two series in the chart when selected", async () => {
    const router = renderAt();
    const coffee = within(await links()).getByRole("button", {
      name: /More coffees/,
    });

    expect(coffee).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(coffee);

    expect(coffee).toHaveAttribute("aria-pressed", "true");
    expect(shownSeries()).toEqual(["Coffee", "Sleep duration"]);
    expect(
      new URLSearchParams(router.state.location.search).get("series"),
    ).toBe("coffee,sleepDuration");
  });

  it("offer the whole period in one click when 30 days are too few", async () => {
    api.statistics = (asked) =>
      asked === 30
        ? statisticsAnswer(30, { readiness: ENOUGH_DAYS })
        : linkedStatistics(asked);
    const router = renderAt(`${PATH}?days=30`);

    expect(
      await screen.findByText(/30 days are too few for links\./),
    ).toBeInTheDocument();
    expect(chart()).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Weekday averages" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show since 17 Sep" }));

    expect(
      await screen.findByText(
        /More alcoholic drinks go with a lower sleep score$/,
      ),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe("");
  });
});

describe("the sentences and the weekdays", () => {
  it("show the sentence of the day and of the week", async () => {
    renderAt();
    await links();

    expect(
      within(screen.getByRole("region", { name: "Today" })).getByText(
        /^Yesterday: 3 alcoholic drinks\./,
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "This week" })).getByText(
        /^This week so far/,
      ),
    ).toBeInTheDocument();
  });

  it("give each chosen series its seven weekdays with their days", async () => {
    renderAt();
    await links();
    const week = screen.getByRole("list", { name: /^Sleep score/ });

    expect(
      within(week)
        .getAllByRole("listitem")
        .map((day) => day.textContent),
    ).toEqual([
      "–Mon1 day",
      "1Tue12 days",
      "2Wed12 days",
      "3Thu12 days",
      "4Fri12 days",
      "5Sat12 days",
      "6Sun12 days",
    ]);
  });
});

describe("the states of the page", () => {
  it("keeps the place of every block while it loads", () => {
    const { container } = render(
      <AppProviders client={createDataClient({ retries: 0 })}>
        <RouterProvider
          router={createMemoryRouter(appRoutes, { initialEntries: [PATH] })}
        />
      </AppProviders>,
    );
    const waiting = container.querySelector('[data-state="loading"]');

    expect(waiting).toHaveAttribute("aria-busy", "true");
    for (const name of [
      "Today",
      "This week",
      "Series together",
      "Weekday averages",
      "Strongest links",
    ]) {
      expect(
        within(waiting as HTMLElement).getByRole("heading", { name }),
      ).toBeInTheDocument();
    }
  });

  it("says how many days are still needed, and keeps the chart", async () => {
    api.statistics = (days) => ({
      ...linkedStatistics(days),
      links: [],
      readiness: TWELVE_DAYS,
      sentences: { day: null, week: null, readiness: TWELVE_DAYS },
    });
    renderAt();

    expect(
      await screen.findByText(
        "Links need 21 days with both values. The closest pair has 12: 9 more days.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Nothing reliable to say today/)).toBeVisible();
    expect(
      within(chart()).getByRole("slider", { name: /Series together/ }),
    ).toBeInTheDocument();
  });

  it("says that there is no data, without any empty chart", async () => {
    api.statistics = (days) => statisticsAnswer(days);
    renderAt();

    expect(
      await screen.findByText(/^No daily value since 17 Sep\./),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Strongest links" }),
    ).toBeNull();
  });

  it("offers to try again when the answer fails", async () => {
    api.statisticsUnavailable = true;
    renderAt();

    expect(
      await screen.findByText("Couldn't load the insights"),
    ).toBeInTheDocument();
    api.statisticsUnavailable = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await links()).toBeInTheDocument();
  });
});

describe("the tabs", () => {
  const tabs = (): HTMLElement =>
    screen.getByRole("navigation", { name: "Insights" });

  it("opens Overview first, and lists the seven tabs", async () => {
    renderAt();
    await links();

    expect(
      within(tabs())
        .getAllByRole("link")
        .map((tab) => [
          tab.textContent,
          tab.getAttribute("href"),
          tab.getAttribute("aria-current"),
        ]),
    ).toEqual([
      ["Overview", PATH, "page"],
      ["All series", `${PATH}/all-series`, null],
      ["My charts", `${PATH}/my-charts`, null],
      ["Drivers", `${PATH}/drivers`, null],
      ["Best days", `${PATH}/best-days`, null],
      ["Aftermath", `${PATH}/aftermath`, null],
      ["Progress", `${PATH}/progress`, null],
    ]);
  });

  it("keeps the period from one tab to the other, and the sidebar item lit", async () => {
    const router = renderAt(`${PATH}?days=30&series=mood,energy`);
    await links();
    fireEvent.click(within(tabs()).getByRole("link", { name: "All series" }));

    expect(router.state.location.pathname).toBe(`${PATH}/all-series`);
    expect(router.state.location.search).toBe("?days=30");
    expect(
      await screen.findByRole("region", { name: "All series together" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Statistics" })).getByRole(
        "link",
        { name: "Insights" },
      ),
    ).toHaveAttribute("aria-current", "page");
    expect(api.requestsTo("GET", "/api/statistics/insights")).toHaveLength(1);
  });
});

describe("the period", () => {
  it("says that a quick period starts at the start date when it is longer", async () => {
    renderAt(`${PATH}?days=365`);

    expect(
      await screen.findByText(
        "17 Sep to 15 Dec 2026, 90 days. The period starts at your start date.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "30 days" }));
    expect(
      await screen.findByText("16 Nov to 15 Dec 2026, 30 days."),
    ).toBeInTheDocument();
  });
});
