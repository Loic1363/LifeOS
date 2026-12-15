import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  drawnMaps,
  failToDrawMaps,
  fakeStillMapModule,
  forgetDrawnMaps,
} from "../../../test/fake-still-map";
import { defaultTheme, themeRegistry } from "../../style";
import { ThemeProvider } from "../theme/ThemeProvider";
import { RouteMap } from "./RouteMap";
import type { MapBackground } from "./route-map-style";

vi.mock("./still-map", () => fakeStillMapModule());

const BACKGROUND: MapBackground = {
  tiles: "http://lifeos.test/api/road/map/tiles/{z}/{x}/{y}?version=v1",
  minZoom: 0,
  maxZoom: 12,
  bounds: { west: 172, south: -43.85, east: 173.1, north: -43.1 },
};
const LINES = [
  [
    { latitude: -43.58, longitude: 172.57 },
    { latitude: -43.55, longitude: 172.68 },
  ],
];
const PLACES = [{ latitude: -43.3, longitude: 172.59 }];

afterEach(() => {
  forgetDrawnMaps();
});

describe("RouteMap", () => {
  it("draws the route inside its bounds, with its name and its credit", async () => {
    render(
      <RouteMap
        background={BACKGROUND}
        lines={LINES}
        places={PLACES}
        label="Map of the drives"
      />,
    );
    await waitFor(() => {
      expect(drawnMaps).toHaveLength(1);
    });

    expect(drawnMaps[0]?.bounds).toEqual({
      west: 172.57,
      south: -43.58,
      east: 172.68,
      north: -43.3,
    });
    expect(drawnMaps[0]?.marginPx).toBe(
      defaultTheme.scale.mapMetricsPx.fitMargin,
    );
    const picture = screen.getByRole("img", { name: "Map of the drives" });
    expect(drawnMaps[0]?.container).toBe(picture);
    expect(picture.parentElement).toHaveAttribute("data-state", "waiting");
    act(() => {
      drawnMaps[0]?.onDrawn();
    });
    expect(picture.parentElement).toHaveAttribute("data-state", "drawn");
    expect(
      screen.getByRole("link", { name: "© OpenStreetMap" }),
    ).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
  });

  it("shows a note and no credit without a background", async () => {
    render(
      <RouteMap
        background={null}
        lines={LINES}
        places={PLACES}
        label="Map"
        note="Map background not installed"
      />,
    );
    await waitFor(() => {
      expect(drawnMaps).toHaveLength(1);
    });

    expect(screen.getByText("Map background not installed")).toBeVisible();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("draws again in the colors of another theme, and removes the map it leaves", async () => {
    const dark = themeRegistry.find("default-dark") ?? defaultTheme;
    const map = (
      <RouteMap
        background={BACKGROUND}
        lines={LINES}
        places={PLACES}
        label="Map"
      />
    );
    const { rerender, unmount } = render(
      <ThemeProvider theme={defaultTheme}>{map}</ThemeProvider>,
    );
    await waitFor(() => {
      expect(drawnMaps).toHaveLength(1);
    });
    rerender(<ThemeProvider theme={dark}>{map}</ThemeProvider>);
    await waitFor(() => {
      expect(drawnMaps).toHaveLength(2);
    });

    expect(drawnMaps[0]?.removed).toBe(true);
    expect(JSON.stringify(drawnMaps[1]?.style)).toContain(dark.map.ground);
    unmount();
    expect(drawnMaps[1]?.removed).toBe(true);
  });

  it("says quietly that the map could not be drawn", async () => {
    failToDrawMaps();
    render(
      <RouteMap
        background={BACKGROUND}
        lines={LINES}
        places={PLACES}
        label="Map"
      />,
    );

    expect(await screen.findByText("The map could not be drawn")).toBeVisible();
  });
});
