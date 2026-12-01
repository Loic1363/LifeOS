import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../test/app-providers";
import { FakeApi } from "../../test/fake-api";
import { NARROW_VIEWPORT_WIDTH, setViewportWidth } from "../../test/viewport";
import { createDataClient } from "../data";
import { defaultTheme, themeRegistry, toCustomProperties } from "../style";
import { appRoutes } from "./routes";
import { styleGuideSearchOf, styleGuideViewOf } from "./StyleGuideRoutes";

const dark = themeRegistry.resolve("default-dark");

let api: FakeApi;

function renderAt(
  path: string,
  initialThemeId = "default",
): ReturnType<typeof createMemoryRouter> {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders
      client={createDataClient({ retries: 0 })}
      initialThemeId={initialThemeId}
    >
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

const pane = (themeId: string): HTMLElement =>
  screen.getByTestId(`guide-pane-${themeId}`);

const scopeOf = (themeId: string): HTMLElement => {
  const scope = pane(themeId).querySelector<HTMLElement>("[data-theme]");
  if (scope === null) {
    throw new Error(`no scope for ${themeId}`);
  }
  return scope;
};

const tokenValue = (themeId: string, name: string): string | null =>
  within(pane(themeId)).getByText(name, { selector: "code" }).parentElement
    ?.textContent ?? null;

beforeEach(() => {
  api = new FakeApi("2026-11-18");
  api.install();
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the theme selector of the style guide", () => {
  it("shows the section in the theme of the application at first", () => {
    renderAt("/style-guide/colors", "default-dark");

    expect(
      screen.getByRole("button", { name: "Theme: Default Dark" }),
    ).toBeInTheDocument();
    expect(scopeOf("default-dark")).toHaveAttribute(
      "data-theme",
      "default-dark",
    );
    expect(tokenValue("default-dark", "--color-surface-canvas")).toContain(
      dark.color.surface.canvas,
    );
    expect(screen.getByRole("switch", { name: "Compare" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("previews another theme inside the style guide only, and stores nothing", () => {
    const router = renderAt("/style-guide/colors");
    fireEvent.click(screen.getByRole("button", { name: "Theme: Default" }));

    fireEvent.click(screen.getByRole("option", { name: "Default Dark" }));

    expect(router.state.location.search).toBe("?theme=default-dark");
    const scope = scopeOf("default-dark");
    for (const [name, value] of Object.entries(toCustomProperties(dark))) {
      expect(scope.style.getPropertyValue(name), name).toBe(value);
    }
    expect(scope.style.colorScheme).toBe("dark");
    expect(tokenValue("default-dark", "--color-text-primary")).toContain(
      dark.color.text.primary,
    );
    const root = document.documentElement;
    expect(root.dataset["theme"]).toBe("default");
    expect(root.style.getPropertyValue("--color-text-primary")).toBe(
      defaultTheme.color.text.primary,
    );
    expect(api.requestsTo("PUT", "/api/settings")).toHaveLength(0);
    expect(api.settings).toEqual({
      themeId: "default",
      styleId: "classic",
    });
  });

  it("reads the previewed theme from the address and ignores one it does not know", () => {
    renderAt("/style-guide/typography?theme=default-dark");
    expect(scopeOf("default-dark")).toBeInTheDocument();
    expect(document.documentElement.dataset["theme"]).toBe("default");
  });

  it("falls back to the theme of the application for an unknown theme", () => {
    renderAt("/style-guide/typography?theme=wallpaper");

    expect(scopeOf("default")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Theme: Default" }),
    ).toBeInTheDocument();
  });
});

describe("the Compare mode of the style guide", () => {
  it("shows the section in two themes side by side, each named", () => {
    const router = renderAt("/style-guide/charts-and-insights");

    fireEvent.click(screen.getByRole("switch", { name: "Compare" }));

    expect(router.state.location.search).toBe("?compare=default-dark");
    const panes = screen.getByTestId("guide-panes");
    expect(panes).toHaveAttribute("data-compared", "true");
    expect(
      [...panes.children].map((child) => child.getAttribute("data-testid")),
    ).toEqual(["guide-pane-default", "guide-pane-default-dark"]);
    expect(within(pane("default")).getByText("Default")).toBeInTheDocument();
    expect(
      within(pane("default-dark")).getByText("Default Dark"),
    ).toBeInTheDocument();
    for (const themeId of ["default", "default-dark"]) {
      expect(
        within(pane(themeId)).getByRole("region", { name: "Charts" }),
      ).toBeInTheDocument();
      expect(scopeOf(themeId)).toHaveAttribute("data-theme", themeId);
    }
    expect(
      screen.getByRole("button", { name: "Compared with: Default Dark" }),
    ).toBeInTheDocument();
    expect(document.documentElement.dataset["theme"]).toBe("default");
  });

  it("gives the same token two values, one per theme", () => {
    renderAt("/style-guide/colors?theme=default&compare=default-dark");

    expect(tokenValue("default", "--color-area-sleep-accent")).toContain(
      defaultTheme.color.area.sleep.accent,
    );
    expect(tokenValue("default-dark", "--color-area-sleep-accent")).toContain(
      dark.color.area.sleep.accent,
    );
  });

  it("keeps both sides at the same sideways scroll position", () => {
    renderAt("/style-guide/colors?compare=default-dark");
    const first = pane("default");
    const second = pane("default-dark");

    first.scrollLeft = 120;
    fireEvent.scroll(first);
    expect(second.scrollLeft).toBe(120);

    second.scrollLeft = 40;
    fireEvent.scroll(second);
    expect(first.scrollLeft).toBe(40);
  });

  it("lays both sides in one page flow, so that they scroll down together", () => {
    renderAt("/style-guide/colors?compare=default-dark");
    const panes = screen.getByTestId("guide-panes");

    expect(pane("default").parentElement).toBe(panes);
    expect(pane("default-dark").parentElement).toBe(panes);
    expect(panes.querySelectorAll("[data-testid^='guide-pane-']")).toHaveLength(
      2,
    );
  });

  it("drops the comparison when the theme shown becomes the compared one, and when it is switched off", () => {
    const router = renderAt(
      "/style-guide/colors?theme=default&compare=default-dark",
    );
    fireEvent.click(screen.getByRole("button", { name: "Theme: Default" }));
    fireEvent.click(screen.getByRole("option", { name: "Default Dark" }));

    expect(router.state.location.search).toBe("?theme=default-dark");
    expect(screen.getByTestId("guide-panes")).toHaveAttribute(
      "data-compared",
      "false",
    );

    fireEvent.click(screen.getByRole("switch", { name: "Compare" }));
    expect(router.state.location.search).toBe(
      "?theme=default-dark&compare=default",
    );
    fireEvent.click(screen.getByRole("switch", { name: "Compare" }));
    expect(router.state.location.search).toBe("?theme=default-dark");
  });

  it("shows the section menu and the selector on a narrow screen", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderAt("/style-guide/day-list");

    expect(
      within(
        screen.getByRole("navigation", { name: "Style guide sections" }),
      ).getAllByRole("link"),
    ).toHaveLength(20);
    expect(
      screen.getByRole("group", { name: "Theme shown in the style guide" }),
    ).toBeInTheDocument();
  });
});

describe("the Today hero of the style guide", () => {
  it("shows the Classic hero and the Source hero from the same sample day", () => {
    renderAt("/style-guide/today-hero");
    const section = screen.getByRole("region", { name: "Today hero" });
    const [classic, source] = within(section).getAllByRole("region", {
      name: "Progress",
    });

    expect(
      within(classic ?? section).getAllByRole("progressbar").length,
    ).toBeGreaterThanOrEqual(3);
    expect(
      within(source ?? section).getByRole("figure", {
        name: "Evolution score per week by pillar",
      }),
    ).toBeInTheDocument();
    expect(source?.parentElement).toHaveAttribute("data-style", "source");
    expect(
      within(section).getAllByRole("region", { name: "Key figures" }),
    ).toHaveLength(2);
  });

  it("shows both heroes in two themes side by side with Compare", () => {
    renderAt("/style-guide/today-hero?theme=default&compare=default-dark");

    for (const themeId of ["default", "default-dark"]) {
      const scope = scopeOf(themeId);
      expect(scope.querySelectorAll('[data-style="source"]')).toHaveLength(1);
      expect(
        within(scope).getAllByRole("region", { name: "Progress" }),
      ).toHaveLength(2);
    }
  });
});

describe("the style guide address", () => {
  it("carries the theme shown and the compared theme", () => {
    expect(styleGuideViewOf(new URLSearchParams(""))).toEqual({
      themeId: null,
      compareThemeId: null,
    });
    expect(
      styleGuideViewOf(
        new URLSearchParams("theme=default&compare=default-dark"),
      ),
    ).toEqual({ themeId: "default", compareThemeId: "default-dark" });
    expect(styleGuideSearchOf({ themeId: null, compareThemeId: null })).toBe(
      "",
    );
    expect(
      styleGuideSearchOf({ themeId: "default-dark", compareThemeId: null }),
    ).toBe("?theme=default-dark");
    expect(
      styleGuideSearchOf({ themeId: null, compareThemeId: "default-dark" }),
    ).toBe("?compare=default-dark");
  });
});
