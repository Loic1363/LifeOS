import { render, renderHook, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import {
  defaultTheme,
  themeRegistry,
  toCustomProperties,
  type Theme,
} from "../../style";
import {
  ThemeProvider,
  ThemeScope,
  useTheme,
  useThemeMediaQueries,
  useThemeRegistry,
} from "./ThemeProvider";

const dark = themeRegistry.resolve("default-dark");

function ThemeName(): ReactElement {
  return <span data-testid="theme-name">{useTheme().label}</span>;
}

function names(): (string | null)[] {
  return screen.getAllByTestId("theme-name").map((node) => node.textContent);
}

describe("ThemeProvider", () => {
  it("gives the default theme and the shipped registry without a provider", () => {
    const { result } = renderHook(() => ({
      theme: useTheme(),
      registry: useThemeRegistry(),
    }));

    expect(result.current.theme).toBe(defaultTheme);
    expect(result.current.registry).toBe(themeRegistry);
  });

  it("applies its theme to the page and to every component under it", () => {
    render(
      <ThemeProvider theme={dark}>
        <ThemeName />
      </ThemeProvider>,
    );
    const root = document.documentElement;

    expect(names()).toEqual(["Default Dark"]);
    expect(root.dataset["theme"]).toBe("default-dark");
    expect(root.style.colorScheme).toBe("dark");
    for (const [name, value] of Object.entries(toCustomProperties(dark))) {
      expect(root.style.getPropertyValue(name), name).toBe(value);
    }
  });

  it("replaces the background the page took from a stale local copy", () => {
    const root = document.documentElement;
    root.style.backgroundColor = defaultTheme.color.surface.canvas;
    const light = root.style.backgroundColor;

    render(
      <ThemeProvider theme={dark}>
        <ThemeName />
      </ThemeProvider>,
    );

    expect(root.style.backgroundColor).not.toBe(light);
    root.style.backgroundColor = dark.color.surface.canvas;
    const darkBackground = root.style.backgroundColor;
    render(
      <ThemeProvider theme={dark}>
        <ThemeName />
      </ThemeProvider>,
    );
    expect(root.style.backgroundColor).toBe(darkBackground);
  });

  it("restyles the page when the theme changes", () => {
    const page = (theme: Theme): ReactElement => (
      <ThemeProvider theme={theme}>
        <ThemeName />
      </ThemeProvider>
    );
    const { rerender } = render(page(dark));
    rerender(page(defaultTheme));
    const root = document.documentElement;

    expect(names()).toEqual(["Default"]);
    expect(root.dataset["theme"]).toBe("default");
    expect(root.style.colorScheme).toBe("light");
    expect(root.style.getPropertyValue("--color-surface-canvas")).toBe(
      defaultTheme.color.surface.canvas,
    );
  });

  it("derives the media queries from the breakpoints of its theme", () => {
    const { result } = renderHook(() => useThemeMediaQueries(), {
      wrapper: ({ children }) => (
        <ThemeProvider
          theme={{
            ...defaultTheme,
            scale: {
              ...defaultTheme.scale,
              breakpointsPx: {
                ...defaultTheme.scale.breakpointsPx,
                narrow: 600,
              },
            },
          }}
        >
          {children}
        </ThemeProvider>
      ),
    });

    expect(result.current.narrow).toBe("(width < 600px)");
    expect(result.current.belowSplit).toBe("(width < 1280px)");
    expect(result.current.reducedMotion).toBe(
      "(prefers-reduced-motion: reduce)",
    );
  });
});

describe("ThemeScope", () => {
  it("styles only its own container and leaves the page in its theme", () => {
    render(
      <ThemeProvider theme={defaultTheme}>
        <ThemeName />
        <ThemeScope theme={dark} className="sample">
          <ThemeName />
        </ThemeScope>
      </ThemeProvider>,
    );
    const scope = screen.getAllByTestId("theme-name")[1]?.parentElement;
    const root = document.documentElement;

    expect(names()).toEqual(["Default", "Default Dark"]);
    expect(root.dataset["theme"]).toBe("default");
    expect(root.style.getPropertyValue("--color-text-primary")).toBe(
      defaultTheme.color.text.primary,
    );
    expect(scope).toHaveAttribute("data-theme", "default-dark");
    expect(scope).toHaveAttribute("data-card-surface", "tinted");
    expect(scope).toHaveAttribute("data-chart-curve", "smooth");
    expect(scope).toHaveClass("sample");
    expect(scope?.style.colorScheme).toBe("dark");
    for (const [name, value] of Object.entries(toCustomProperties(dark))) {
      expect(scope?.style.getPropertyValue(name), name).toBe(value);
    }
  });

  it("keeps the registry of the page", () => {
    const registry = { ...themeRegistry };
    const { result } = renderHook(() => useThemeRegistry(), {
      wrapper: ({ children }) => (
        <ThemeProvider theme={defaultTheme} registry={registry}>
          <ThemeScope theme={dark}>{children}</ThemeScope>
        </ThemeProvider>
      ),
    });

    expect(result.current).toBe(registry);
  });
});
