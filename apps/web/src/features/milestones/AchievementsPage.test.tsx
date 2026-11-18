import { fireEvent, render, screen, within } from "@testing-library/react";
import { type ReactElement, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { ACHIEVEMENTS } from "../../../test/reward-fixtures";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { createDataClient, DataProvider } from "../../data";
import { AchievementsPage } from "./AchievementsPage";
import { type AchievementFilters, DEFAULT_FILTERS } from "./achievements-view";

const FULL_HD_WIDTH = 1920;

let api: FakeApi;

function Page(): ReactElement {
  const [filters, setFilters] = useState<AchievementFilters>(DEFAULT_FILTERS);
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <AchievementsPage
      filters={filters}
      openId={openId}
      onFilters={setFilters}
      onOpen={setOpenId}
    />
  );
}

function renderPage(): void {
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <Page />
    </DataProvider>,
  );
}

async function rows(): Promise<readonly HTMLElement[]> {
  const list = await screen.findByRole("list", { name: "Achievements" });
  return within(list).getAllByRole("button");
}

async function names(): Promise<readonly (string | null)[]> {
  return (await rows()).map((row) => row.getAttribute("aria-label"));
}

beforeEach(() => {
  api = new FakeApi("2026-11-11");
  api.achievements = ACHIEVEMENTS;
  api.install();
  setViewportWidth(FULL_HD_WIDTH);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AchievementsPage", () => {
  it("shows the badges unlocked out of the total and the coins from achievements", async () => {
    renderPage();

    expect(await screen.findByText("4 of 17")).toBeInTheDocument();
    expect(screen.getByText("badges unlocked")).toBeInTheDocument();
    expect(screen.getByText("95 coins from achievements")).toBeInTheDocument();
  });

  it("lists every achievement, the most recent unlock first", async () => {
    renderPage();

    expect(await names()).toEqual([
      "Nights of 7 h or more, details",
      "Distance run, details",
      "Under 100 kg, details",
      "First marathon, details",
      "Books finished, details",
    ]);
  });

  it("shows a row with its badge, its description, its tiers with their dates and its progress", async () => {
    renderPage();
    const row = (await rows())[1] ?? document.body;

    expect(
      within(row).getByRole("img", { name: "Distance run, 100 km, silver" }),
    ).toHaveAttribute("data-locked", "false");
    expect(within(row).getByText("Distance run")).toBeInTheDocument();
    expect(
      within(row).getByText("Kilometres run in total."),
    ).toBeInTheDocument();
    expect(within(row).getByText("Bronze · 2 May 2026")).toBeInTheDocument();
    expect(within(row).getByText("Silver · 12 Oct 2026")).toHaveAttribute(
      "data-unlocked",
      "true",
    );
    expect(within(row).getByText("Gold")).toHaveAttribute(
      "data-unlocked",
      "false",
    );
    expect(within(row).getByText("138 of 300 km")).toBeInTheDocument();
    expect(
      within(row).getByRole("progressbar", {
        name: "Progress of Distance run",
      }),
    ).toHaveAttribute("aria-valuenow", "46");
  });

  it("shows a locked badge and the one tier of a single-tier achievement", async () => {
    renderPage();
    const marathon = (await rows())[3] ?? document.body;
    const under100 = (await rows())[2] ?? document.body;

    expect(
      within(marathon).getByRole("img", { name: "First marathon, locked" }),
    ).toHaveAttribute("data-locked", "true");
    expect(within(marathon).getByText("Diamond")).toBeInTheDocument();
    expect(
      within(under100).getByText("Gold · 20 Sep 2026"),
    ).toBeInTheDocument();
    expect(within(under100).queryByRole("progressbar")).toBeNull();
  });

  it("filters by category", async () => {
    renderPage();
    await rows();

    fireEvent.click(screen.getByRole("radio", { name: /^Running/ }));

    expect(await names()).toEqual([
      "Distance run, details",
      "First marathon, details",
    ]);
  });

  it("filters by status: unlocked, in progress, locked", async () => {
    renderPage();
    await rows();

    fireEvent.click(screen.getByRole("radio", { name: "Unlocked" }));
    expect(await names()).toHaveLength(3);

    fireEvent.click(screen.getByRole("radio", { name: "In progress" }));
    expect(await names()).toEqual([
      "Nights of 7 h or more, details",
      "Distance run, details",
      "First marathon, details",
    ]);

    fireEvent.click(screen.getByRole("radio", { name: "Locked" }));
    expect(await names()).toEqual([
      "First marathon, details",
      "Books finished, details",
    ]);
  });

  it("says so when no achievement matches", async () => {
    renderPage();
    await rows();

    fireEvent.click(screen.getByRole("radio", { name: /^Gym/ }));

    expect(
      await screen.findByText("No achievement matches these filters"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Achievements" })).toBeNull();
  });

  it("sorts by category and by the closest to the next tier", async () => {
    renderPage();
    await rows();

    fireEvent.click(screen.getByRole("button", { name: /Sort/ }));
    fireEvent.click(screen.getByRole("option", { name: "Category" }));
    expect((await names())[0]).toBe("Distance run, details");

    fireEvent.click(screen.getByRole("button", { name: /Sort/ }));
    fireEvent.click(
      screen.getByRole("option", { name: "Closest to next tier" }),
    );
    expect(await names()).toEqual([
      "Nights of 7 h or more, details",
      "Distance run, details",
      "First marathon, details",
      "Books finished, details",
      "Under 100 kg, details",
    ]);
  });

  it("opens the detail of an achievement with every tier at four times its grid", async () => {
    renderPage();

    fireEvent.click(
      await screen.findByRole("button", { name: "Distance run, details" }),
    );
    const panel = await screen.findByRole("dialog", { name: "Distance run" });
    const tiers = within(
      within(panel).getByRole("list", { name: "Tiers" }),
    ).getAllByRole("listitem");

    expect(within(panel).getByText("Running")).toBeInTheDocument();
    expect(within(panel).getByText("138 of 300 km")).toBeInTheDocument();
    expect(tiers.map((tier) => tier.textContent)).toEqual([
      "BronzeDistance run, 25 km2 May 2026+10 coins",
      "SilverDistance run, 100 km12 Oct 2026+25 coins",
      "GoldDistance run, 300 kmLocked+50 coins",
      "PlatinumDistance run, 1,000 kmLocked+100 coins",
      "DiamondDistance run, 2,500 kmLocked+250 coins",
    ]);
    expect(
      tiers.map((tier) => tier.querySelector("canvas")?.getAttribute("width")),
    ).toEqual(["128", "128", "128", "128", "128"]);
    expect(
      within(panel).getByRole("img", {
        name: "Distance run, 300 km, gold, locked",
      }),
    ).toHaveAttribute("data-locked", "true");
  });

  it("closes the detail", async () => {
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", { name: "Under 100 kg, details" }),
    );
    const panel = await screen.findByRole("dialog", { name: "Under 100 kg" });

    fireEvent.click(within(panel).getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the detail full screen on a phone", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderPage();

    fireEvent.click(
      await screen.findByRole("button", { name: "First marathon, details" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "First marathon" }),
    ).toHaveAttribute("data-layout", "narrow");
  });

  it("offers to retry when the achievements cannot be loaded", async () => {
    api.achievementsUnavailable = true;
    renderPage();

    expect(
      await screen.findByText("Couldn't load the achievements"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Achievements" })).toBeNull();
  });
});
