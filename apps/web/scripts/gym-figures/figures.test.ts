import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { defaultTheme, toCustomProperties } from "../../src/style";
import { DUMBBELL_CLASS, NEAR_LEG_CLASS, drawFigure } from "./drawing.ts";
import {
  ELEVATED_PUSH_UP_GEOMETRY,
  FIGURES,
  FIGURE_NAMES,
  PUSH_UP_GEOMETRY,
  type PushUpGeometry,
  figureNamed,
} from "./exercises.ts";
import { between, distance, dot } from "./geometry.ts";
import {
  KEYFRAME_STEPS,
  jointAnimationsOf,
  keyframePosesOf,
} from "./motion.ts";
import { generatedFiles } from "./outputs.ts";
import { ankleOf, elbowOf, handOf } from "./rig.ts";
import {
  FIGURE_TOKENS,
  SIMPLIFIED_OUTLINE_TOKEN,
  figureStylesheet,
} from "./stylesheet.ts";

const WEB_APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DENSE_SAMPLES = 400;
const ELBOW_BELOW_TRUNK_LINE = 8;
const PLANTED_TOLERANCE = 0.05;

const efforts = Array.from(
  { length: DENSE_SAMPLES + 1 },
  (_, step) => step / DENSE_SAMPLES,
);

const loopShares = efforts;

const PUSH_UPS: readonly (readonly [string, PushUpGeometry])[] = [
  ["push-up", PUSH_UP_GEOMETRY],
  ["elevated push-up", ELEVATED_PUSH_UP_GEOMETRY],
];

describe("generated files", () => {
  it.each(generatedFiles())(
    "$path is what the generator produces",
    ({ path, content }) => {
      expect(readFileSync(resolve(WEB_APP_ROOT, path), "utf8")).toBe(content);
    },
  );

  it("cover the six exercises, the neutral figure and one stylesheet", () => {
    expect(generatedFiles().map((file) => file.path)).toEqual([
      ...FIGURE_NAMES.map((name) => `src/ui/GymFigure/figures/${name}.svg`),
      "src/style/figures/gym-figures.css",
    ]);
  });
});

describe.each(PUSH_UPS)("%s elbows", (_, geometry) => {
  it("bend back along the body and never rise to the line of the back", () => {
    for (const effort of efforts) {
      const pose = geometry.poseAt(effort);
      const line = geometry.lineAt(effort);
      const elbow = between(pose.shoulder, elbowOf(pose));
      expect(dot(elbow, line.along), `effort ${String(effort)}`).toBeLessThan(
        0,
      );
      expect(
        dot(elbow, line.belly),
        `effort ${String(effort)}`,
      ).toBeGreaterThanOrEqual(ELBOW_BELOW_TRUNK_LINE);
    }
  });

  it("keep the hands and the feet planted through the whole loop", () => {
    const startAnkle = ankleOf(geometry.poseAt(0));
    for (const effort of efforts) {
      const pose = geometry.poseAt(effort);
      expect(distance(handOf(pose), geometry.hand)).toBeLessThan(
        PLANTED_TOLERANCE,
      );
      expect(distance(ankleOf(pose), startAnkle)).toBeLessThan(
        PLANTED_TOLERANCE,
      );
    }
  });

  it("lower the body between the top and the bottom of the repetition", () => {
    expect(geometry.topLean).toBeGreaterThan(geometry.bottomLean + 10);
  });
});

describe("push-up keyframes", () => {
  it.each(["push-up", "elevated-push-up"] as const)(
    "of the %s keep the elbow under the trunk line on each of the 21 frames",
    (name) => {
      const figure = figureNamed(name);
      const poses = keyframePosesOf(figure);
      expect(poses).toHaveLength(KEYFRAME_STEPS + 1);
      for (const pose of poses) {
        const elbow = elbowOf(pose);
        const trunk = between(pose.hip, pose.shoulder);
        const side =
          trunk[0] * (elbow[1] - pose.hip[1]) -
          trunk[1] * (elbow[0] - pose.hip[0]);
        expect(side).toBeGreaterThan(0);
      }
    },
  );
});

describe("curl dumbbell", () => {
  const curl = figureNamed("curl");

  it("is drawn after the near leg on every frame, so the leg never hides it", () => {
    const { loop } = curl;
    expect(loop).not.toBeNull();
    for (const share of loopShares) {
      const markup = drawFigure(curl, loop?.effortAt(share) ?? 0);
      const leg = markup.indexOf(NEAR_LEG_CLASS);
      const dumbbell = markup.indexOf(DUMBBELL_CLASS);
      expect(leg).toBeGreaterThan(-1);
      expect(dumbbell).toBeGreaterThan(leg);
      expect(markup.indexOf(NEAR_LEG_CLASS, dumbbell)).toBe(-1);
    }
  });

  it("belongs to the near arm, outside the far side", () => {
    const markup = drawFigure(curl);
    const farSideEnd = markup.lastIndexOf('class="gf-far"');
    expect(markup.indexOf(DUMBBELL_CLASS)).toBeGreaterThan(farSideEnd);
    expect(markup.split(DUMBBELL_CLASS)).toHaveLength(2);
  });

  it("is held by no other figure", () => {
    for (const figure of FIGURES.filter(({ name }) => name !== "curl")) {
      expect(drawFigure(figure)).not.toContain(DUMBBELL_CLASS);
    }
  });
});

describe("resting position", () => {
  it.each([
    ["push-up", 1],
    ["elevated-push-up", 1],
    ["squat", 1],
    ["curl", 1],
    ["crunch", 1],
    ["plank", 0],
  ] as const)("of the %s is its hardest position", (name, effort) => {
    const figure = figureNamed(name);
    expect(figure.restingEffort).toBe(effort);
    expect(drawFigure(figure)).toBe(drawFigure(figure, effort));
  });

  it("of the neutral figure is standing, without any animation", () => {
    const neutral = figureNamed("neutral");
    expect(neutral.loop).toBeNull();
    expect(jointAnimationsOf(neutral)).toEqual([]);
    expect(figureStylesheet()).not.toContain("gf-neutral");
  });
});

describe("loops", () => {
  it.each(FIGURES.filter((figure) => figure.loop !== null))(
    "of the $name end where they start",
    (figure) => {
      const poses = keyframePosesOf(figure);
      expect(poses.at(0)).toEqual(poses.at(-1));
      expect(jointAnimationsOf(figure).length).toBeGreaterThan(0);
    },
  );
});

describe("figure stylesheet", () => {
  const stylesheet = figureStylesheet();
  const lines = stylesheet.split("\n");

  it("animates only when motion is not reduced", () => {
    const mediaStart = lines.indexOf(
      "@media (prefers-reduced-motion: no-preference) {",
    );
    const mediaEnd = lines.indexOf("}", mediaStart);
    expect(mediaStart).toBeGreaterThan(-1);
    const animated = lines.flatMap((line, index) =>
      line.includes("animation:") ? [index] : [],
    );
    expect(animated.length).toBeGreaterThan(40);
    expect(
      animated.every((index) => index > mediaStart && index < mediaEnd),
    ).toBe(true);
  });

  it("maps every figure token to a design token of the theme", () => {
    const designTokens = new Set(Object.keys(toCustomProperties(defaultTheme)));
    for (const [figureToken, designToken] of Object.entries(FIGURE_TOKENS)) {
      expect(designTokens.has(designToken), designToken).toBe(true);
      expect(stylesheet).toContain(`${figureToken}: var(${designToken});`);
    }
    expect(designTokens.has(SIMPLIFIED_OUTLINE_TOKEN)).toBe(true);
    expect(stylesheet).toContain(
      `.gf-simplified { --gf-outline: var(${SIMPLIFIED_OUTLINE_TOKEN}); }`,
    );
    expect(FIGURE_TOKENS["--gf-accent"]).toBe("--figure-accent");
    expect(defaultTheme.figure.accent).toBe(defaultTheme.color.area.gym.accent);
  });

  it("holds no colour of its own", () => {
    expect(stylesheet).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(stylesheet).not.toMatch(/\brgb|\bhsl/i);
  });

  it("drops the far limbs and the hatch in the simplified drawing", () => {
    expect(stylesheet).toContain(".gf-simplified .gf-far { display: none; }");
    expect(stylesheet).toContain(
      ".gf-simplified .gf-hatched { fill: var(--gf-shade); }",
    );
  });

  it("moves a figure always, or on hover and keyboard focus of its host", () => {
    expect(stylesheet).toContain(".gf-always");
    expect(stylesheet).toContain(".gf-on-hover:hover");
    expect(stylesheet).toContain(
      "[data-figure-host]:is(:hover, :focus-visible, :has(:focus-visible)) .gf-on-hover",
    );
  });
});
