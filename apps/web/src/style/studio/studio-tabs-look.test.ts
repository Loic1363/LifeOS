import { describe, expect, it } from "vitest";
import { contrastRatio } from "../color/contrast";
import { themeRegistry } from "../registered-themes";
import { spacingUnitPx } from "../tokens/scale";
import { studioLookOf, studioTabsLookOf } from "./studio-look";
import {
  studioTabsAreaAccents,
  studioTabsDarkColors,
  studioTabsLightColors,
  studioTabsSizesPx,
  studioTabsTextStyles,
} from "./studio-tabs-tokens";
import { colorDistance } from "../color/distance";
import { shortfallsOf } from "../theme-contrast";
import {
  areaAccentContrastPairsOf,
  studioContrastExceptions,
  studioTabsContrastPairsOf,
  studioTabsContrastShortfallsOf,
} from "./studio-tabs-contrast";

const BLACK = "#000000";

const themes = themeRegistry.themes.map((theme) => ({ id: theme.id, theme }));

describe("the look of a Studio page with tabs", () => {
  it("has a ground, closed tabs and a panel, the ground being that of the sidebar", () => {
    expect(
      themes.map(({ theme }) => {
        const { colors } = studioTabsLookOf(theme);
        return [
          theme.color.surface.sidebar,
          colors.ground,
          colors.closedTab,
          colors.window,
        ];
      }),
    ).toEqual(
      themes.map(({ theme }) =>
        theme.scheme === "dark"
          ? ["#111111", "#111111", "#151515", "#191919"]
          : ["#f7f7f7", "#f7f7f7", "#eeeeee", "#ffffff"],
      ),
    );
  });

  it("uses the dark slate of direction B for alcohol-free days, and leaves the window of Studio in green", () => {
    for (const { theme } of themes.filter(
      (each) => each.theme.scheme === "dark",
    )) {
      expect(studioTabsLookOf(theme).colors.matrix.free).toBe("#2b3744");
      expect(studioLookOf(theme).colors.matrix.free).toBe("#287c69");
    }
  });

  it("draws the current stretch and the amounts of the dark tabs in four even steps of slate", () => {
    for (const { theme } of themes.filter(
      (each) => each.theme.scheme === "dark",
    )) {
      const { matrix } = studioTabsLookOf(theme).colors;

      expect(matrix.stretch).toBe("#a8bccf");
      expect(Object.values(matrix.amount)).toEqual([
        "#3a4a5a",
        "#5f7081",
        "#8396a8",
        "#a8bccf",
      ]);
      expect(Object.values(matrix.amount)).toContain(matrix.met);
    }
  });

  it.each(themes.filter((each) => each.theme.scheme === "light"))(
    "keeps the current stretch, the week at its target and every amount of $id at 3 : 1 on the panel, so no exception applies",
    ({ theme }) => {
      const { matrix, window } = studioTabsLookOf(theme).colors;

      for (const color of [
        matrix.stretch,
        matrix.met,
        matrix.free,
        ...Object.values(matrix.amount),
      ]) {
        expect(contrastRatio(color, window), color).toBeGreaterThanOrEqual(3);
      }
      expect(Object.values(matrix.amount)).toContain(matrix.stretch);
      expect(Object.values(matrix.amount)).toContain(matrix.met);
    },
  );

  it.each(themes)(
    "leaves coral, zero days, days not logged and the grey mini matrices of $id as they were",
    ({ theme }) => {
      const { matrix, mini } = studioTabsLookOf(theme).colors;
      const dark = theme.scheme === "dark";

      expect(matrix.energy.one).toBe(dark ? "#b04a33" : "#d7745e");
      expect(matrix.zero).toBe(dark ? "#333333" : "#e0e0e0");
      expect(matrix.missing).toBe(dark ? "#5a5a5a" : "#a0a0a0");
      expect(mini).toEqual(
        dark
          ? { unlit: "#26262a", lit: "#6a6a6a", drink: "#c4563f" }
          : { unlit: "#dcdcdc", lit: "#808080", drink: "#cc5a43" },
      );
    },
  );

  it.each(themes)(
    "keeps every text of $id at 4.5 : 1 and every mark at 3 : 1, but for the written exception",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme);

      expect(studioTabsContrastShortfallsOf(colors)).toEqual([]);
    },
  );

  it("has two written exceptions, with their reasons, for marks that exist", () => {
    const [first] = themes;
    const names = studioTabsContrastPairsOf(
      studioTabsLookOf(first?.theme ?? themeRegistry.resolve("default")).colors,
    ).map(({ name }) => name);

    expect(
      studioContrastExceptions.map(({ mark, required }) => [mark, required]),
    ).toEqual([
      ["alcohol-free day", 1.4],
      ["amount of a day, level one", 1.9],
    ]);
    for (const { mark } of studioContrastExceptions) {
      expect(names).toContain(mark);
    }
    expect(studioContrastExceptions[0]?.reason).toMatch(
      /filled square .* outlined one/,
    );
    expect(studioContrastExceptions[1]?.reason).toMatch(
      /three levels above it, which keep 3 : 1/,
    );
  });

  it.each(themes)(
    "keeps the marks of $id apart: the current stretch, the levels, zero and not logged",
    ({ theme }) => {
      const { matrix, window } = studioTabsLookOf(theme).colors;

      expect(contrastRatio(matrix.stretch, matrix.free)).toBeGreaterThanOrEqual(
        1.5,
      );
      for (const ramp of [matrix.drinks, matrix.amount, matrix.energy]) {
        const levels = Object.values(ramp);
        levels.slice(1).forEach((color, index) => {
          expect(
            contrastRatio(color, levels[index] ?? ""),
            color,
          ).toBeGreaterThanOrEqual(1.5);
        });
      }
      expect(contrastRatio(matrix.amount.one, matrix.zero)).toBeGreaterThan(
        theme.scheme === "dark" ? 1.35 : 2,
      );
      expect(contrastRatio(matrix.energy.one, matrix.zero)).toBeGreaterThan(2);
      expect(contrastRatio(matrix.missing, window)).toBeGreaterThan(2.4);
    },
  );
});

describe("the hover of a closed tab", () => {
  it.each(themes)(
    "takes a surface one step from the closed tab in $id, and names in coral, slate and the Social colour",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme);
      const dark = theme.scheme === "dark";

      expect(colors.hoveredTab).toBe(dark ? "#1c1c1c" : "#e6e6e6");
      expect(colors.tabName).toEqual({
        coral: colors.coralText,
        slate: colors.matrix.stretch,
        social: dark ? colors.matrix.social.three : "#b0085a",
      });
    },
  );

  it("gives every duration, distance, easing and factor of the hover as a token of the tabs only", () => {
    const theme = themeRegistry.resolve("default");
    const tabs = studioTabsLookOf(theme).properties;
    const window = studioLookOf(theme).properties;

    expect({
      rise: tabs["--studio-size-tab-rise"],
      lift: tabs["--studio-size-tab-lift"],
      hover: tabs["--studio-motion-tab-hover"],
      hoverEase: tabs["--studio-ease-tab-hover"],
      wave: tabs["--studio-motion-wave"],
      waveStep: tabs["--studio-motion-wave-step"],
      waveEase: tabs["--studio-ease-wave"],
      scale: tabs["--studio-factor-wave-scale"],
      brightness: tabs["--studio-factor-wave-brightness"],
      hovered: tabs["--studio-color-hovered-tab"],
    }).toEqual({
      rise: "5px",
      lift: "3px",
      hover: "280ms",
      hoverEase: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      wave: "600ms",
      waveStep: "24ms",
      waveEase: "cubic-bezier(0.3, 0.7, 0.3, 1)",
      scale: "1.3",
      brightness: "1.4",
      hovered: theme.scheme === "dark" ? "#1c1c1c" : "#e6e6e6",
    });
    expect(
      Object.keys(window).filter((name) =>
        /^--studio-(motion|ease|factor)-|tab-(rise|lift)|hovered-tab|tab-name/.test(
          name,
        ),
      ),
    ).toEqual([]);
  });
});

describe("the stages compared on Last night", () => {
  it("gives the selector, the dumbbells and their motion as tokens of the tabs", () => {
    const tabs = studioTabsLookOf(themeRegistry.resolve("default")).properties;

    expect({
      slide: tabs["--studio-motion-segment-slide"],
      move: tabs["--studio-motion-compare-move"],
      swap: tabs["--studio-motion-compare-swap"],
      draw: tabs["--studio-motion-line-draw"],
      drawDelay: tabs["--studio-motion-line-draw-delay"],
      ease: tabs["--studio-ease-compare"],
      grow: tabs["--studio-factor-dot-grow"],
      press: tabs["--studio-factor-press"],
      shift: tabs["--studio-size-compare-shift"],
    }).toEqual({
      slide: "320ms",
      move: "450ms",
      swap: "220ms",
      draw: "500ms",
      drawDelay: "150ms",
      ease: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      grow: "1.25",
      press: "0.94",
      shift: "5px",
    });
  });

  it.each(themes)("names every color it uses in $id", ({ theme }) => {
    const tabs = studioTabsLookOf(theme).properties;

    for (const name of [
      "--studio-color-segments-track",
      "--studio-color-segments-pill",
      "--studio-color-segments-hover",
      "--studio-color-compare-row-hover",
      "--studio-color-compare-axis",
    ] as const) {
      expect(tabs[name], name).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe("the 24-hour dial of Last night", () => {
  it("gives its sizes, motion, easings and the fade of the differences as tokens of the tabs", () => {
    const tabs = studioTabsLookOf(themeRegistry.resolve("default")).properties;

    expect({
      size: tabs["--studio-size-dial"],
      draw: tabs["--studio-motion-dial-draw"],
      delay: tabs["--studio-motion-dial-draw-delay"],
      count: tabs["--studio-motion-dial-count"],
      drawEase: tabs["--studio-ease-dial-draw"],
      countEase: tabs["--studio-ease-count-up"],
      fade: tabs["--studio-ease-fade"],
    }).toEqual({
      size: "220px",
      draw: "1100ms",
      delay: "150ms",
      count: "900ms",
      drawEase: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      countEase: "cubic-bezier(0, 0, 0.58, 1)",
      fade: "cubic-bezier(0.4, 0, 0.2, 1)",
    });
  });

  it.each(themes)(
    "draws the arc in the Sleep coral with white ends in $id",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme);

      expect(colors.dial.arc).toBe(colors.coralMark);
      expect(colors.dial.end).toBe("#ffffff");
    },
  );
});

describe("the score of every night on Last night", () => {
  it("gives the reveal of the header, the i, its box and the markers their sizes and motion as tokens of the tabs", () => {
    const tabs = studioTabsLookOf(themeRegistry.resolve("default")).properties;

    expect({
      shift: tabs["--studio-size-reveal-shift"],
      reveal: tabs["--studio-motion-reveal"],
      revealEase: tabs["--studio-ease-reveal"],
      info: tabs["--studio-size-info"],
      infoBox: tabs["--studio-size-info-box"],
      infoGap: tabs["--studio-size-info-gap"],
      infoMargin: tabs["--studio-size-info-margin"],
      keyGap: tabs["--studio-size-key-gap"],
      marker: tabs["--studio-size-marker"],
      halo: tabs["--studio-size-marker-halo"],
      outset: tabs["--studio-size-marker-outset"],
      key: tabs["--studio-size-marker-key"],
      fade: tabs["--studio-motion-marker-fade"],
      fadeDelay: tabs["--studio-motion-marker-fade-delay"],
    }).toEqual({
      shift: "6px",
      reveal: "300ms",
      revealEase: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      info: "16px",
      infoBox: "340px",
      infoGap: "4px",
      infoMargin: "8px",
      keyGap: "2px",
      marker: "7px",
      halo: "1px",
      outset: "2px",
      key: "12px",
      fade: "200ms",
      fadeDelay: "150ms",
    });
  });

  it.each(themes)(
    "draws a marker in the text color on a halo of the panel in $id, the same on every score level",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme);
      const markers = studioTabsContrastPairsOf(colors).filter(({ name }) =>
        name.startsWith("marker of a night"),
      );

      expect(colors.matrix.marker).toEqual({
        icon: colors.text,
        halo: colors.window,
      });
      expect(
        markers.map(({ name, kind, on }) => `${kind}: ${name} on ${on}`),
      ).toEqual(["mark: marker of a night on its halo"]);
      for (const { color, surface, name } of markers) {
        expect(contrastRatio(color, surface), name).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
});

describe("the bottom row of Last night", () => {
  it("keeps under each bar the height of its two label lines", () => {
    const valueLine = studioTabsTextStyles.value.lineHeightPx;
    const labelLine = studioTabsTextStyles.label.lineHeightPx;

    expect(studioTabsSizesPx.nightBarsFoot).toBe(
      spacingUnitPx + valueLine + labelLine,
    );
    expect(
      studioTabsLookOf(themeRegistry.resolve("default")).properties[
        "--studio-size-night-bars-foot"
      ],
    ).toBe("40px");
  });

  it("writes the hours of narrow slots smaller, on the same line height, so the baseline stays", () => {
    expect(studioTabsTextStyles.barValueSmall.lineHeightPx).toBe(
      studioTabsTextStyles.value.lineHeightPx,
    );
    expect(studioTabsTextStyles.barValueSmall.sizePx).toBeLessThan(
      studioTabsTextStyles.value.sizePx,
    );
  });

  it("draws bars of about 24 px with 6 px corners, grown in 700 ms, 35 ms apart, and fades the others to 40 %", () => {
    const { properties } = studioTabsLookOf(themeRegistry.resolve("default"));

    expect(properties["--studio-size-night-bar"]).toBe("24px");
    expect(properties["--studio-radius-night-bar"]).toBe("6px");
    expect(properties["--studio-motion-bar-grow"]).toBe("700ms");
    expect(properties["--studio-motion-bar-grow-step"]).toBe("35ms");
    expect(properties["--studio-motion-week-grow-step"]).toBe("60ms");
    expect(properties["--studio-ease-bar-grow"]).toBe(
      "cubic-bezier(0.2, 0.8, 0.2, 1)",
    );
    expect(properties["--studio-factor-bar-faded"]).toBe("0.4");
  });

  it.each(themes)(
    "draws the weeks in the Sleep coral, the current one brighter, on the panel in $id",
    ({ id }) => {
      const colors = studioTabsLookOf(themeRegistry.resolve(id)).colors;
      const { past, current } = colors.weekBars;

      expect(past).not.toBe(current);
      for (const color of [past, current]) {
        expect(
          contrastRatio(color, colors.window),
          color,
        ).toBeGreaterThanOrEqual(3);
      }
      expect(contrastRatio(current, BLACK)).toBeGreaterThan(
        contrastRatio(past, BLACK),
      );
    },
  );
});

describe("the top row of Duration", () => {
  it("brings the strip in 18 ms apart and grows the records 120 ms apart, and scales the loupe to 1.32, 1.14 and 1.05 in 180 ms", () => {
    const { properties } = studioTabsLookOf(themeRegistry.resolve("default"));

    expect(properties["--studio-motion-strip-step"]).toBe("18ms");
    expect(properties["--studio-motion-record-grow-step"]).toBe("120ms");
    expect(properties["--studio-motion-loupe"]).toBe("180ms");
    expect(properties["--studio-ease-loupe"]).toBe(
      "cubic-bezier(0.2, 0.8, 0.2, 1)",
    );
    expect([
      properties["--studio-factor-loupe-center"],
      properties["--studio-factor-loupe-near"],
      properties["--studio-factor-loupe-far"],
    ]).toEqual(["1.32", "1.14", "1.05"]);
  });

  it.each(themes)(
    "makes a night short of the goal deeper the further below it, in $id",
    ({ id }) => {
      const { shortfall } = studioTabsLookOf(themeRegistry.resolve(id)).colors;
      const brightness = [
        shortfall.one,
        shortfall.two,
        shortfall.three,
        shortfall.four,
      ].map((color) => contrastRatio(color, BLACK));

      expect(brightness).toEqual([...brightness].sort((a, b) => b - a));
      expect(new Set(brightness).size).toBe(4);
    },
  );

  it.each(themes)(
    "draws the longest night brighter than the shortest, the average on a halo of the panel, in $id",
    ({ id }) => {
      const { colors } = studioTabsLookOf(themeRegistry.resolve(id));
      const { longest, shortest, average } = colors.records;

      expect(contrastRatio(longest, BLACK)).toBeGreaterThan(
        contrastRatio(shortest, BLACK),
      );
      for (const color of [longest, shortest, colors.green]) {
        expect(
          contrastRatio(color, colors.window),
          color,
        ).toBeGreaterThanOrEqual(3);
      }
      expect(contrastRatio(average, colors.window)).toBeGreaterThanOrEqual(3);
    },
  );
});

describe("the top row of Stages", () => {
  it("draws a ring of about 140 px, deep 16 px thick against 10 px, its arcs 1 s each and 200 ms apart, and the mini bars 40 ms apart, the past nights at 45 %", () => {
    const { properties } = studioTabsLookOf(themeRegistry.resolve("default"));

    expect([
      properties["--studio-size-ring"],
      properties["--studio-size-ring-deep"],
      properties["--studio-size-ring-stage"],
    ]).toEqual(["140px", "16px", "10px"]);
    expect(properties["--studio-motion-ring-draw"]).toBe("1000ms");
    expect(properties["--studio-motion-ring-step"]).toBe("200ms");
    expect(properties["--studio-ease-ring-draw"]).toBe(
      "cubic-bezier(0.2, 0.8, 0.2, 1)",
    );
    expect(properties["--studio-motion-mini-step"]).toBe("40ms");
    expect(properties["--studio-factor-mini-past"]).toBe("0.45");
  });
});

describe("the list toggle of Night by night", () => {
  it.each(themes)(
    "lightens one step on hover in dark, and keeps the light hover, in $id",
    ({ theme }) => {
      const { colors, properties } = studioTabsLookOf(theme);
      const dark = theme.scheme === "dark";

      expect(colors.control).toBe(dark ? "#222222" : "#f5f5f5");
      expect(colors.edge).toBe(dark ? "#333333" : "#d9d9d9");
      expect({
        surface: properties["--studio-color-toggle-hover-surface"],
        edge: properties["--studio-color-toggle-hover-edge"],
      }).toEqual(
        dark
          ? { surface: "#2c2c2c", edge: "#3d3d3d" }
          : { surface: "#e6e6e6", edge: colors.secondary },
      );
    },
  );

  it("gives the lines, the label and the rows their durations, distances, scales and easing as tokens of the tabs", () => {
    const theme = themeRegistry.resolve("default");
    const tabs = studioTabsLookOf(theme).properties;

    expect({
      line: tabs["--studio-motion-list-line"],
      lineStep: tabs["--studio-motion-list-line-step"],
      lineExtra: tabs["--studio-motion-list-line-extra"],
      label: tabs["--studio-motion-label-swap"],
      row: tabs["--studio-motion-list-row"],
      ease: tabs["--studio-ease-list"],
      first: tabs["--studio-factor-list-line-first"],
      second: tabs["--studio-factor-list-line-second"],
      third: tabs["--studio-factor-list-line-third"],
      shift: tabs["--studio-size-label-shift"],
    }).toEqual({
      line: "300ms",
      lineStep: "40ms",
      lineExtra: "120ms",
      label: "220ms",
      row: "320ms",
      ease: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      first: "1.25",
      second: "0.7",
      third: "1.1",
      shift: "6px",
    });
  });
});

describe("the colours of Social in tabs", () => {
  it.each(themes)(
    "builds the four steps of outings in $id around the Social colour of the sidebar, from the quietest to the strongest",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme);
      const { social } = colors.matrix;
      const steps = [social.one, social.two, social.three, social.four];
      const sidebar = theme.color.area.social.accent;

      expect(steps).toContain(sidebar);
      expect(new Set(steps).size).toBe(4);
      const ratios = steps.map((step) => contrastRatio(step, colors.window));
      expect([...ratios].sort((left, right) => left - right)).toEqual(ratios);
      expect(colors.matrix.zero).not.toBe(social.one);
    },
  );

  it.each(themes)(
    "gives people ten colours in $id, each with its initial, and the warning of the theme for people not seen for long",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme);

      expect(new Set(Object.values(colors.person.fill)).size).toBe(10);
      expect(colors.warning).toBe(theme.color.status.warning.text);
    },
  );
});

const AREAS = ["drinks", "sleep", "activity", "heart", "body"] as const;

const LEAST_MARK_CONTRAST = 3;

const CLOSEST_SHADE_DISTANCE = 6;

const valuesOf = (levels: object): readonly string[] =>
  Object.values(levels as Readonly<Record<string, string>>);

describe("the area colors of the pages in tabs", () => {
  const cases = themes.flatMap(({ id, theme }) =>
    AREAS.map((area) => ({ id, theme, area })),
  );

  it.each(cases)(
    "builds the accent of $area in $id from the color of the area in the sidebar, with every contrast kept",
    ({ theme, area }) => {
      const { colors } = studioTabsLookOf(theme, area);
      const accent = studioTabsAreaAccents[area][theme.scheme];
      const steps = valuesOf(accent.steps);

      const sidebar = theme.color.area[area].accent;
      const sidebarPasses =
        contrastRatio(sidebar, colors.hoveredTab) >= LEAST_MARK_CONTRAST;
      if (sidebarPasses) {
        expect(steps).toContain(sidebar);
      } else {
        expect(colorDistance(accent.steps.one, sidebar)).toBeLessThan(
          CLOSEST_SHADE_DISTANCE,
        );
      }
      expect(new Set(steps).size).toBe(4);
      const ratios = steps.map((step) => contrastRatio(step, colors.window));
      expect([...ratios].sort((left, right) => left - right)).toEqual(ratios);
      expect(studioTabsContrastShortfallsOf(colors)).toEqual([]);
      expect(shortfallsOf(areaAccentContrastPairsOf(accent, colors))).toEqual(
        [],
      );
    },
  );

  it.each(cases)(
    "replaces the coral of $area in $id and keeps the slate, and on Drinks the stages and the green",
    ({ theme, area }) => {
      const before = studioTabsLookOf(theme).colors;
      const { colors } = studioTabsLookOf(theme, area);
      const steps = valuesOf(studioTabsAreaAccents[area][theme.scheme].steps);

      for (const color of [
        colors.coral,
        colors.coralMark,
        colors.coralMarkLow,
        colors.dial.arc,
        colors.mini.drink,
        colors.weekBars.past,
        colors.weekBars.current,
        colors.records.longest,
        colors.records.shortest,
        ...valuesOf(colors.matrix.drinks),
        ...valuesOf(colors.matrix.sleep),
        ...valuesOf(colors.matrix.energy),
        ...valuesOf(colors.matrix.area),
        ...(area === "sleep" ? [] : valuesOf(colors.shortfall)),
      ]) {
        expect(steps).toContain(color);
      }
      if (area !== "sleep") {
        expect(colors.stage).toEqual(before.stage);
      }
      if (area === "drinks") {
        expect(colors.green).toBe(before.green);
      }
      expect(colors.matrix.free).toBe(before.matrix.free);
      expect(colors.matrix.stretch).toBe(before.matrix.stretch);
      expect(colors.matrix.met).toBe(before.matrix.met);
      expect(colors.matrix.amount).toEqual(before.matrix.amount);
      expect(colors.tabName.slate).toBe(before.tabName.slate);
      expect(colors.matrix.social).toEqual(before.matrix.social);
    },
  );

  it.each(themes)(
    "keeps the colors of a tab page without an area in $id, as Social has them",
    ({ theme }) => {
      expect(studioTabsLookOf(theme).colors).toBe(
        theme.scheme === "dark" ? studioTabsDarkColors : studioTabsLightColors,
      );
    },
  );
});

const isGrey = (hex: string): boolean => {
  const value = Number.parseInt(hex.slice(1), 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return red === green && blue - red >= 0 && blue - red <= 12;
};

describe("Sleep in tabs without a color from outside its area", () => {
  it.each(themes)(
    "draws Deep and REM in two shades of Sleep in $id, Deep the stronger, Light and Awake in greys, four stages apart",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme, "sleep");
      const steps = valuesOf(studioTabsAreaAccents.sleep[theme.scheme].steps);
      const { deep, rem, light, awake } = colors.stage;

      expect(steps).toContain(deep);
      expect(steps).toContain(rem);
      expect(contrastRatio(deep, colors.window)).toBeGreaterThan(
        contrastRatio(rem, colors.window),
      );
      expect(isGrey(light) && isGrey(awake)).toBe(true);
      const stages = [deep, rem, light, awake];
      stages.forEach((one, index) => {
        expect(contrastRatio(one, colors.window)).toBeGreaterThanOrEqual(3);
        for (const other of stages.slice(index + 1)) {
          expect(colorDistance(one, other)).toBeGreaterThanOrEqual(20);
        }
      });
    },
  );

  it.each(themes)(
    "writes a better value in the Sleep accent and a worse one in the neutral secondary text in $id",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme, "sleep");
      const accent = studioTabsAreaAccents.sleep[theme.scheme];

      expect(colors.green).toBe(accent.text);
      expect(colors.pill.green).toEqual({
        text: accent.tint.text,
        surface: accent.tint.surface,
      });
      expect(colors.worse).toBe(colors.secondary);
      expect(colors.worsePill).toEqual(colors.pill.neutral);
      expect(valuesOf(colors.shortfall).every(isGrey)).toBe(true);
      expect(valuesOf(colors.shortfall)).not.toContain(colors.green);
      expect(contrastRatio(colors.green, colors.window)).toBeGreaterThanOrEqual(
        4.5,
      );
    },
  );

  it.each(themes)(
    "keeps the worse values of Drinks in its accent and of a page without an area in coral in $id",
    ({ theme }) => {
      const drinks = studioTabsLookOf(theme, "drinks").colors;
      const plain = studioTabsLookOf(theme).colors;

      expect(drinks.worse).toBe(drinks.coralText);
      expect(drinks.worsePill).toEqual(drinks.pill.coral);
      expect(plain.worse).toBe(plain.coralText);
      expect(plain.worsePill).toEqual(plain.pill.coral);
    },
  );
});

describe("Activity, Heart and Body in tabs without a color from outside their area", () => {
  const cases = themes.flatMap(({ id, theme }) =>
    (["activity", "heart", "body"] as const).map((area) => ({
      id,
      theme,
      area,
    })),
  );

  it.each(cases)(
    "writes a better value of $area in its accent and a worse one in the neutral secondary text in $id",
    ({ theme, area }) => {
      const { colors } = studioTabsLookOf(theme, area);
      const accent = studioTabsAreaAccents[area][theme.scheme];

      expect(colors.green).toBe(accent.text);
      expect(colors.pill.green).toEqual({
        text: accent.tint.text,
        surface: accent.tint.surface,
      });
      expect(colors.worse).toBe(colors.secondary);
      expect(colors.worsePill).toEqual(colors.pill.neutral);
      expect(colors.coralText).toBe(accent.text);
      expect(colors.tabName.coral).toBe(accent.text);
    },
  );

  it.each(cases)(
    "draws the area marks of $area in $id in its four steps, the brightest the strongest on the panel",
    ({ theme, area }) => {
      const { colors } = studioTabsLookOf(theme, area);
      const { steps } = studioTabsAreaAccents[area][theme.scheme];

      expect(colors.matrix.area).toEqual(steps);
      const ratios = valuesOf(colors.matrix.area).map((step) =>
        contrastRatio(step, colors.window),
      );
      expect(Math.max(...ratios)).toBe(ratios.at(-1));
    },
  );
});

const hueOf = (hex: string): number => {
  const value = Number.parseInt(hex.slice(1), 16);
  const [red, green, blue] = [value >> 16, value >> 8, value].map(
    (channel) => (channel & 255) / 255,
  ) as [number, number, number];
  const highest = Math.max(red, green, blue);
  const spread = highest - Math.min(red, green, blue);
  if (spread === 0) {
    return 0;
  }
  const sector =
    highest === red
      ? ((green - blue) / spread) % 6
      : highest === green
        ? (blue - red) / spread + 2
        : (red - green) / spread + 4;
  return (sector * 60 + 360) % 360;
};

const hueGapOf = (first: string, second: string): number => {
  const gap = Math.abs(hueOf(first) - hueOf(second)) % 360;
  return Math.min(gap, 360 - gap);
};

describe("the colors of Body in tabs", () => {
  it.each(themes)(
    "draws the weight above the plan corridor in a crimson at 3 : 1 on the panel in $id, at least 30 degrees of hue from every Body step",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme, "body");
      const steps = valuesOf(studioTabsAreaAccents.body[theme.scheme].steps);

      expect(
        contrastRatio(colors.overPlan, colors.window),
      ).toBeGreaterThanOrEqual(LEAST_MARK_CONTRAST);
      const hue = hueOf(colors.overPlan);
      expect(hue > 330 || hue < 15).toBe(true);
      for (const step of steps) {
        expect(hueGapOf(colors.overPlan, step)).toBeGreaterThanOrEqual(30);
      }
    },
  );

  it.each(themes)(
    "draws the weight line as thin as the line of the other styles, in a text colour at 3 : 1 on the panel in $id",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme, "body");

      expect(`${String(studioTabsSizesPx.weightLine)}px`).toBe(
        theme.chart.lineWidth,
      );
      expect(contrastRatio(colors.text, colors.window)).toBeGreaterThanOrEqual(
        LEAST_MARK_CONTRAST,
      );
    },
  );

  it.each(themes)(
    "draws the milestone rings and the accent bars in Body step two, at 3 : 1 on the panel and apart from the neutral grey, in $id",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme, "body");
      const { two } = studioTabsAreaAccents.body[theme.scheme].steps;

      expect(colors.matrix.area.two).toBe(two);
      expect(two).toBe(theme.scheme === "dark" ? "#d86e41" : "#b0480c");
      expect(contrastRatio(two, colors.window)).toBeGreaterThanOrEqual(
        LEAST_MARK_CONTRAST,
      );
      expect(
        contrastRatio(colors.matrix.neutral, colors.window),
      ).toBeGreaterThanOrEqual(LEAST_MARK_CONTRAST);
      expect(colorDistance(two, colors.matrix.neutral)).toBeGreaterThanOrEqual(
        20,
      );
    },
  );

  it.each(themes)(
    "draws a day weighed in a Body step and a day weighed after a drinking day in a darker one in $id",
    ({ theme }) => {
      const { colors } = studioTabsLookOf(theme, "body");
      const steps = valuesOf(studioTabsAreaAccents.body[theme.scheme].steps);
      const { day, afterDrinks } = colors.matrix.weighIn;

      expect(steps).toContain(day);
      expect(steps).toContain(afterDrinks);
      expect(contrastRatio(afterDrinks, BLACK)).toBeLessThan(
        contrastRatio(day, BLACK),
      );
    },
  );
});
