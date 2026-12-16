import { describe, expect, it } from "vitest";
import defaultReference from "../../test/default-theme-reference.json";
import {
  areaNames,
  colorDistance,
  contrastRatio,
  defaultScale,
  defaultTheme,
  pixelColorNames,
  RESERVED_THEME_IDS,
  themeRegistry,
  themeRegistryOf,
  THEME_ID_MAX_LENGTH,
  toCustomProperties,
  type Theme,
  type ThemeModule,
} from ".";
import {
  contrastPairsOf,
  contrastShortfallsOf,
  MARK_CONTRAST,
  TEXT_CONTRAST,
} from "./theme-contrast";

const themeFiles = import.meta.glob<ThemeModule>(
  ["./themes/*.ts", "!./themes/*.test.ts"],
  { eager: true },
);

const NEW_TOKEN_GROUPS = [
  "--color-pixel-",
  "--figure-",
  "--hatch-",
  "--shadow-",
  "--size-theme-preview",
  "--size-guide-menu",
  "--size-file-",
  "--size-upload-panel",
  "--color-status-",
  "--size-release-notes",
  "--size-version-column",
  "--size-field-date",
  "--color-home-",
  "--size-plan-",
  "--chart-tick-",
  "--size-grouped-list-",
  "--sticky-top-",
  "--motion-count-up",
  "--motion-ring-fill",
  "--ease-",
  "--opacity-layer-",
  "--color-surface-band",
  "--chart-progress-height-thick",
  "--chart-ring-",
  "--chart-stacked-",
  "--chart-end-",
  "--proportion-choice-compact",
  "--size-hero-",
  "--size-video-thumbnail-",
  "--proportion-video",
  "--calendar-month-compact-row",
  "--calendar-week-",
  "--calendar-day-mark",
  "--size-atlas-",
  "--size-sparkline-",
  "--map-",
  "--color-map-",
  "--size-insights-",
  "--size-series-swatch",
  "--size-menu-max",
  "--chart-series-dash-",
  "--color-strength-",
  "--chart-bar-min",
  "--chart-segment-gap",
  "--chart-height-board",
  "--chart-height-series-row",
];

const REMOVED_WITH_THE_HOUR_GRID = [
  "--calendar-day-heading",
  "--calendar-hour-height",
  "--calendar-hour-column",
  "--calendar-hour-column-narrow",
  "--calendar-event-inset-x",
  "--calendar-event-inset-top",
  "--calendar-event-inset-bottom",
  "--calendar-event-min",
  "--calendar-all-day-line",
  "--calendar-now-dot",
  "--calendar-detail-card",
];

const REMOVED_WITH_THE_DAY_TILES = [
  "--size-day-tile",
  "--size-day-tile-inset",
  "--size-day-tile-text-max",
  "--color-tile-body",
  "--color-tile-sleep",
  "--color-tile-activity",
  "--color-tile-heart",
  "--color-tile-drinks",
  "--color-tile-social",
  "--color-tile-learning",
  "--color-tile-gym",
  "--color-tile-neutral",
];

const DEFAULT_MARKS_BELOW_THREE_TO_ONE = [
  "body square on the sidebar surface",
  "body square on the body tint",
  "chart bar on the raised surface",
  "chart bar on the canvas surface",
  "soft stack segment on the raised surface",
  "soft stack segment on the canvas surface",
  "softest stack segment on the raised surface",
  "softest stack segment on the canvas surface",
  "reference line on the raised surface",
  "reference line on the canvas surface",
];

const GYM_COLOR_DISTANCE = 45;
const DARK_PAIR_DISTANCE = 40;
const OUTLINE_CONTRAST = 7;
const STRENGTH_STEP_CONTRAST = 1.2;

const themes = themeRegistry.themes.map((theme) => ({
  id: theme.id,
  theme,
}));

function themeNamed(id: string): Theme {
  const theme = themeRegistry.find(id);
  if (theme === null) {
    throw new Error(`The theme "${id}" is not registered`);
  }
  return theme;
}

function shortfallNames(theme: Theme): string[] {
  return contrastShortfallsOf(theme).map(
    (shortfall) => `${shortfall.name} on ${shortfall.on}`,
  );
}

describe("the theme registry", () => {
  it("holds one theme per file of the themes folder, with no other edit", () => {
    expect(themeRegistry.themes).toHaveLength(Object.keys(themeFiles).length);
    for (const [path, module] of Object.entries(themeFiles)) {
      expect(module.theme, path).toBeDefined();
      expect(themeRegistry.find(module.theme?.id ?? "")).toBe(module.theme);
    }
  });

  it("registers Default, the default, first, then Default Dark", () => {
    expect(themeRegistry.themes.map((theme) => theme.id)).toEqual([
      "default",
      "default-dark",
    ]);
    expect(themeRegistry.themes.map((theme) => theme.label)).toEqual([
      "Default",
      "Default Dark",
    ]);
    expect(themeRegistry.fallback).toBe(defaultTheme);
    expect(defaultTheme.id).toBe("default");
    expect(defaultTheme.scheme).toBe("light");
    expect(themeNamed("default-dark").scheme).toBe("dark");
  });

  it("falls back to the default for a missing or unknown choice", () => {
    expect(themeRegistry.resolve(null)).toBe(defaultTheme);
    expect(themeRegistry.resolve("removed-theme")).toBe(defaultTheme);
    expect(themeRegistry.resolve("default-dark").id).toBe("default-dark");
    expect(themeRegistry.find("removed-theme")).toBeNull();
  });

  it("orders the default first and the others by their label", () => {
    const named = (id: string, label: string): ThemeModule => ({
      theme: { ...defaultTheme, id, label },
    });
    const registry = themeRegistryOf({
      "./themes/zebra.ts": named("zebra", "Zebra"),
      "./themes/amber.ts": named("amber", "Amber"),
      "./themes/default.ts": { theme: defaultTheme },
    });

    expect(registry.themes.map((theme) => theme.id)).toEqual([
      "default",
      "amber",
      "zebra",
    ]);
  });

  it("refuses a file without a theme, a malformed id, an artwork folder name, a duplicate and a missing default", () => {
    const withId = (id: string): ThemeModule => ({
      theme: { ...defaultTheme, id },
    });
    const base = { "./themes/default.ts": { theme: defaultTheme } };

    expect(() => themeRegistryOf({ ...base, "./themes/empty.ts": {} })).toThrow(
      /"\.\/themes\/empty\.ts" must export a "theme"/,
    );
    for (const id of ["Dark", "dark theme", "-dark", "a".repeat(41)]) {
      expect(() =>
        themeRegistryOf({ ...base, "./themes/bad.ts": withId(id) }),
      ).toThrow(/lower-case words joined by hyphens/);
    }
    expect(THEME_ID_MAX_LENGTH).toBe(40);
    for (const id of RESERVED_THEME_IDS) {
      expect(() =>
        themeRegistryOf({ ...base, "./themes/taken.ts": withId(id) }),
      ).toThrow(/artwork folder/);
    }
    expect(RESERVED_THEME_IDS).toEqual([
      "scenes",
      "character",
      "badges",
      "chest",
    ]);
    expect(() =>
      themeRegistryOf({ ...base, "./themes/copy.ts": withId("default") }),
    ).toThrow(/Two theme files define the theme "default"/);
    expect(() =>
      themeRegistryOf({ "./themes/other.ts": withId("other") }),
    ).toThrow(/No theme file defines the theme "default"/);
  });
});

describe("the Default theme", () => {
  const properties = toCustomProperties(defaultTheme);
  const reference: Record<string, string> = defaultReference;

  it("keeps every custom property it had before themes existed, with the same value, except those of the day tiles and of the hour grid", () => {
    const removed = [
      ...REMOVED_WITH_THE_DAY_TILES,
      ...REMOVED_WITH_THE_HOUR_GRID,
    ];
    const kept = Object.entries(reference).filter(
      ([name]) => !removed.includes(name),
    );

    expect(Object.keys(reference)).toHaveLength(262);
    expect(kept).toHaveLength(262 - removed.length);
    for (const [name, value] of kept) {
      expect(properties[name as keyof typeof properties], name).toBe(value);
    }
  });

  it("no longer defines the properties of the hour grid of the calendar", () => {
    for (const name of REMOVED_WITH_THE_HOUR_GRID) {
      expect(reference[name], name).toBeDefined();
      expect(properties[name as keyof typeof properties], name).toBeUndefined();
    }
  });

  it("no longer defines the properties of the day tiles", () => {
    for (const name of REMOVED_WITH_THE_DAY_TILES) {
      expect(reference[name], name).toBeDefined();
      expect(properties[name as keyof typeof properties], name).toBeUndefined();
    }
  });

  it("only gained the pixel, figure, hatch and shadow groups and the sizes of the theme preview and of the style guide menu", () => {
    const gained = Object.keys(properties).filter(
      (name) => !(name in reference),
    );

    expect(gained.length).toBeGreaterThan(0);
    for (const name of gained) {
      expect(
        NEW_TOKEN_GROUPS.some((group) => name.startsWith(group)),
        name,
      ).toBe(true);
    }
  });

  it("gives the new groups the values the drawings already used", () => {
    const { color, figure, hatch, shadow } = defaultTheme;

    expect(color.pixel.paper).toBe(color.surface.raised);
    expect(color.pixel.ink).toBe(color.illustration.detail);
    expect(color.pixel.mist).toBe(color.illustration.mist);
    expect(color.pixel.sleep).toBe(color.area.sleep.accent);
    expect(color.pixelFigure).toEqual(color.pixel);
    expect(defaultTheme.variants.figureRim).toBe("none");
    expect(figure).toEqual({
      ink: color.illustration.detail,
      paper: color.surface.raised,
      tone: color.illustration.tone,
      shade: color.illustration.shade,
      dark: color.illustration.dark,
      ground: color.illustration.ground,
      accent: color.area.gym.accent,
      outline: "1.7px",
      outlineSimplified: "3.6px",
      hatch: "1.15px",
    });
    expect(hatch.ground).toBe(color.surface.canvas);
    expect(properties["--hatch-track-line"]).toBe(hatch.trackLine);
    expect(shadow).toEqual({ raised: "none", overlay: "none" });
    expect(properties["--shadow-overlay"]).toBe("none");
  });

  it("stays below 3 : 1 only for the marks named here, which its look keeps", () => {
    expect(shortfallNames(defaultTheme)).toEqual(
      DEFAULT_MARKS_BELOW_THREE_TO_ONE,
    );
    expect(
      contrastShortfallsOf(defaultTheme).every(
        (shortfall) => shortfall.kind === "mark",
      ),
    ).toBe(true);
  });
});

describe.each(themes)("the $id theme", ({ id, theme }) => {
  const properties = toCustomProperties(theme);

  it("defines exactly the custom properties of the default theme", () => {
    expect(Object.keys(properties).sort()).toEqual(
      Object.keys(toCustomProperties(defaultTheme)).sort(),
    );
    for (const [name, value] of Object.entries(properties)) {
      expect(value.trim(), name).not.toBe("");
    }
  });

  it("gives each area four strengths that stay apart", () => {
    const { strength, area, marker, surface } = theme.color;

    expect(Object.keys(strength)).toEqual([...areaNames, "neutral"]);
    for (const [name, { second, third, fourth }] of Object.entries(strength)) {
      const accent =
        name === "neutral"
          ? marker.neutral
          : area[name as keyof typeof area].accent;
      const steps = [accent, second, third, fourth, surface.canvas];

      steps.slice(1).forEach((color, index) => {
        expect(
          contrastRatio(steps[index] ?? "", color),
          `${name}, step ${String(index + 1)}`,
        ).toBeGreaterThanOrEqual(STRENGTH_STEP_CONTRAST);
      });
    }
  });

  it("names every pixel colour and every area", () => {
    expect(Object.keys(theme.color.pixel)).toEqual([...pixelColorNames]);
    expect(Object.keys(theme.color.pixelFigure)).toEqual([...pixelColorNames]);
    expect(Object.keys(theme.color.area)).toEqual([...areaNames]);
  });

  it("keeps every text at 4.5 : 1 or more on the surfaces it is used on", () => {
    const texts = contrastPairsOf(theme).filter((pair) => pair.kind === "text");

    expect(texts.length).toBeGreaterThan(70);
    expect(TEXT_CONTRAST).toBe(4.5);
    expect(
      contrastShortfallsOf(theme)
        .filter((shortfall) => shortfall.kind === "text")
        .map((shortfall) => `${shortfall.name} on ${shortfall.on}`),
    ).toEqual([]);
  });

  it("keeps every colour square, chart mark and icon at 3 : 1 or more", () => {
    const marks = contrastPairsOf(theme).filter((pair) => pair.kind === "mark");

    expect(marks.length).toBeGreaterThan(90);
    expect(MARK_CONTRAST).toBe(3);
    expect(shortfallNames(theme)).toEqual(
      id === "default" ? DEFAULT_MARKS_BELOW_THREE_TO_ONE : [],
    );
  });

  it("keeps the Gym accent 45 or more from every other accent and from the positive green", () => {
    const gym = theme.color.area.gym.accent;
    const others = [
      ...areaNames
        .filter((area) => area !== "gym")
        .map((area) => theme.color.area[area].accent),
      theme.color.delta.positive.text,
    ];

    for (const other of others) {
      expect(colorDistance(gym, other), other).toBeGreaterThanOrEqual(
        GYM_COLOR_DISTANCE,
      );
    }
  });

  it("draws the hatch with its own ground and lines, the track line the stronger one", () => {
    const { ground, line, trackLine } = theme.hatch;

    expect(properties["--surface-hatched"]).toBe(
      `repeating-linear-gradient(135deg, ${ground} 0 7px, ${line} 7px 8px)`,
    );
    expect(properties["--chart-progress-hatch"]).toBe(
      `repeating-linear-gradient(135deg, ${ground} 0 7px, ${trackLine} 7px 8px)`,
    );
    expect(contrastRatio(trackLine, ground)).toBeGreaterThan(
      contrastRatio(line, ground),
    );
  });

  it("shades a holiday apart from the surfaces, the hatch and the tints", () => {
    const { color, hatch } = theme;
    const others = [
      color.surface.raised,
      color.surface.canvas,
      color.surface.topbar,
      color.hairline,
      hatch.ground,
      hatch.line,
      color.calendar.neutral.tint,
      ...areaNames.map((area) => color.area[area].tint),
    ];

    expect(color.calendar.holiday).toMatch(/^#([0-9a-f]{2})\1\1$/);
    for (const other of others) {
      expect(color.calendar.holiday).not.toBe(other);
    }
  });

  it("shares the scale of the default theme", () => {
    expect(theme.scale).toBe(defaultScale);
    expect(theme.variants).toMatchObject({
      cardSurface: "tinted",
      chartCurve: "smooth",
    });
  });
});

describe("the Default Dark theme", () => {
  const dark = themeNamed("default-dark");
  const { color, chart, figure } = dark;

  it("uses neutral greys for every surface, the sheet being the lightest", () => {
    const neutralGrey = /^#([0-9a-f]{2})\1\1$/;
    for (const surface of Object.values(color.surface)) {
      expect(surface).toMatch(neutralGrey);
    }
    expect(contrastRatio(color.surface.raised, "#000000")).toBeGreaterThan(
      contrastRatio(color.surface.canvas, "#000000"),
    );
    expect(contrastRatio(color.surface.canvas, "#000000")).toBeGreaterThan(
      contrastRatio(color.surface.sidebar, "#000000"),
    );
    expect(
      contrastRatio(color.text.primary, color.surface.raised),
    ).toBeGreaterThan(14);
  });

  it("sets the band of the key figures halfway between the sheet and the page", () => {
    expect(color.surface.band).toBe("#1a1a1a");
    expect(contrastRatio(color.surface.raised, "#000000")).toBeGreaterThan(
      contrastRatio(color.surface.band, "#000000"),
    );
    expect(contrastRatio(color.surface.band, "#000000")).toBeGreaterThan(
      contrastRatio(color.surface.canvas, "#000000"),
    );
  });

  it("opens the three close pairs of exploration 03 to 40 or more", () => {
    const { heart, social, sleep, body, learning } = color.area;

    expect(colorDistance(heart.accent, social.accent)).toBeGreaterThanOrEqual(
      DARK_PAIR_DISTANCE,
    );
    expect(colorDistance(sleep.accent, heart.accent)).toBeGreaterThanOrEqual(
      DARK_PAIR_DISTANCE,
    );
    expect(colorDistance(body.accent, learning.accent)).toBeGreaterThanOrEqual(
      DARK_PAIR_DISTANCE,
    );
  });

  it("keeps every pair of accents 40 or more apart", () => {
    for (const first of areaNames) {
      for (const second of areaNames) {
        if (first !== second) {
          expect(
            colorDistance(color.area[first].accent, color.area[second].accent),
            `${first} and ${second}`,
          ).toBeGreaterThanOrEqual(DARK_PAIR_DISTANCE);
        }
      }
    }
  });

  it("lifts every accent above the light one on the dark sheet", () => {
    for (const area of areaNames) {
      expect(
        contrastRatio(color.area[area].accent, color.surface.raised),
        area,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("turns the outline of the figures and of the pixel drawings light on a dark fill", () => {
    expect(contrastRatio(figure.ink, figure.paper)).toBeGreaterThanOrEqual(
      OUTLINE_CONTRAST,
    );
    expect(
      contrastRatio(color.pixel.ink, color.pixel.paper),
    ).toBeGreaterThanOrEqual(OUTLINE_CONTRAST);
    expect(contrastRatio(figure.ink, "#ffffff")).toBeLessThan(
      contrastRatio(figure.paper, "#ffffff"),
    );
    expect(figure.paper).toBe(color.surface.raised);
    expect(color.pixel.paper).toBe(color.surface.raised);
  });

  it("keeps the body of the character light on the dark page, with the fill and the outline of Default", () => {
    const light = defaultTheme.color.pixel;

    expect(color.pixelFigure).toEqual(light);
    expect(
      contrastRatio(color.pixelFigure.paper, color.surface.canvas),
    ).toBeGreaterThanOrEqual(OUTLINE_CONTRAST);
    expect(
      contrastRatio(color.pixelFigure.paper, color.surface.raised),
    ).toBeGreaterThanOrEqual(OUTLINE_CONTRAST);
    expect(
      contrastRatio(color.pixelFigure.ink, color.pixelFigure.paper),
    ).toBeGreaterThanOrEqual(OUTLINE_CONTRAST);
    expect(color.pixel.paper).not.toBe(color.pixelFigure.paper);
  });

  it("draws a light rim around the character, whose dark outline would be lost on the dark page", () => {
    expect(dark.variants.figureRim).toBe("rim");
    expect(
      contrastRatio(color.pixelFigure.ink, color.surface.canvas),
    ).toBeLessThan(MARK_CONTRAST);
  });

  it("orders the greys of the drawings from the fill to the outline", () => {
    const {
      paper,
      mist,
      tone,
      ground,
      shade,
      dark: darkGrey,
      ink,
    } = color.pixel;
    const steps = [paper, mist, tone, ground, shade, darkGrey, ink].map(
      (grey) => contrastRatio(grey, paper),
    );

    expect([...steps].sort((first, second) => first - second)).toEqual(steps);
    expect(new Set(steps).size).toBe(steps.length);
  });

  it("keeps the emphasised bar and the filled progress far above the quiet marks", () => {
    expect(contrastRatio(chart.barEmphasis, chart.bar)).toBeGreaterThanOrEqual(
      MARK_CONTRAST,
    );
    expect(
      contrastRatio(chart.progressFill, chart.progressTrack),
    ).toBeGreaterThanOrEqual(7);
  });

  it("turns the primary button light with dark text", () => {
    expect(color.action.primary).toBe(color.text.primary);
    expect(
      contrastRatio(color.text.onPrimary, color.action.primary),
    ).toBeGreaterThanOrEqual(14);
  });
});
