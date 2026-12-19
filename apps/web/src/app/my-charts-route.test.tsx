import type { StatisticsChartInput } from "@lifeos/contracts";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../test/app-providers";
import { FakeApi } from "../../test/fake-api";
import { noStatistics, phasedNights } from "../../test/statistics-fixtures";
import { createDataClient } from "../data";
import { readyMadeCharts } from "../features/statistics/chart-draft";
import { appRoutes } from "./routes";
import { englishWording } from "../style";

const PATH = "/statistics/insights/my-charts";
const STEPS: StatisticsChartInput = {
  title: "Steps",
  type: "area",
  series: ["steps"],
  days: 90,
};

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

function holdThree(): void {
  api.charts.hold(
    ...readyMadeCharts(englishWording).map(({ chart }) => chart),
    STEPS,
  );
}

const chart = (name: string): Promise<HTMLElement> =>
  screen.findByRole("article", { name });

const titles = (): readonly (string | null)[] =>
  within(screen.getByRole("list", { name: "My charts" }))
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);

const press = (name: string): void => {
  fireEvent.click(screen.getByRole("button", { name }));
};

const editor = (): HTMLElement => screen.getByRole("dialog");

const box = (name: string): HTMLElement =>
  within(editor()).getByRole("checkbox", { name });

beforeEach(() => {
  api = new FakeApi("2026-12-15");
  api.statistics = phasedNights;
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the empty tab", () => {
  it("invites, and adds the two ready-made charts in one click each", async () => {
    renderAt();

    expect(
      await screen.findByRole("region", { name: "No chart yet" }),
    ).toBeInTheDocument();
    press("Add Sleep");
    expect(await chart("Sleep")).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Ready-made charts" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Add Weight" })).toBeEnabled();
    });
    press("Add Weight");
    expect(await chart("Weight")).toBeInTheDocument();
    expect(titles()).toEqual(["Sleep", "Weight"]);
    expect(
      screen.queryByRole("button", { name: /^Add (Sleep|Weight)$/ }),
    ).toBeNull();
    expect(api.charts.charts.map(({ days }) => days)).toEqual([30, null]);
  });

  it("is the third tab, at its own address, without a period to choose", async () => {
    renderAt(`${PATH}?days=90`);
    await screen.findByRole("region", { name: "No chart yet" });
    const tabs = screen.getByRole("navigation", { name: "Insights" });
    const links = within(tabs).getAllByRole("link");

    expect(links.map((link) => link.textContent)).toEqual([
      "Overview",
      "All series",
      "My charts",
      "Drivers",
      "Best days",
      "Aftermath",
      "Progress",
    ]);
    expect(links[2]).toHaveAttribute("aria-current", "page");
    expect(links[0]).toHaveAttribute("href", "/statistics/insights?days=90");
    expect(screen.queryByRole("radiogroup", { name: "Period" })).toBeNull();
  });
});

describe("a chart", () => {
  it("shows its title, its period, its legend with units and its bars", async () => {
    holdThree();
    renderAt();
    const sleep = await chart("Sleep");
    const legend = within(sleep).getByRole("list", { name: "Series of Sleep" });

    expect(
      await within(sleep).findByText("16 Nov to 15 Dec 2026, 30 days"),
    ).toBeInTheDocument();
    expect(
      within(legend)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "Deep sleep1 h 30 min",
      "Light sleep4 h",
      "REM sleep1 h 42 min",
      "Time awake10 min",
    ]);
    expect(sleep.querySelector("figure")).toHaveAttribute(
      "data-kind",
      "stackedBars",
    );
    expect(sleep.querySelectorAll('[data-part="bar"]').length).toBeGreaterThan(
      0,
    );
  });

  it("reads a day with the keyboard, with its total", async () => {
    holdThree();
    renderAt();
    const reader = await within(await chart("Sleep")).findByRole("slider");
    fireEvent.focus(reader);

    expect(reader.getAttribute("aria-valuetext")).toContain(
      "Deep sleep 1 h 30 min; Light sleep 4 h; REM sleep 1 h 42 min; Time awake 10 min; Total, awake included 7 h 22 min",
    );
    expect(
      (await chart("Sleep")).querySelector('[data-part="panel"]'),
    ).toHaveTextContent("Total, awake included");
  });

  it("reads the phases known and says the total is missing", async () => {
    holdThree();
    renderAt();
    const reader = await within(await chart("Sleep")).findByRole("slider");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "ArrowLeft" });

    expect(reader.getAttribute("aria-valuetext")).toContain(
      "REM sleep No value; Time awake 10 min; Total, awake included Missing",
    );
  });

  it("says when its series have no value in its period", async () => {
    api.statistics = noStatistics;
    holdThree();
    renderAt();

    expect(
      await within(await chart("Weight")).findByText("No value in this period"),
    ).toBeInTheDocument();
  });

  it("asks the API once for all the charts", async () => {
    holdThree();
    const asked = vi.fn(phasedNights);
    api.statistics = asked;
    renderAt();
    await within(await chart("Steps")).findByRole("slider");

    expect(asked.mock.calls).toEqual([[null]]);
  });
});

describe("the order", () => {
  it("moves a chart, keeps the focus on it and says its place", async () => {
    holdThree();
    renderAt();
    await chart("Steps");
    const up = screen.getByRole("button", { name: "Move Steps up" });
    up.focus();
    fireEvent.click(up);

    await waitFor(() => {
      expect(titles()).toEqual(["Sleep", "Steps", "Weight"]);
    });
    expect(screen.getByText("Steps, chart 2 of 3.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Move Steps up" })).toHaveFocus();
    await waitFor(() => {
      press("Move Steps up");
      expect(titles()).toEqual(["Steps", "Sleep", "Weight"]);
    });
    expect(
      screen.getByRole("button", { name: "Move Steps up" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Move Steps down" }),
    ).toHaveFocus();
    expect(api.charts.charts.map(({ title }) => title)).toEqual([
      "Steps",
      "Sleep",
      "Weight",
    ]);
  });

  it("stays as it was when the move fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    holdThree();
    api.charts.refusesChanges = true;
    renderAt();
    await chart("Sleep");
    press("Move Sleep down");

    expect(
      await screen.findByText("“Sleep” was not moved. Try again."),
    ).toBeInTheDocument();
    expect(titles()).toEqual(["Sleep", "Weight", "Steps"]);
  });
});

describe("deleting", () => {
  it("asks first, in the page, and can be cancelled", async () => {
    holdThree();
    renderAt();
    await chart("Weight");
    press("Delete Weight");
    const question = screen.getByRole("group", { name: "Delete “Weight”?" });

    expect(
      within(question).getByRole("button", { name: "Cancel" }),
    ).toHaveFocus();
    fireEvent.click(within(question).getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Delete Weight" })).toHaveFocus();
    expect(api.charts.charts).toHaveLength(3);
    press("Delete Weight");
    press("Delete");
    await waitFor(() => {
      expect(titles()).toEqual(["Sleep", "Steps"]);
    });
    expect(api.charts.charts).toHaveLength(2);
  });

  it("keeps the chart when the server refuses", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    holdThree();
    api.charts.refusesChanges = true;
    renderAt();
    await chart("Weight");
    press("Delete Weight");
    press("Delete");

    expect(
      await screen.findByText("“Weight” was not deleted. Try again."),
    ).toBeInTheDocument();
    expect(titles()).toHaveLength(3);
  });
});

describe("the editor", () => {
  const choose = (name: string): void => {
    fireEvent.click(within(editor()).getByRole("radio", { name }));
  };

  it("creates a chart once it has a title and a series", async () => {
    holdThree();
    renderAt();
    await chart("Sleep");
    press("New chart");
    const save = within(editor()).getByRole("button", { name: "Save" });

    expect(save).toBeDisabled();
    expect(editor()).toHaveTextContent("Choose at least 1 series.");
    fireEvent.click(box("Sleep score"));
    expect(editor()).toHaveTextContent("Give the chart a title.");
    fireEvent.change(within(editor()).getByRole("textbox", { name: "Title" }), {
      target: { value: " Scores " },
    });
    choose("Bars");
    fireEvent.click(box("Stress"));
    choose("30 days");
    fireEvent.click(save);

    expect(await chart("Scores")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.charts.charts.at(-1)).toMatchObject({
      title: "Scores",
      type: "bars",
      series: ["sleepScore", "stress"],
      days: 30,
    });
  });

  it("explains every series that does not fit instead of hiding it", async () => {
    renderAt();
    await screen.findByRole("region", { name: "No chart yet" });
    press("New chart");

    expect(within(editor()).getAllByRole("checkbox")).toHaveLength(22);
    choose("Bars");
    expect(box("Weight")).toBeDisabled();
    expect(box("Weight")).toHaveAccessibleDescription(
      "Never near zero: use Lines",
    );
    fireEvent.click(box("Coffee"));
    expect(box("Water")).toHaveAccessibleDescription("Another unit: use Lines");
    choose("Stacked bars");
    expect(box("Steps")).toHaveAccessibleDescription(
      "Not part of a whole: use Lines or Bars",
    );
  });

  it("keeps a choice the new type cannot draw, and waits", async () => {
    holdThree();
    renderAt();
    await chart("Weight");
    press("Edit Weight");
    choose("Bars");

    expect(box("Weight")).toBeChecked();
    expect(box("Weight")).toBeEnabled();
    expect(
      within(editor()).getByRole("button", { name: "Save" }),
    ).toBeDisabled();
    expect(editor()).toHaveTextContent(
      "Bars can't show Weight here. Untick or change the type.",
    );
    choose("Lines");
    expect(
      within(editor()).getByRole("button", { name: "Save" }),
    ).toBeEnabled();
  });

  it("changes a chart where it stands, and leaves it alone on Cancel", async () => {
    holdThree();
    renderAt();
    await chart("Weight");
    press("Edit Weight");
    choose("90 days");
    fireEvent.click(within(editor()).getByRole("button", { name: "Cancel" }));
    expect(api.charts.charts[1]?.days).toBeNull();
    press("Edit Weight");
    choose("90 days");
    fireEvent.click(within(editor()).getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(api.charts.charts[1]?.days).toBe(90);
    expect(titles()).toEqual(["Sleep", "Weight", "Steps"]);
  });

  it("stays open with what was typed when the save fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    holdThree();
    renderAt();
    await chart("Weight");
    api.charts.refusesChanges = true;
    press("Edit Weight");
    fireEvent.change(within(editor()).getByRole("textbox", { name: "Title" }), {
      target: { value: "Kilos" },
    });
    fireEvent.click(within(editor()).getByRole("button", { name: "Save" }));

    expect(
      await within(editor()).findByText("The chart was not saved. Try again."),
    ).toBeInTheDocument();
    expect(
      within(editor()).getByRole("textbox", { name: "Title" }),
    ).toHaveValue("Kilos");
  });
});

describe("loading and failing", () => {
  it("shows the charts with their legends while the values load", async () => {
    holdThree();
    api.statisticsUnavailable = false;
    renderAt();
    const sleep = await chart("Sleep");

    expect(
      within(sleep).getByRole("list", { name: "Series of Sleep" }),
    ).toHaveTextContent("Deep sleep");
  });

  it.each(["the charts", "the values"])(
    "offers Retry when %s cannot be loaded",
    async (what) => {
      holdThree();
      api.charts.unavailable = what === "the charts";
      api.statisticsUnavailable = what === "the values";
      renderAt();

      const retry = await screen.findByRole("button", { name: "Retry" });
      api.charts.unavailable = false;
      api.statisticsUnavailable = false;
      fireEvent.click(retry);
      expect(
        await within(await chart("Sleep")).findByRole("slider"),
      ).toBeInTheDocument();
    },
  );
});
