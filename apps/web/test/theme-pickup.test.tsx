import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appRoutes } from "../src/app/routes";
import { createDataClient } from "../src/data";
import {
  FIRST_PAINT_STORAGE_KEY,
  defaultTheme,
  themeRegistry,
  toCustomProperties,
  type Theme,
} from "../src/style";
import {
  AreaChip,
  BarChart,
  GymFigure,
  LineChart,
  PixelBadge,
  PixelCoin,
  ThemeProvider,
  useNarrowViewport,
  type ChartBar,
} from "../src/ui";
import { drawBadge } from "../src/ui/pixel/badges";
import { AppProviders } from "./app-providers";
import { FakeApi } from "./fake-api";
import {
  type FakeCanvases,
  installFakeCanvases,
  installFakeImages,
} from "./fake-canvas";
import { TEST_THEME_ID, registryWithTestTheme } from "./test-themes";
import { setViewportWidth } from "./viewport";

const TODAY = "2026-11-18";
const testTheme = registryWithTestTheme.resolve(TEST_THEME_ID);

let api: FakeApi;
let canvases: FakeCanvases;

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  canvases = installFakeCanvases();
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderAppAt(path: string): ReturnType<typeof createMemoryRouter> {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders
      client={createDataClient({ retries: 0 })}
      registry={registryWithTestTheme}
    >
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

function inTheme(theme: Theme, children: ReactNode): ReactElement {
  return (
    <ThemeProvider theme={theme} registry={registryWithTestTheme}>
      {children}
    </ThemeProvider>
  );
}

const WEEKS: readonly ChartBar[] = [8, 12, 4].map((value, index) => ({
  key: `2026-W${String(44 + index)}`,
  label: `W${String(44 + index)}`,
  title: `Week ${String(44 + index)}`,
  value,
  valueText: `${String(value)} drinks`,
}));

const WEIGHTS = [101, 100.6, 100.9, 100.2].map((value, index) => ({
  date: new Date(2026, 10, 9 + index),
  value,
}));

describe("a theme file added outside the shipped themes", () => {
  it("is registered from its file alone and is not part of the application", () => {
    expect(registryWithTestTheme.themes.map((theme) => theme.id)).toEqual([
      "default",
      "default-dark",
      TEST_THEME_ID,
    ]);
    expect(testTheme.label).toBe("Test Contrast");
    expect(themeRegistry.find(TEST_THEME_ID)).toBeNull();
  });

  it("defines every custom property of the default theme", () => {
    expect(Object.keys(toCustomProperties(testTheme)).sort()).toEqual(
      Object.keys(toCustomProperties(defaultTheme)).sort(),
    );
  });

  it("is offered in Settings with its preview and, once chosen, restyles the whole page", async () => {
    renderAppAt("/settings");
    const themes = await screen.findByRole("radiogroup", { name: "Theme" });
    const option = within(themes).getByRole("radio", {
      name: "Test Contrast",
    });
    expect(
      themes.querySelector(`[data-theme="${TEST_THEME_ID}"]`),
    ).not.toBeNull();
    expect(document.documentElement.dataset["theme"]).toBe("default");

    fireEvent.click(option);

    const root = document.documentElement;
    await waitFor(() => {
      expect(root.dataset["theme"]).toBe(TEST_THEME_ID);
    });
    for (const [name, value] of Object.entries(toCustomProperties(testTheme))) {
      expect(root.style.getPropertyValue(name), name).toBe(value);
    }
    expect(root.dataset["cardSurface"]).toBe("plain");
    expect(root.dataset["chartCurve"]).toBe("straight");
    await waitFor(() => {
      expect(api.settings).toEqual({
        themeId: TEST_THEME_ID,
        styleId: "classic",
      });
    });
    expect(
      JSON.parse(window.localStorage.getItem(FIRST_PAINT_STORAGE_KEY) ?? "{}"),
    ).toEqual({
      themeId: TEST_THEME_ID,
      scheme: "light",
      canvas: testTheme.color.surface.canvas,
    });
  });

  it("is offered in the theme chooser of the account menu", async () => {
    renderAppAt("/");
    fireEvent.click(await screen.findByRole("button", { name: /^Account/ }));
    fireEvent.click(
      within(screen.getByRole("menu", { name: "Account" })).getByRole(
        "menuitem",
        { name: "Theme: Default" },
      ),
    );
    const themes = screen.getByRole("radiogroup", { name: "Theme" });

    expect(
      within(themes)
        .getAllByRole("radio")
        .map((radio) => [
          radio.getAttribute("value"),
          (radio as HTMLInputElement).checked,
        ]),
    ).toEqual([
      ["default", true],
      ["default-dark", false],
      [TEST_THEME_ID, false],
    ]);

    fireEvent.click(
      within(themes).getByRole("radio", { name: "Test Contrast" }),
    );
    await waitFor(() => {
      expect(document.documentElement.dataset["theme"]).toBe(TEST_THEME_ID);
    });
  });

  it("appears in the theme selector of the style guide", async () => {
    renderAppAt("/style-guide/colors");
    fireEvent.click(
      await screen.findByRole("button", { name: "Theme: Default" }),
    );

    expect(
      within(screen.getByRole("listbox", { name: "Theme" }))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Default", "Default Dark", "Test Contrast"]);
  });
});

describe("components under the test theme, with no change of their own", () => {
  it("paint the pixel drawings with its palette and repaint when the theme changes", () => {
    const badge = (
      <PixelBadge
        category="running"
        tier="gold"
        family="longest-run"
        scale={1}
        label="Longest run, gold"
      />
    );
    const { rerender } = render(inTheme(defaultTheme, badge));
    const canvas = screen
      .getByRole("img", { name: "Longest run, gold" })
      .querySelector("canvas");
    if (canvas === null) {
      throw new Error("no canvas");
    }
    const drawn = drawBadge({
      category: "running",
      tier: "gold",
      family: "longest-run",
    });
    const paintedWith = (theme: Theme): Map<string, string> => {
      const wanted = new Map<string, string>();
      drawn.each((x, y, color) => {
        wanted.set(`${String(x)},${String(y)}`, theme.color.pixel[color]);
      });
      return wanted;
    };

    expect(canvases.contextOf(canvas).pixels(1)).toEqual(
      paintedWith(defaultTheme),
    );
    rerender(inTheme(testTheme, badge));
    expect(canvases.contextOf(canvas).pixels(1)).toEqual(
      paintedWith(testTheme),
    );
    expect(testTheme.color.pixel.ink).not.toBe(defaultTheme.color.pixel.ink);
  });

  it("look the artwork up in the folder of the theme first, then in the shared folder", async () => {
    installFakeImages({
      "/files/shared-coin": { width: 16, height: 16 },
      "/files/themed-coin": { width: 16, height: 16 },
    });
    const artwork = new Map([
      ["chest/coin.png", "/files/shared-coin"],
      [`${TEST_THEME_ID}/chest/coin.svg`, "/files/themed-coin"],
    ]);
    const { rerender } = render(
      inTheme(defaultTheme, <PixelCoin scale={1} artwork={artwork} />),
    );
    await act(async () => {
      await Promise.resolve();
    });
    const drawnImages = (): string[] =>
      [...document.querySelectorAll("canvas")].flatMap((canvas) =>
        canvases
          .contextOf(canvas)
          .images()
          .map((call) => (call.source as HTMLImageElement).src),
      );
    expect(drawnImages()).toContain("/files/shared-coin");
    expect(drawnImages()).not.toContain("/files/themed-coin");

    rerender(inTheme(testTheme, <PixelCoin scale={1} artwork={artwork} />));
    await act(async () => {
      await Promise.resolve();
    });
    expect(drawnImages()).toContain("/files/themed-coin");
  });

  it("draw the charts with its metrics and its curve", () => {
    render(
      inTheme(
        testTheme,
        <>
          <BarChart
            title="Drinks"
            summary="Three weeks."
            bars={WEEKS}
            formatTick={String}
          />
          <LineChart
            title="Weight"
            summary="Four weights."
            series={[
              {
                id: "weight",
                label: "Weight",
                points: WEIGHTS,
                tone: "strong",
              },
            ]}
            formatValue={String}
          />
        </>,
      ),
    );
    const bars = screen
      .getByRole("figure", { name: "Drinks" })
      .querySelectorAll('rect[data-part="bar"]');
    const line = screen
      .getByRole("figure", { name: "Weight" })
      .querySelector("path[data-tone='strong']");

    expect(bars.length).toBe(3);
    for (const bar of bars) {
      expect(Number(bar.getAttribute("width"))).toBe(
        testTheme.scale.chartMetricsPx.barMax,
      );
    }
    expect(line?.getAttribute("d")).not.toMatch(/C/);
  });

  it("size the gym figure and the narrow layout from its scale", () => {
    setViewportWidth(800);
    const narrowIn = (theme: Theme): boolean =>
      renderHook(() => useNarrowViewport(), {
        wrapper: ({ children }) => inTheme(theme, children),
      }).result.current;

    expect(narrowIn(defaultTheme)).toBe(false);
    expect(narrowIn(testTheme)).toBe(true);

    const { rerender } = render(
      inTheme(defaultTheme, <GymFigure figure="plank" label="Plank" />),
    );
    expect(screen.getByRole("img", { name: "Plank" })).toHaveClass(
      "gf-simplified",
    );
    rerender(inTheme(testTheme, <GymFigure figure="plank" label="Plank" />));
    expect(screen.getByRole("img", { name: "Plank" })).not.toHaveClass(
      "gf-simplified",
    );
  });

  it("switch its component variants on the page, where the stylesheets read them", () => {
    render(inTheme(testTheme, <AreaChip area="sleep" label="Sleep" />));
    const root = document.documentElement;

    expect(root.getAttribute("data-card-surface")).toBe("plain");
    expect(root.getAttribute("data-chart-curve")).toBe("straight");
    expect(root.style.colorScheme).toBe("light");
    expect(screen.getByText("Sleep").parentElement).toHaveAttribute(
      "data-area",
      "sleep",
    );
  });
});
