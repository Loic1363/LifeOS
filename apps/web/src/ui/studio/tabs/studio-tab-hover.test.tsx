import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MiniColumns, MINI_ROWS, waveStepOf } from "./MiniColumns";
import tabStyles from "./StudioTabs.module.css?raw";

interface CssRule {
  readonly media: readonly string[];
  readonly selector: string;
  readonly body: string;
}

function rulesOf(css: string, media: readonly string[] = []): CssRule[] {
  const rules: CssRule[] = [];
  let index = 0;
  for (
    let open = css.indexOf("{", index);
    open !== -1;
    open = css.indexOf("{", index)
  ) {
    const prelude = css.slice(index, open).trim().replace(/\s+/g, " ");
    let depth = 1;
    let close = open + 1;
    for (; depth > 0; close += 1) {
      if (css[close] === "{") {
        depth += 1;
      } else if (css[close] === "}") {
        depth -= 1;
      }
    }
    const inner = css.slice(open + 1, close - 1);
    if (prelude.startsWith("@media")) {
      rules.push(...rulesOf(inner, [...media, prelude]));
    } else {
      rules.push({ media, selector: prelude, body: inner });
    }
    index = close;
  }
  return rules;
}

const RULES = rulesOf(tabStyles);

const CLOSED = '.tab[aria-selected="false"]';
const WIDE = '.frame:not([data-span="phone"])';
const POINTER = "(hover: hover)";
const MOTION = "(prefers-reduced-motion: no-preference)";

const answering = RULES.filter(({ selector }) =>
  /:hover|:focus-visible/.test(selector),
);
const hoverRules = RULES.filter(({ selector }) => selector.includes(":hover"));
const focusRules = RULES.filter(({ selector }) =>
  selector.includes(":focus-visible"),
);
const inMedia = (rule: CssRule, query: string): boolean =>
  rule.media.some((each) => each.includes(query));
const declarations = (body: string): string[] =>
  body
    .split(";")
    .map((each) => each.trim().replace(/\s+/g, " "))
    .filter((each) => each !== "");
const moving = /^(top|transform|transition|animation)\b/;
const targetOf = (selector: string): string =>
  selector.replace(/:hover|:focus-visible/, "");

describe("the hover of a closed tab", () => {
  it("answers only a pointer that can hover, so a touch screen gets nothing", () => {
    expect(hoverRules.length).toBeGreaterThan(0);
    for (const rule of hoverRules) {
      expect(inMedia(rule, POINTER), rule.selector).toBe(true);
    }
  });

  it("leaves the open tab and the phone alone", () => {
    const changing = answering.filter(
      ({ selector }) =>
        selector !== ".tab:hover" && selector !== ".tab:focus-visible",
    );

    expect(changing.length).toBeGreaterThan(0);
    for (const { selector } of changing) {
      expect(selector).toContain(`${WIDE} ${CLOSED}`);
    }
    for (const { selector } of RULES.filter(({ body }) =>
      declarations(body).some((each) => moving.test(each)),
    )) {
      expect(selector).toContain(`${WIDE} ${CLOSED}`);
    }
    expect(
      answering
        .filter(({ selector }) => !selector.includes(CLOSED))
        .map(({ selector, body }) => [selector, declarations(body)]),
    ).toEqual([
      [".tab:hover", ["color: var(--studio-color-text)"]],
      [
        ".tab:focus-visible",
        ["outline-offset: calc(var(--border-focus) * -1)"],
      ],
    ]);
  });

  it("moves nothing with reduced motion, and keeps the background and the color", () => {
    const moves = RULES.filter(({ body }) =>
      declarations(body).some((each) => moving.test(each)),
    );

    expect(moves.length).toBeGreaterThan(0);
    for (const rule of moves) {
      expect(inMedia(rule, MOTION), rule.selector).toBe(true);
    }
    const still = answering.filter((rule) => !inMedia(rule, MOTION));
    expect(
      still
        .filter(({ selector }) => selector.includes(CLOSED))
        .flatMap(({ body }) => declarations(body)),
    ).toEqual([
      "background: var(--studio-color-hovered-tab)",
      "color: var(--tab-name)",
      "background: var(--studio-color-hovered-tab)",
      "color: var(--tab-name)",
    ]);
  });

  it("grows the background upward on a layer of the tab, and lifts the words without scaling them", () => {
    const layer = RULES.find(
      ({ selector, media }) =>
        selector === `${WIDE} ${CLOSED}::before` && media.length === 0,
    );
    const raised = hoverRules
      .filter(({ selector }) => selector.endsWith(":hover::before"))
      .flatMap(({ body }) => declarations(body));
    const lifted = hoverRules.find(({ selector }) =>
      selector.endsWith(":hover .words"),
    );

    expect(declarations(layer?.body ?? "")).toEqual(
      expect.arrayContaining(["position: absolute", "inset: 0", "z-index: -1"]),
    );
    expect(raised.filter((each) => moving.test(each))).toEqual([
      "top: calc(var(--studio-size-tab-rise) * -1)",
    ]);
    expect(declarations(lifted?.body ?? "")).toEqual([
      "transform: translateY(calc(var(--studio-size-tab-lift) * -1))",
    ]);
    expect(
      RULES.filter(({ selector }) => selector.includes(".words"))
        .flatMap(({ body }) => declarations(body))
        .some((each) => each.includes("scale")),
    ).toBe(false);
    expect(
      RULES.filter(({ selector }) =>
        /\.tab(\[[^\]]*\])*(:[a-z-]+(\([^)]*\))?)*$/.test(selector),
      )
        .flatMap(({ body }) => declarations(body))
        .some((each) => /^(transform|scale|bottom)\b/.test(each)),
    ).toBe(false);
  });

  it("gives the keyboard focus the same background, lift and color, but no wave", () => {
    const pointer = hoverRules
      .filter(({ selector }) => selector.includes(CLOSED))
      .filter(({ body }) => !body.includes("animation"))
      .filter(({ selector }) => !selector.endsWith(".chart"))
      .map(({ selector, body }) => [
        targetOf(selector),
        declarations(body).join("; "),
      ]);
    const keyboard = focusRules
      .filter(({ selector }) => selector.includes(CLOSED))
      .map(({ selector, body }) => [
        targetOf(selector),
        declarations(body).join("; "),
      ]);

    expect(new Set(keyboard.map(String))).toEqual(new Set(pointer.map(String)));
    expect(focusRules.some(({ body }) => body.includes("animation"))).toBe(
      false,
    );
  });

  it("plays one wave over the squares of the small chart, once on each entry", () => {
    const waves = RULES.filter(({ body }) => body.includes("animation"));

    expect(waves.map(({ selector }) => selector)).toEqual([
      `${WIDE} ${CLOSED}:hover .chart [data-wave-step]`,
    ]);
    expect(declarations(waves[0]?.body ?? "")).toEqual([
      "animation: wave var(--studio-motion-wave) var(--studio-ease-wave) calc(var(--wave-step) * var(--studio-motion-wave-step))",
    ]);
    expect(
      declarations(
        RULES.find(({ selector }) => selector === "@keyframes wave")?.body ??
          "",
      ),
    ).toEqual([
      "50% { transform: scale(var(--studio-factor-wave-scale))",
      "filter: brightness(var(--studio-factor-wave-brightness))",
      "}",
    ]);
    expect(tabStyles).not.toMatch(/infinite|animation-iteration-count/);
  });

  it("takes every duration, distance, easing, factor and color from a token", () => {
    const added = RULES.filter(
      ({ selector, media }) =>
        selector.includes(CLOSED) ||
        selector.includes("data-accent") ||
        selector.startsWith("@keyframes") ||
        media.length > 0,
    );

    expect(added.length).toBeGreaterThan(0);
    for (const { selector, body } of added) {
      expect(body, selector).not.toMatch(
        /#[0-9a-f]{3,8}\b|\d+(\.\d+)?(px|ms|s)\b|cubic-bezier|scale\(\d|brightness\(\d|rgb/i,
      );
    }
  });
});

describe("the wave of a small chart", () => {
  it("steps one column at a time, plus one step a row", () => {
    const { container } = render(
      <MiniColumns
        tone="amount"
        columns={[
          { key: "a", lit: 1, current: false },
          { key: "b", lit: 2, current: false },
          { key: "c", lit: 0, current: true },
        ]}
      />,
    );
    const steps = [
      ...container.querySelectorAll<HTMLElement>("[data-wave-step]"),
    ];

    expect(steps).toHaveLength(3 * MINI_ROWS);
    expect(steps.map((square) => Number(square.dataset["waveStep"]))).toEqual(
      [0, 1, 2].flatMap((column) =>
        Array.from({ length: MINI_ROWS }, (_, row) => column + row),
      ),
    );
    expect(
      steps.map((square) => square.style.getPropertyValue("--wave-step")),
    ).toEqual(steps.map((square) => square.dataset["waveStep"]));
    expect(waveStepOf(4, 2)).toBe(6);
  });
});
