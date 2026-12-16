import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../test/app-providers";
import { FakeApi } from "../../test/fake-api";
import {
  fullStatistics,
  linkedStatistics,
  statisticsAnswer,
} from "../../test/statistics-fixtures";
import { createDataClient } from "../data";
import { appRoutes } from "./routes";

const PATH = "/statistics/insights/all-series";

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

const board = (): HTMLElement =>
  screen.getByRole("region", { name: "All series together" });

const rows = (): HTMLElement =>
  screen.getByRole("region", { name: "Series one by one" });

async function ready(): Promise<void> {
  await screen.findByRole("slider", { name: /^All series together/ });
}

function drawn(): readonly (string | null)[] {
  return [...board().querySelectorAll("[data-series]")].map((line) =>
    line.getAttribute("data-series"),
  );
}

const entry = (name: string): HTMLElement =>
  within(board()).getByRole("button", { name });

const choosePreset = (name: string): void => {
  fireEvent.click(within(board()).getByRole("radio", { name }));
};

beforeEach(() => {
  api = new FakeApi("2026-12-15");
  api.statistics = fullStatistics;
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the selection", () => {
  it("starts with Main, five series", async () => {
    renderAt();
    await ready();

    expect(drawn()).toEqual([
      "weight",
      "sleepScore",
      "steps",
      "restingHeartRate",
      "alcoholicDrinks",
    ]);
    expect(within(board()).getByRole("radio", { name: "Main" })).toBeChecked();
  });

  it("switches groups in one click and keeps them in the address", async () => {
    const router = renderAt(`${PATH}?days=90`);
    await ready();
    choosePreset("All");

    expect(drawn()).toHaveLength(19);
    expect(router.state.location.search).toBe("?days=90&series=all");
    choosePreset("Sleep");
    expect(drawn()).toEqual(["sleepScore", "sleepDuration", "deepSleep"]);
    choosePreset("None");
    expect(
      within(board()).getByText(
        "No series is switched on. Choose a preset or a series.",
      ),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe("?days=90&series=none");
    expect(within(rows()).getAllByRole("figure")).toHaveLength(19);
    choosePreset("Main");
    expect(router.state.location.search).toBe("?days=90");
  });

  it("switches every series on or off from the legend", async () => {
    const router = renderAt(`${PATH}?series=weight,mood`);
    await ready();

    expect(drawn()).toEqual(["weight", "mood"]);
    expect(entry("Mood")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(entry("Mood"));
    fireEvent.click(entry("Deep sleep"));
    expect(drawn()).toEqual(["weight", "deepSleep"]);
    expect(
      new URLSearchParams(router.state.location.search).get("series"),
    ).toBe("weight,deepSleep");
    expect(
      within(board())
        .getAllByRole("radio")
        .some((radio) => radio.getAttribute("aria-checked") === "true"),
    ).toBe(false);
  });
});

describe("the highlight", () => {
  const broughtKey = (): string | null | undefined =>
    board().querySelector('[data-brought="true"]')?.getAttribute("data-series");

  it("follows the mouse over the legend", async () => {
    renderAt();
    await ready();
    fireEvent.pointerEnter(entry("Steps"), { pointerType: "mouse" });

    expect(broughtKey()).toBe("steps");
    fireEvent.pointerLeave(entry("Steps"), { pointerType: "mouse" });
    expect(broughtKey()).toBeUndefined();
  });

  it("follows the keyboard", async () => {
    renderAt();
    await ready();
    const steps = entry("Steps");
    vi.spyOn(steps, "matches").mockReturnValue(true);
    fireEvent.focus(steps);

    expect(broughtKey()).toBe("steps");
    fireEvent.blur(steps);
    expect(broughtKey()).toBeUndefined();
  });

  it("stays on a series switched on by touch until the next tap", async () => {
    renderAt();
    await ready();
    fireEvent.pointerDown(entry("Mood"), { pointerType: "touch" });
    fireEvent.click(entry("Mood"));

    expect(broughtKey()).toBe("mood");
    fireEvent.pointerDown(rows(), { pointerType: "touch" });
    expect(broughtKey()).toBeUndefined();
  });
});

describe("the rows", () => {
  it("show the nineteen series by area, in the order of the sidebar", async () => {
    renderAt();
    await ready();

    expect(
      within(rows())
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Body",
      "Sleep",
      "Activity",
      "Heart",
      "Drinks",
      "Social",
      "Learning",
      "Gym",
      "Mood and energy",
    ]);
    expect(within(rows()).getAllByRole("figure")).toHaveLength(19);
  });

  it("all follow the day read on the large chart", async () => {
    renderAt();
    await ready();
    const reader = within(board()).getByRole("slider");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "Home" });

    expect(rows().querySelectorAll('[data-part="day-line"]')).toHaveLength(19);
    expect(
      within(rows()).getByRole("figure", { name: "Weight" }),
    ).toHaveTextContent("Thu 17 Sep 0 kg");
  });

  it("say when a series has no value, and keep its place", async () => {
    api.statistics = linkedStatistics;
    renderAt();
    await ready();

    expect(
      within(within(rows()).getByRole("figure", { name: "Steps" })).getByText(
        "No value in this period",
      ),
    ).toBeInTheDocument();
  });
});

describe("a tap", () => {
  it("reads the day tapped, keeps it, and leaves it at the next tap elsewhere", async () => {
    renderAt();
    await ready();
    const reader = within(board()).getByRole("slider");
    const touch = { pointerType: "touch", clientX: 0 };
    fireEvent.pointerDown(reader, touch);
    fireEvent.pointerLeave(reader, touch);
    fireEvent.focus(reader);

    expect(reader).toHaveAttribute("aria-valuenow", "1");
    fireEvent.pointerDown(entry("Mood"), { pointerType: "touch" });
    expect(board().querySelector('[data-part="panel"]')).toBeNull();
  });
});

describe("the smoothing", () => {
  it("is stated in the legend", async () => {
    renderAt();
    await ready();

    expect(within(board()).getByText(/^7-day averages:/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "30 days" }));
    expect(
      await within(board()).findByText(/^Daily values:/),
    ).toBeInTheDocument();
  });
});

describe("the states of All series", () => {
  it("loads with the legend, the chart and the nineteen rows in place", () => {
    renderAt();

    expect(within(board()).getAllByRole("button").length).toBe(19);
    expect(within(rows()).getAllByRole("figure")).toHaveLength(19);
    expect(rows().querySelectorAll('[data-waiting="true"]')).toHaveLength(19);
  });

  it("says how few days there are", async () => {
    api.statistics = (asked) => ({
      ...fullStatistics(asked),
      ...statisticsAnswer(asked, {
        days: 4,
        start: "2026-12-12",
        from: "2026-12-12",
        readiness: { state: "tooFewDays", pairedDays: 3, daysNeeded: 18 },
      }),
    });
    renderAt();

    expect(
      await screen.findByText(/Only 4 days since your start date/),
    ).toBeInTheDocument();
  });

  it("says that there is no data, without any empty chart", async () => {
    api.statistics = (asked) => statisticsAnswer(asked);
    renderAt();

    expect(
      await screen.findByText(/^No daily value since 17 Sep\./),
    ).toBeInTheDocument();
    expect(screen.queryByRole("figure")).toBeNull();
  });

  it("offers to try again when the answer fails", async () => {
    api.statisticsUnavailable = true;
    renderAt();
    expect(
      await screen.findByText("Couldn't load the insights"),
    ).toBeInTheDocument();
    api.statisticsUnavailable = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await ready();

    expect(drawn()).toHaveLength(5);
  });
});
