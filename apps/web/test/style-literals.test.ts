import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  FIRST_PAINT_STORAGE_KEY,
  studioLookOf,
  studioTabsLookOf,
  studioTodayLookOf,
  themeRegistry,
  toCustomProperties,
} from "../src/style";
import {
  definedCustomProperties,
  findColorLiterals,
  findNamedColors,
  findStyleLiterals,
  findUnknownTokens,
  inlineScriptsOf,
} from "./style-literal-guard";

const stylesheets = import.meta.glob<string>("../src/**/*.css", {
  query: "?raw",
  import: "default",
  eager: true,
});

const sources = import.meta.glob<string>("../src/**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
});

const STYLE_LAYER = "../src/style/";

const SHELL_STYLESHEET = "../src/ui/AppShell/AppShell.module.css";

const pagePropertiesOfTheShell = definedCustomProperties(
  stylesheets[SHELL_STYLESHEET] ?? "",
);

const pageHtml = readFileSync("index.html", "utf8");

const sourcesOutsideStyleLayer = Object.entries(sources).filter(
  ([path]) => !path.startsWith(STYLE_LAYER),
);

const stylesheetsOutsideStyleLayer = Object.entries(stylesheets).filter(
  ([path]) => !path.startsWith(STYLE_LAYER),
);

describe("stylesheets outside the style layer", () => {
  it("are found by the guard", () => {
    expect(stylesheetsOutsideStyleLayer.length).toBeGreaterThan(10);
    expect(
      stylesheetsOutsideStyleLayer.every(([, css]) => css.includes("var(--")),
    ).toBe(true);
  });

  it("contain no color, font, shadow or length literal", () => {
    const violations = stylesheetsOutsideStyleLayer.flatMap(([path, css]) =>
      findStyleLiterals(css).map((violation) => `${path}: ${violation}`),
    );
    expect(violations).toEqual([]);
  });
});

describe("the shell", () => {
  it("gives the pages only their gutter and the offset of what sticks below the top bar, from theme tokens", () => {
    expect(pagePropertiesOfTheShell.sort()).toEqual([
      "--page-gutter",
      "--sticky-top",
    ]);
    const chosen = [
      ...(stylesheets[SHELL_STYLESHEET] ?? "").matchAll(
        /--(?:page-gutter|sticky-top):\s*var\((--[a-z0-9-]+)\)/g,
      ),
    ].map(([, token = ""]) => token);

    expect(chosen).toEqual([
      "--gutter-regular",
      "--sticky-top-regular",
      "--gutter-wide",
      "--sticky-top-wide",
      "--gutter-narrow",
      "--sticky-top-narrow",
    ]);
    for (const theme of themeRegistry.themes) {
      expect(Object.keys(toCustomProperties(theme))).toEqual(
        expect.arrayContaining(chosen),
      );
    }
  });
});

describe("every stylesheet", () => {
  it.each(themeRegistry.themes.map((theme) => ({ id: theme.id, theme })))(
    "references only custom properties that the $id theme defines, or the shell gives the pages",
    ({ theme }) => {
      const knownTokens = new Set([
        ...Object.keys(toCustomProperties(theme)),
        ...pagePropertiesOfTheShell,
        ...Object.keys(studioLookOf(theme).properties),
        ...Object.keys(studioTabsLookOf(theme).properties),
        ...Object.keys(studioTodayLookOf(theme).properties),
      ]);
      const unknown = Object.entries(stylesheets).flatMap(([path, css]) =>
        findUnknownTokens(css, knownTokens).map((name) => `${path}: ${name}`),
      );
      expect(unknown).toEqual([]);
    },
  );
});

describe("the tokens of Studio", () => {
  it("are used only by the parts of Studio", () => {
    const users = Object.entries(stylesheets)
      .filter(([, css]) => css.includes("--studio-"))
      .map(([path]) => path);
    expect(users.length).toBeGreaterThan(0);
    expect(users.filter((path) => !path.includes("/studio/"))).toEqual([]);
  });
});

describe("every registered theme", () => {
  it("defines the same custom property names", () => {
    const [first, ...others] = themeRegistry.themes.map((theme) =>
      Object.keys(toCustomProperties(theme)).sort(),
    );
    expect(others.length).toBeGreaterThan(0);
    for (const names of others) {
      expect(names).toEqual(first);
    }
  });
});

describe("components, features and the application outside the style layer", () => {
  it("are found by the guard", () => {
    expect(sourcesOutsideStyleLayer.length).toBeGreaterThan(300);
    expect(
      sourcesOutsideStyleLayer.some(([path]) =>
        path.startsWith("../src/ui/theme/"),
      ),
    ).toBe(true);
  });

  it("hold no colour literal in their code", () => {
    const violations = sourcesOutsideStyleLayer.flatMap(([path, source]) =>
      findColorLiterals(source).map((violation) => `${path}: ${violation}`),
    );
    expect(violations).toEqual([]);
  });
});

describe("the first-paint script of the page", () => {
  const scripts = inlineScriptsOf(pageHtml);

  it("is the only inline script and reads the local copy of the theme", () => {
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toContain(`"${FIRST_PAINT_STORAGE_KEY}"`);
    expect(scripts[0]).toContain("paint.canvas");
    expect(scripts[0]).toContain("paint.scheme");
    expect(scripts[0]).toContain("paint.themeId");
  });

  it("holds no colour of its own", () => {
    for (const script of scripts) {
      expect(findColorLiterals(script)).toEqual([]);
      expect(findNamedColors(script)).toEqual([]);
      expect(script).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    }
  });

  it("runs before the application bundle", () => {
    expect(pageHtml.indexOf("<script>")).toBeGreaterThan(-1);
    expect(pageHtml.indexOf("<script>")).toBeLessThan(
      pageHtml.indexOf('<script type="module"'),
    );
  });
});

describe("findColorLiterals", () => {
  it.each([
    ["a hex colour", 'const edge = "#ef6818";'],
    ["a short hex colour", "const paper = '#fff';"],
    ["a hex colour with alpha", "const scrim = `#14141452`;"],
    ["a colour function", 'const scrim = "rgba(20, 20, 20, 0.32)";'],
    ["a colour mix", 'const tint = "color-mix(in srgb, red, blue)";'],
  ])("reports %s", (_, source) => {
    expect(findColorLiterals(source)).not.toEqual([]);
  });

  it("accepts tokens, anchors and private fields", () => {
    const source = `
      const fill = "var(--color-surface-raised)";
      const anchor = "#section";
      class Store { #cache = 1; }
      const selector = '[role="option"]';
    `;
    expect(findColorLiterals(source)).toEqual([]);
  });
});

describe("findNamedColors", () => {
  it("reports a colour written by its name and nothing else", () => {
    expect(findNamedColors('root.style.background = "white";')).toEqual([
      'named color "white"',
    ]);
    expect(findNamedColors('root.setAttribute("data-theme", id);')).toEqual([]);
  });
});

describe("findStyleLiterals", () => {
  it.each([
    ["a hex color", ".card { color: #ef6818; }"],
    ["a short hex color", ".card { background: #fff; }"],
    ["a color function", ".card { color: rgb(20 20 20); }"],
    ["a named color", ".card { border-color: red; }"],
    ["a font family", '.card { font-family: "Plus Jakarta Sans"; }'],
    ["a font shorthand", ".card { font: bold 100% serif; }"],
    ["a pixel value", ".card { padding: 12px; }"],
    ["a rem value", ".card { margin: 0.5rem; }"],
    [
      "a media query length",
      "@media (max-width: 768px) { .card { flex: 1; } }",
    ],
    ["a shadow", ".card { box-shadow: 0 0 0 currentColor; }"],
  ])("reports %s", (_, css) => {
    expect(findStyleLiterals(css)).not.toEqual([]);
  });

  it("accepts rules built only from tokens and keywords", () => {
    const css = `
      .card {
        padding: 0 var(--space-3);
        border: var(--border-hairline) solid transparent;
        background: var(--color-surface-raised);
        font: var(--text-body);
        transition: background-color var(--motion-fast);
        width: 100%;
        min-height: 100dvh;
      }
    `;
    expect(findStyleLiterals(css)).toEqual([]);
  });
});

describe("findUnknownTokens", () => {
  it("reports a custom property missing from the theme", () => {
    expect(
      findUnknownTokens(".card { color: var(--color-missing); }", new Set()),
    ).toEqual(["--color-missing"]);
  });

  it("accepts a custom property defined in the same stylesheet", () => {
    const css =
      ".card { --entry-edge: var(--known); color: var(--entry-edge); }";
    expect(findUnknownTokens(css, new Set(["--known"]))).toEqual([]);
  });
});
