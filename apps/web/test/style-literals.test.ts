import { describe, expect, it } from "vitest";
import { lightTheme, toCustomProperties } from "../src/style";
import { findStyleLiterals, findUnknownTokens } from "./style-literal-guard";

const stylesheets = import.meta.glob<string>("../src/**/*.css", {
  query: "?raw",
  import: "default",
  eager: true,
});

const STYLE_LAYER = "../src/style/";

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

describe("every stylesheet", () => {
  it("references only custom properties that the theme defines", () => {
    const knownTokens = new Set(Object.keys(toCustomProperties(lightTheme)));
    const unknown = Object.entries(stylesheets).flatMap(([path, css]) =>
      findUnknownTokens(css, knownTokens).map((name) => `${path}: ${name}`),
    );
    expect(unknown).toEqual([]);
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
