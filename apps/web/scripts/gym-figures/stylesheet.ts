import { FIGURES } from "./exercises.ts";
import { jointAnimationsOf } from "./motion.ts";
import { BREATH_ORIGIN_X } from "./rig.ts";

export const FIGURE_TOKENS = {
  "--gf-ink": "--figure-ink",
  "--gf-paper": "--figure-paper",
  "--gf-tone": "--figure-tone",
  "--gf-shade": "--figure-shade",
  "--gf-dark": "--figure-dark",
  "--gf-ground": "--figure-ground",
  "--gf-accent": "--figure-accent",
  "--gf-outline": "--figure-outline",
  "--gf-hatch": "--figure-hatch",
} as const;

export const SIMPLIFIED_OUTLINE_TOKEN = "--figure-outline-simplified";

const EYE_WEIGHT = 1.3;

const units = (value: number): string => `${String(value)}px`;

function tokenDeclarations(): string {
  return Object.entries(FIGURE_TOKENS)
    .map(([figureToken, designToken]) => `${figureToken}: var(${designToken});`)
    .join(" ");
}

const LOOK_RULES: readonly string[] = [
  `.gf { ${tokenDeclarations()} }`,
  `.gf-simplified { --gf-outline: var(${SIMPLIFIED_OUTLINE_TOKEN}); }`,
  `.gf svg { display: block; width: 100%; height: 100%; overflow: visible; }`,
  `.gf [class*="gfj-"] { transform-origin: 0 0; }`,
  `.gf .gfj-breath { transform-origin: ${units(BREATH_ORIGIN_X)} 0; }`,
  `.gf .gf-o, .gf .gf-band { stroke: var(--gf-ink); stroke-width: var(--gf-outline); stroke-linejoin: round; stroke-linecap: round; }`,
  `.gf .gf-skin { fill: var(--gf-paper); }`,
  `.gf .gf-shirt, .gf .gf-tone { fill: var(--gf-tone); }`,
  `.gf .gf-shade { fill: var(--gf-shade); }`,
  `.gf .gf-dark, .gf .gf-prop { fill: var(--gf-dark); }`,
  `.gf .gf-band { fill: var(--gf-accent); }`,
  `.gf .gf-eye { fill: none; stroke: var(--gf-ink); stroke-width: calc(var(--gf-outline) * ${String(EYE_WEIGHT)}); stroke-linecap: round; }`,
  `.gf .gf-hatch-ground { fill: var(--gf-paper); }`,
  `.gf .gf-hatch-line { stroke: var(--gf-ink); stroke-width: var(--gf-hatch); }`,
  `.gf .gf-ground { fill: none; stroke: var(--gf-ground); stroke-width: var(--gf-outline); stroke-linecap: round; }`,
  `.gf-simplified .gf-far { display: none; }`,
  `.gf-simplified .gf-hatched { fill: var(--gf-shade); }`,
];

export function figureStylesheet(): string {
  const animations = FIGURES.flatMap(jointAnimationsOf);
  return [
    ...LOOK_RULES,
    "@media (prefers-reduced-motion: no-preference) {",
    ...animations.map((animation) => animation.rule),
    "}",
    ...animations.map((animation) => animation.keyframes),
    "",
  ].join("\n");
}
