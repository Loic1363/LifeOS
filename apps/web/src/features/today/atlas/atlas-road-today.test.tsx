import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../../test/fake-api";
import {
  drawnMaps,
  fakeStillMapModule,
  forgetDrawnMaps,
} from "../../../../test/fake-still-map";
import { renderToday } from "../../../../test/render-today";
import {
  DEPOT,
  INSTALLED_MAP,
  readyRoadDay,
} from "../../../../test/road-fixtures";
import { ROAD_NOT_CONFIGURED_KEY } from "./road-memory";

vi.mock("../../../ui/RouteMap/still-map", () => fakeStillMapModule());

const TODAY = "2026-11-11";
const YESTERDAY = "2026-11-10";
const FRAME_AT_1920_PX = 1624;
const FRAME_ON_A_PHONE_PX = 358;
const NOON_ON_TODAY = (): Date => new Date("2026-11-11T11:00:00.000Z");

let api: FakeApi;

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.roadConfigured = true;
  api.roadMap = INSTALLED_MAP;
  api.roadDays = { [TODAY]: readyRoadDay(TODAY) };
  api.install();
});

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  forgetDrawnMaps();
});

function openToday(styleId = "atlas"): void {
  renderToday({ now: NOON_ON_TODAY, styleId });
}

function findRoad(): Promise<HTMLElement> {
  return screen.findByRole("region", { name: "On the road" });
}

async function findRoadIn(state: string): Promise<HTMLElement> {
  await waitFor(async () => {
    expect(await findRoad()).toHaveAttribute("data-state", state);
  });
  return findRoad();
}

function inReadingOrder(one: Element, other: Element): number {
  return one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING
    ? -1
    : 1;
}

function roadRequests(): readonly string[] {
  return api.requests
    .map((request) => request.path)
    .filter((path) => path.includes("/road"));
}

describe("On the road, in Today", () => {
  it.each([
    ["split", FRAME_AT_1920_PX],
    ["stacked", FRAME_ON_A_PHONE_PX],
  ])(
    "is the last item of the rail, directly under the records, in a %s frame",
    async (span, width) => {
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
        width,
      );
      openToday();
      const road = await findRoadIn("ready");
      const records = screen.getByRole("region", { name: "Records" });

      expect(road.parentElement).toHaveAttribute("data-span", span);
      expect(records.nextElementSibling).toBe(road);
      expect(road.nextElementSibling).toBeNull();
    },
  );

  it("leaves the weekly targets directly followed by the day list", async () => {
    openToday();
    await findRoadIn("ready");
    const targets = screen.getByRole("region", { name: "Weekly targets" });

    expect(targets.parentElement?.nextElementSibling).toBe(
      screen.getByRole("region", { name: "Wednesday" }),
    );
  });

  it("tells the rail when there is a map to align with the weekly targets", async () => {
    openToday();
    expect(await findRoad()).toHaveAttribute("data-map", "true");
    expect(await findRoadIn("ready")).toHaveAttribute("data-map", "true");
  });

  it("has no map to align on a day without a track, or without an answer", async () => {
    const day = readyRoadDay(TODAY);
    api.roadDays = { [TODAY]: { ...day, track: { ...day.track, lines: [] } } };
    openToday();

    expect(await findRoadIn("ready")).toHaveAttribute("data-map", "false");
  });

  it("reads in one column: the map, the figures, the stops, the week, then the totals", async () => {
    openToday();
    const road = within(await findRoadIn("ready"));
    const parts = [
      await road.findByRole("img", { name: /^Map of the day's track/ }),
      road.getByText("65.2 km · 1 h 12 min"),
      road.getByText("3 drives"),
      road.getByRole("list", { name: "Stops" }),
      road.getByRole("list", { name: "Week 46" }),
      road.getByText("November 2026"),
      road.getByText("2026"),
    ];

    expect(parts.toSorted(inReadingOrder)).toEqual(parts);
  });

  it.each(["classic", "source"])("is never asked for in %s", async (style) => {
    openToday(style);
    await screen.findByRole("region", { name: "Day" });

    expect(screen.queryByText("On the road")).toBeNull();
    expect(roadRequests()).toEqual([]);
  });

  it("shows a ready day: its map, its figures, its stops, its week and its totals", async () => {
    openToday();
    const road = await findRoadIn("ready");

    expect(within(road).getByText("65.2 km · 1 h 12 min")).toBeVisible();
    expect(within(road).getByText("3 drives")).toBeVisible();
    const stops = within(
      within(road).getByRole("list", { name: "Stops" }),
    ).getAllByRole("listitem");
    expect(stops).toHaveLength(2);
    expect(within(road).getByText("Harbourline Depot")).toHaveAttribute(
      "data-named",
      "true",
    );
    expect(within(road).getByText("Lincoln")).toHaveAttribute(
      "data-named",
      "false",
    );
    expect(
      within(within(road).getByRole("list", { name: "Week 46" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(7);
    expect(within(road).getByText("614 km")).toBeVisible();
    expect(within(road).getByText("14,188 km")).toBeVisible();
    await waitFor(() => {
      expect(drawnMaps.filter((map) => !map.removed)).toHaveLength(1);
    });
    expect(JSON.stringify(drawnMaps.at(-1)?.style)).toContain(
      `${window.location.origin}/api/road/map/tiles/`,
    );
    expect(
      within(road).getByRole("link", { name: "© OpenStreetMap" }),
    ).toBeVisible();
  });

  it("draws the track on a plain background when no map is installed", async () => {
    api.roadMap = { state: "missing" };
    openToday();

    expect(
      await screen.findByText("Map background not installed"),
    ).toBeVisible();
    await waitFor(() => {
      expect(drawnMaps).not.toHaveLength(0);
    });
    expect(JSON.stringify(drawnMaps.at(-1)?.style)).not.toContain("/api/");
    expect(screen.queryByRole("link", { name: "© OpenStreetMap" })).toBeNull();
  });

  it("shows five stops, then the others on demand", async () => {
    api.roadDays = {
      [TODAY]: readyRoadDay(TODAY, {
        stops: Array.from({ length: 8 }, () => DEPOT),
      }),
    };
    openToday();
    const road = await findRoadIn("ready");
    const count = (): number =>
      within(within(road).getByRole("list", { name: "Stops" })).getAllByRole(
        "listitem",
      ).length;

    expect(count()).toBe(5);
    fireEvent.click(within(road).getByRole("button", { name: "Show 3 more" }));
    expect(count()).toBe(8);
    fireEvent.click(within(road).getByRole("button", { name: "Show fewer" }));
    expect(count()).toBe(5);
  });

  it("follows the day shown", async () => {
    openToday();
    await findRoadIn("ready");
    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));
    const road = await findRoadIn("empty");

    expect(within(road).getByText("No drive this day")).toBeVisible();
    expect(within(road).queryByRole("img")).toBeNull();
    expect(within(road).getByText("614 km")).toBeVisible();
    expect(roadRequests()).toContain(`/api/road/day/${YESTERDAY}`);
  });

  it("says quietly that road data could not be read", async () => {
    api.roadDays = {
      [TODAY]: { state: "unavailable", date: TODAY, reason: "key_refused" },
    };
    openToday();
    const road = await findRoadIn("unavailable");

    expect(road).toHaveTextContent(/^On the roadRoad data could not be read$/);
  });

  it("says the same when LifeOS itself does not answer", async () => {
    api.roadFails = true;
    openToday();
    const road = await findRoadIn("unavailable");

    expect(within(road).getByText("Road data could not be read")).toBeVisible();
  });

  it("holds its place while it waits, without holding the rest of Today", async () => {
    const answer = window.fetch.bind(window);
    vi.stubGlobal("fetch", (input: string, init?: RequestInit) =>
      input.includes("/road/day/")
        ? new Promise(() => undefined)
        : answer(input, init),
    );
    openToday();
    const road = await findRoad();
    await screen.findByText("Level 0");

    expect(road).toHaveAttribute("aria-busy", "true");
    expect(road).toHaveAttribute("data-state", "loading");
    expect(road.parentElement).toContainElement(
      screen.getByRole("region", { name: "Records" }),
    );
  });

  it("is not shown when road data is not configured, and remembers a yes and nothing else", async () => {
    api.roadConfigured = false;
    openToday();
    await waitFor(() => {
      expect(window.localStorage.getItem(ROAD_NOT_CONFIGURED_KEY)).toBe("yes");
    });

    expect(screen.queryByText("On the road")).toBeNull();
  });

  it("asks again on the next visit, without a placeholder, and shows the block once configured", async () => {
    window.localStorage.setItem(ROAD_NOT_CONFIGURED_KEY, "yes");
    openToday();
    expect(screen.queryByText("On the road")).toBeNull();

    await findRoadIn("ready");
    expect(window.localStorage.getItem(ROAD_NOT_CONFIGURED_KEY)).toBeNull();
  });
});
