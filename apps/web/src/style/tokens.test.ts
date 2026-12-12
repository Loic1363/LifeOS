import { describe, expect, it } from "vitest";
import {
  applyTheme,
  areaNames,
  colorDistance,
  contrastRatio,
  defaultScale,
  defaultTheme,
  mixColors,
  spacingSteps,
  toCustomProperties,
} from ".";

const {
  calendarMetricsPx,
  chartMetricsPx,
  chestMilliseconds,
  fontFamilies,
  motionMilliseconds,
  radiiPx,
  sizesPx,
  textStyles,
} = defaultScale;
const hatchColors = defaultTheme.hatch;

const AA_TEXT_CONTRAST = 4.5;
const NON_TEXT_CONTRAST = 3;
const GYM_COLOR_DISTANCE = 45;
const MONOSPACE = /mono|plex|courier|consolas|menlo/i;

const { color } = defaultTheme;

const areaTints = areaNames.map((area) => color.area[area].tint);

interface TextUsage {
  readonly name: string;
  readonly text: string;
  readonly surfaces: readonly string[];
}

const TEXT_USAGES: readonly TextUsage[] = [
  {
    name: "primary text",
    text: color.text.primary,
    surfaces: [...Object.values(color.surface), ...areaTints],
  },
  {
    name: "secondary text",
    text: color.text.secondary,
    surfaces: [...Object.values(color.surface), ...areaTints],
  },
  {
    name: "muted text",
    text: color.text.muted,
    surfaces: Object.values(color.surface),
  },
  {
    name: "text on the primary action",
    text: color.text.onPrimary,
    surfaces: [color.action.primary, color.action.primaryHover],
  },
  {
    name: "muted text on the hatched surface",
    text: color.text.muted,
    surfaces: Object.values(hatchColors),
  },
  {
    name: "error feedback text",
    text: color.feedback.error,
    surfaces: [
      color.surface.raised,
      color.surface.canvas,
      color.surface.topbar,
    ],
  },
  ...Object.entries(color.delta).map(([direction, delta]) => ({
    name: `${direction} delta text`,
    text: delta.text,
    surfaces: [delta.surface],
  })),
  ...areaNames.map((area) => ({
    name: `${area} link text`,
    text: color.area[area].edge,
    surfaces: [color.area[area].tint],
  })),
];

describe("default theme", () => {
  it.each(areaNames)(
    "gives the %s area an accent, an edge, a tint and a tint line",
    (area) => {
      const colors = color.area[area];
      expect(colors.accent).toMatch(/^#[0-9a-f]{6}$/);
      expect(colors.edge).toMatch(/^#[0-9a-f]{6}$/);
      expect(colors.tint).toMatch(/^#[0-9a-f]{6}$/);
      expect(colors.tintLine).toMatch(/^#[0-9a-f]{6}$/);
    },
  );

  it("defines exactly the eight areas", () => {
    expect(Object.keys(color.area)).toEqual([
      "body",
      "sleep",
      "activity",
      "heart",
      "drinks",
      "social",
      "learning",
      "gym",
    ]);
  });

  it.each(TEXT_USAGES)(
    "keeps $name at 4.5:1 or more on every surface it is used on",
    ({ text, surfaces }) => {
      expect(surfaces.length).toBeGreaterThan(0);
      for (const surface of surfaces) {
        expect(
          contrastRatio(text, surface),
          `${text} on ${surface}`,
        ).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
      }
    },
  );
});

describe("gym colour", () => {
  const gym = color.area.gym.accent;
  const others = [
    ...areaNames
      .filter((area) => area !== "gym")
      .map((area) => ({ name: area, hex: color.area[area].accent })),
    { name: "positive green", hex: color.delta.positive.text },
  ];

  it.each(others)("stays at a distance of 45 or more from $name", ({ hex }) => {
    expect(colorDistance(gym, hex)).toBeGreaterThanOrEqual(GYM_COLOR_DISTANCE);
  });

  it("is visible at 3:1 on the raised surface", () => {
    expect(contrastRatio(gym, color.surface.raised)).toBeGreaterThanOrEqual(
      NON_TEXT_CONTRAST,
    );
  });

  it("keeps its edge readable on white", () => {
    expect(
      contrastRatio(color.area.gym.edge, color.surface.raised),
    ).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
  });
});

describe("colour distance", () => {
  it("is zero between a colour and itself and symmetric", () => {
    expect(colorDistance("#6e9d0e", "#6e9d0e")).toBe(0);
    expect(colorDistance("#ffffff", "#000000")).toBeCloseTo(100, 1);
    expect(colorDistance("#b98600", "#ef6818")).toBeCloseTo(
      colorDistance("#ef6818", "#b98600"),
      10,
    );
  });

  it("refuses anything but a six-digit hex colour", () => {
    expect(() => colorDistance("#fff", "#000000")).toThrow(/six-digit/);
  });
});

describe("area markers", () => {
  it("are small squares with a token size and radius", () => {
    expect(sizesPx.markerSm).toBe(10);
    expect(sizesPx.markerMd).toBe(12);
    expect(radiiPx.marker).toBe(3);
  });

  it("keep the neutral square visible at 3:1 on the panel and page surfaces", () => {
    for (const surface of [color.surface.raised, color.surface.canvas]) {
      expect(
        contrastRatio(color.marker.neutral, surface),
      ).toBeGreaterThanOrEqual(NON_TEXT_CONTRAST);
    }
  });
});

describe("headline tones", () => {
  it.each(["positive", "negative", "neutral"] as const)(
    "keeps the %s headline at 4.5:1 on a raised card",
    (tone) => {
      expect(
        contrastRatio(color.headline[tone], color.surface.raised),
      ).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
    },
  );
});

describe("one typeface", () => {
  it("defines Onest as the only font family", () => {
    expect(Object.keys(fontFamilies)).toEqual(["sans"]);
    expect(fontFamilies.sans).toMatch(/^"Onest"/);
  });

  it("has no monospace font family anywhere in the tokens", () => {
    for (const family of Object.values(fontFamilies)) {
      expect(family).not.toMatch(MONOSPACE);
    }
    for (const style of Object.values(textStyles)) {
      expect(style.family).toBe("sans");
    }
    const fontValues = Object.entries(toCustomProperties(defaultTheme))
      .filter(
        ([name]) => name.startsWith("--font-") || name.startsWith("--text-"),
      )
      .map(([, value]) => value);
    expect(fontValues.length).toBeGreaterThan(0);
    for (const value of fontValues) {
      expect(value).not.toMatch(MONOSPACE);
    }
  });

  it("sets small section labels in Onest, weight 500", () => {
    expect(textStyles.label).toEqual({
      family: "sans",
      sizePx: 12,
      lineHeightPx: 16,
      weight: 500,
    });
  });
});

describe("contrastRatio", () => {
  it("returns 21 for black on white and 1 for identical colors", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#777777")).toBe(1);
  });

  it("does not depend on the order of the colors", () => {
    expect(contrastRatio("#141414", "#f7f7f7")).toBe(
      contrastRatio("#f7f7f7", "#141414"),
    );
  });

  it("rejects a value that is not a six-digit hex color", () => {
    expect(() => contrastRatio("#fff", "#000000")).toThrow();
  });
});

describe("toCustomProperties", () => {
  const properties = toCustomProperties(defaultTheme);

  it("exposes theme colors under kebab-case names", () => {
    expect(properties["--color-surface-sidebar"]).toBe("#f7f7f7");
    expect(properties["--color-hairline-soft"]).toBe("#f4f4f4");
    expect(properties["--color-border-control"]).toBe("#e5e5e5");
    expect(properties["--color-action-primary-hover"]).toBe("#2b2b2b");
    expect(properties["--color-delta-positive-text"]).toBe("#177245");
    expect(properties["--color-area-sleep-tint"]).toBe("#f3f1ff");
    expect(properties["--surface-hatched"]).toContain(
      "repeating-linear-gradient",
    );
    expect(properties["--chart-marker-dash"]).toBe("3 3");
  });

  it("draws the hatch with a faint line on the canvas colour", () => {
    expect(properties["--surface-hatched"]).toBe(
      "repeating-linear-gradient(135deg, #fcfbfc 0 7px, #f5f4f5 7px 8px)",
    );
  });

  it("keeps a stronger line for the thin hatched track of a missing figure", () => {
    expect(properties["--chart-progress-hatch"]).toBe(
      "repeating-linear-gradient(135deg, #fcfbfc 0 7px, #f0eff0 7px 8px)",
    );
    expect(
      contrastRatio(hatchColors.trackLine, hatchColors.ground),
    ).toBeGreaterThan(contrastRatio(hatchColors.line, hatchColors.ground));
  });

  it("exposes the chart colors and metrics under the same prefix", () => {
    expect(properties["--chart-band-fill"]).toBe("#f6f6f6");
    expect(properties["--chart-stack-strongest"]).toBe("#3a3a3a");
    expect(properties["--chart-stack-softest"]).toBe("#e2e2e2");
    expect(properties["--chart-reference-dash"]).toBe("2 4");
    expect(properties["--chart-progress-fill"]).toBe("#141414");
    expect(properties["--chart-height-lg"]).toBe("320px");
    expect(properties["--chart-height-xl"]).toBe("716px");
    expect(properties["--chart-progress-track"]).toBe("#ececec");
    expect(properties["--chart-progress-height"]).toBe("4px");
    expect(properties["--chart-point-radius"]).toBe("3px");
  });

  it("exposes the sizes of the insight tick and ring, which fit in the top inset", () => {
    expect(properties["--chart-insight-tick"]).toBe("6px");
    expect(properties["--chart-insight-tick-gap"]).toBe("3px");
    expect(properties["--chart-insight-ring"]).toBe("7px");
    expect(
      chartMetricsPx.insightTick + chartMetricsPx.insightTickGap,
    ).toBeLessThanOrEqual(chartMetricsPx.inset);
    expect(chartMetricsPx.insightRing).toBeGreaterThan(
      chartMetricsPx.markerRadius,
    );
  });

  it("exposes the muted progress fill and the inset of the compact chart", () => {
    expect(properties["--chart-progress-muted"]).toBe("#8f8f8f");
    expect(properties["--chart-trend-inset"]).toBe("24px");
  });

  it("exposes four colors per area", () => {
    for (const area of areaNames) {
      expect(properties[`--color-area-${area}-accent`]).toBe(
        color.area[area].accent,
      );
      expect(properties[`--color-area-${area}-edge`]).toBe(
        color.area[area].edge,
      );
      expect(properties[`--color-area-${area}-tint`]).toBe(
        color.area[area].tint,
      );
      expect(properties[`--color-area-${area}-tint-line`]).toBe(
        color.area[area].tintLine,
      );
    }
  });

  it("exposes the spacing scale on a 4 px grid", () => {
    expect(
      spacingSteps.map((step) => properties[`--space-${String(step)}`]),
    ).toEqual([
      "4px",
      "8px",
      "12px",
      "16px",
      "20px",
      "24px",
      "32px",
      "40px",
      "48px",
      "52px",
      "64px",
    ]);
  });

  it("exposes one font shorthand per text style", () => {
    expect(properties["--text-body"]).toBe(
      '400 13px/20px "Onest", system-ui, sans-serif',
    );
    expect(properties["--text-label"]).toBe(
      '500 12px/16px "Onest", system-ui, sans-serif',
    );
    expect(properties["--text-tick"]).toBe(
      '400 11px/16px "Onest", system-ui, sans-serif',
    );
    expect(properties["--text-hero"]).toBe(
      '600 44px/48px "Onest", system-ui, sans-serif',
    );
    expect(properties["--text-label-mono"]).toBeUndefined();
    const textProperties = Object.keys(properties).filter((name) =>
      name.startsWith("--text-"),
    );
    expect(textProperties).toHaveLength(Object.keys(textStyles).length);
  });

  it("exposes the layout gutters and the widest content", () => {
    expect(properties["--gutter-narrow"]).toBe("16px");
    expect(properties["--gutter-regular"]).toBe("24px");
    expect(properties["--gutter-wide"]).toBe("32px");
    expect(properties["--size-content-max"]).toBe("1760px");
  });

  it("places what sticks to the top of the page one gutter below the top bar", () => {
    expect(properties["--size-topbar"]).toBe("56px");
    expect(properties["--sticky-top-narrow"]).toBe("72px");
    expect(properties["--sticky-top-regular"]).toBe("80px");
    expect(properties["--sticky-top-wide"]).toBe("88px");
  });

  it("exposes the projection, outside-corridor and illustration colors", () => {
    expect(properties["--chart-projection-dash"]).toBe("6 4");
    expect(properties["--chart-outside-corridor"]).toBe(
      color.delta.negative.text,
    );
    expect(properties["--color-illustration-tone"]).toBe("#dcdcdc");
    expect(properties["--color-illustration-detail"]).toBe(color.text.primary);
  });

  it("exposes radii, borders and sizes in pixels", () => {
    expect(properties["--radius-lg"]).toBe("8px");
    expect(properties["--border-edge"]).toBe("3px");
    expect(properties["--size-sidebar"]).toBe("232px");
    expect(properties["--size-control-sm"]).toBe("24px");
  });
});

describe("the tokens of the Today sheet", () => {
  const properties = toCustomProperties(defaultTheme);

  it("sets the size scale of direction A in Onest at weights 400 to 600", () => {
    expect(properties["--text-score"]).toBe(
      '600 132px/132px "Onest", system-ui, sans-serif',
    );
    expect(properties["--text-timer"]).toBe(
      '600 48px/56px "Onest", system-ui, sans-serif',
    );
    expect(properties["--text-figure"]).toBe(
      '600 30px/36px "Onest", system-ui, sans-serif',
    );
    expect(properties["--text-heading-sm"]).toBe(
      '600 16px/24px "Onest", system-ui, sans-serif',
    );
    expect(properties["--text-body-large"]).toBe(
      '400 14px/20px "Onest", system-ui, sans-serif',
    );
    expect(properties["--text-body-large-strong"]).toBe(
      '500 14px/20px "Onest", system-ui, sans-serif',
    );
    expect(properties["--text-body"]).toBe(
      '400 13px/20px "Onest", system-ui, sans-serif',
    );
    for (const style of Object.values(textStyles)) {
      expect([400, 500, 600]).toContain(style.weight);
    }
  });

  it("sets the units beside the timer and the score smaller than their figures", () => {
    expect(textStyles.timerUnit.sizePx).toBeLessThan(textStyles.timer.sizePx);
    expect(textStyles.scoreUnit.sizePx).toBeLessThan(textStyles.score.sizePx);
    expect(textStyles.timerUnit.weight).toBe(400);
  });

  it("rounds the sheet at 14 px and the controls and day cards at 8 px", () => {
    expect(properties["--radius-sheet"]).toBe("14px");
    expect(properties["--radius-lg"]).toBe("8px");
  });

  it("pads the sheet with 40 to 48 px and separates the score zones by 52 px", () => {
    expect(properties["--space-10"]).toBe("40px");
    expect(properties["--space-12"]).toBe("48px");
    expect(properties["--space-13"]).toBe("52px");
    expect(properties["--size-sheet-aside"]).toBe("392px");
    expect(properties["--size-score-summary"]).toBe("316px");
  });

  it("times the motion of the page", () => {
    expect(properties["--motion-timer"]).toBe("150ms");
    expect(properties["--motion-fast"]).toBe("120ms");
    expect(properties["--motion-entrance"]).toBe("400ms");
    expect(properties["--motion-stagger"]).toBe("60ms");
    expect(properties["--motion-draw"]).toBe("600ms");
    expect(properties["--motion-timer"]).toBe(
      `${String(motionMilliseconds.timer)}ms`,
    );
  });

  it("times the count-up and the ring fill of the Source hero briefly, with their easings", () => {
    expect(properties["--motion-count-up"]).toBe("700ms");
    expect(properties["--motion-ring-fill"]).toBe("700ms");
    expect(properties["--ease-decelerate"]).toBe(
      "cubic-bezier(0.16, 1, 0.3, 1)",
    );
    expect(properties["--ease-standard"]).toBe("cubic-bezier(0.4, 0, 0.2, 1)");
    expect(properties["--opacity-layer-fill"]).toBe("0.22");
    expect(properties["--opacity-layer-dimmed"]).toBe("0.2");
  });

  it("sizes the rings, the stacked chart and the thick progress track of the Source hero", () => {
    expect(properties["--chart-ring-diameter"]).toBe("80px");
    expect(properties["--chart-ring-stroke"]).toBe("8px");
    expect(properties["--chart-stacked-height"]).toBe("224px");
    expect(properties["--chart-end-dot-radius"]).toBe("4px");
    expect(properties["--chart-progress-height-thick"]).toBe("6px");
    expect(
      Number.parseInt(properties["--chart-progress-height-thick"] ?? "", 10),
    ).toBeGreaterThan(
      Number.parseInt(properties["--chart-progress-height"] ?? "", 10),
    );
  });

  it("reveals a gain in under two and a half seconds", () => {
    const { closed, frame, count, hold } = chestMilliseconds;

    expect(closed + 4 * frame + count + hold).toBe(2190);
    expect(properties["--size-reward-card"]).toBe("400px");
  });

  it("gives the hatched track of a missing figure its own height", () => {
    expect(properties["--chart-hatched-progress-height"]).toBe("8px");
  });
});

describe("applyTheme", () => {
  it("sets every custom property, the theme id, its variants and its scheme on the root element", () => {
    const root = document.createElement("div");
    applyTheme(defaultTheme, root);
    for (const [name, value] of Object.entries(
      toCustomProperties(defaultTheme),
    )) {
      expect(root.style.getPropertyValue(name)).toBe(value);
    }
    expect(root.dataset["theme"]).toBe("default");
    expect(root.dataset["cardSurface"]).toBe("tinted");
    expect(root.dataset["chartCurve"]).toBe("smooth");
    expect(root.style.colorScheme).toBe("light");
    expect(root.style.backgroundColor).not.toBe("");
  });
});

describe("the calendar tokens", () => {
  const properties = toCustomProperties(defaultTheme);

  it("gives the neutral calendar colour set the four values of an area", () => {
    expect(Object.keys(color.calendar.neutral).sort()).toEqual(
      Object.keys(color.area.body).sort(),
    );
    expect(properties["--color-calendar-neutral-accent"]).toBe(
      color.marker.neutral,
    );
    expect(properties["--color-calendar-neutral-tint"]).toBe("#f5f5f5");
  });

  it("keeps event text readable on every calendar tint", () => {
    const tints = [
      ...areaNames.map((area) => color.area[area].tint),
      color.calendar.neutral.tint,
    ];
    for (const tint of tints) {
      expect(contrastRatio(color.text.primary, tint)).toBeGreaterThanOrEqual(
        AA_TEXT_CONTRAST,
      );
      expect(contrastRatio(color.text.secondary, tint)).toBeGreaterThanOrEqual(
        AA_TEXT_CONTRAST,
      );
    }
    expect(
      contrastRatio(color.calendar.neutral.edge, color.calendar.neutral.tint),
    ).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
  });

  it("shades a holiday with a solid neutral tint, apart from the surfaces, the hatch and the event tints", () => {
    const holiday = color.calendar.holiday;
    expect(properties["--color-calendar-holiday"]).toBe(holiday);
    expect(holiday).toMatch(/^#([0-9a-f]{2})\1\1$/);
    for (const other of [
      color.surface.raised,
      color.surface.canvas,
      color.surface.topbar,
      color.hairline,
      hatchColors.ground,
      hatchColors.line,
      color.calendar.neutral.tint,
      ...areaNames.map((area) => color.area[area].tint),
    ]) {
      expect(holiday).not.toBe(other);
    }
    expect(defaultTheme.surface.hatched).not.toContain(holiday);
    for (const text of [color.text.primary, color.text.secondary]) {
      expect(contrastRatio(text, holiday)).toBeGreaterThanOrEqual(
        AA_TEXT_CONTRAST,
      );
    }
  });

  it("marks the current time in a colour that stands out on the canvas", () => {
    expect(
      contrastRatio(color.calendar.now, color.surface.canvas),
    ).toBeGreaterThanOrEqual(NON_TEXT_CONTRAST);
  });

  it("exposes the metrics of the month and of the week lists", () => {
    expect(properties["--calendar-toolbar"]).toBe("64px");
    expect(properties["--calendar-month-heading"]).toBe("32px");
    expect(properties["--calendar-month-day"]).toBe("24px");
    expect(properties["--calendar-month-line"]).toBe("20px");
    expect(properties["--calendar-month-compact-row"]).toBe("72px");
    expect(properties["--calendar-week-rail"]).toBe("176px");
    expect(properties["--calendar-week-line"]).toBe("28px");
    expect(properties["--calendar-day-mark"]).toBe("8px");
  });

  it("no longer holds the metrics of the hour grid, nor its hours", () => {
    const hourGrid = Object.keys(properties).filter((name) =>
      [
        "--calendar-hour-",
        "--calendar-day-heading",
        "--calendar-event-",
        "--calendar-all-day-line",
        "--calendar-now-dot",
        "--calendar-detail-card",
      ].some((prefix) => name.startsWith(prefix)),
    );

    expect(hourGrid).toEqual([]);
    expect(Object.keys(calendarMetricsPx).sort()).toEqual([
      "dayMark",
      "menuMin",
      "monthCompactRow",
      "monthDay",
      "monthHeading",
      "monthLine",
      "swatch",
      "toolbar",
      "weekLine",
      "weekRail",
    ]);
    expect("calendarHours" in defaultScale).toBe(false);
  });
});

describe("the neutral day card", () => {
  const properties = toCustomProperties(defaultTheme);

  it("has its own tint and edge, like the tint and edge of an area", () => {
    expect(properties["--color-card-neutral-tint"]).toBe(
      color.card.neutral.tint,
    );
    expect(properties["--color-card-neutral-edge"]).toBe(
      color.card.neutral.edge,
    );
    expect(color.card.neutral.tint).not.toBe(color.surface.raised);
    expect(color.card.neutral.tint).not.toBe(color.surface.canvas);
  });

  it("keeps its text and its link readable on the tint", () => {
    for (const text of [
      color.text.primary,
      color.text.secondary,
      color.card.neutral.edge,
    ]) {
      expect(
        contrastRatio(text, color.card.neutral.tint),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("mixColors", () => {
  it("gives one of the two colours at the ends of the share", () => {
    expect(mixColors("#fdf6ed", "#ffffff", 1)).toBe("#fdf6ed");
    expect(mixColors("#fdf6ed", "#ffffff", 0)).toBe("#ffffff");
  });

  it("mixes each channel by the share of the first colour", () => {
    expect(mixColors("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixColors("#fdf6ed", "#ffffff", 0.62)).toBe("#fef9f4");
  });

  it("refuses anything but six-digit hex colours and a share from 0 to 1", () => {
    expect(() => mixColors("#fff", "#ffffff", 0.5)).toThrow(/six-digit/);
    expect(() => mixColors("#ffffff", "#ffffff", 1.2)).toThrow(/share/);
  });
});

describe("the grouped list tokens", () => {
  const properties = toCustomProperties(defaultTheme);

  it("sizes the name and the area columns, so that lines align across groups", () => {
    expect(properties["--size-grouped-list-name"]).toBe("200px");
    expect(properties["--size-grouped-list-area"]).toBe("104px");
  });

  it("aligns the columns from a sheet of 960 px", () => {
    expect(sizesPx.groupedListAligned).toBe(960);
  });

  it("no longer holds the tokens of the day tiles", () => {
    const removed = Object.keys(properties).filter((name) =>
      [
        "--color-tile-",
        "--color-home-tile",
        "--size-day-tile",
        "--size-plan-tile",
      ].some((prefix) => name.startsWith(prefix)),
    );

    expect(removed).toEqual([]);
  });
});
