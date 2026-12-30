import { describe, expect, it } from "vitest";
import { rulesOf } from "../../../../test/css-rules";
import aftermathStyles from "../../../ui/studio/insights/AftermathBars.module.css?raw";
import comparedStyles from "../../../ui/studio/insights/ComparedRows.module.css?raw";
import matrixStyles from "../../../ui/studio/insights/LinkMatrix.module.css?raw";
import scatterStyles from "../../../ui/studio/insights/PairScatter.module.css?raw";
import curveStyles from "../../../ui/studio/insights/ProgressCurve.module.css?raw";
import myChartsStyles from "./my-charts-tab.module.css?raw";
import overviewStyles from "./overview.module.css?raw";
import readingStyles from "./reading-tabs.module.css?raw";

const SHEETS = {
  matrix: matrixStyles,
  scatter: scatterStyles,
  rows: comparedStyles,
  bars: aftermathStyles,
  curves: curveStyles,
  overview: overviewStyles,
  readings: readingStyles,
  charts: myChartsStyles,
};

const GUARD = "prefers-reduced-motion: no-preference";

function movesShape(body: string): boolean {
  return (
    body.includes("animation") ||
    /transition\s*:[^;]*(transform|scale|translate|top|left)/.test(body)
  );
}

describe("the motion of Studio Insights", () => {
  it.each(Object.entries(SHEETS))(
    "moves nothing in %s under reduced motion",
    (_, css) => {
      for (const rule of rulesOf(css).filter(({ body }) => movesShape(body))) {
        expect(
          rule.media.some((query) => query.includes(GUARD)),
          rule.selector,
        ).toBe(true);
      }
    },
  );

  it("draws its curves with a path length of one, never a measured length", () => {
    expect(curveStyles).toMatch(/stroke-dasharray:\s*1;/);
    expect(curveStyles).toMatch(/stroke-dashoffset:\s*1;/);
  });
});
