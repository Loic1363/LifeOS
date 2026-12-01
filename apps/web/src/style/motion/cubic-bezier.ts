import type { CubicBezierPoints } from "../tokens/scale";

export type Easing = (progress: number) => number;

const SOLVE_STEPS = 24;

export function cubicBezierCss(points: CubicBezierPoints): string {
  return `cubic-bezier(${points.map(String).join(", ")})`;
}

function coordinate(first: number, second: number, at: number): number {
  const rest = 1 - at;
  return 3 * rest * rest * at * first + 3 * rest * at * at * second + at ** 3;
}

export function easingOf([x1, y1, x2, y2]: CubicBezierPoints): Easing {
  return (progress) => {
    if (progress <= 0) {
      return 0;
    }
    if (progress >= 1) {
      return 1;
    }
    let low = 0;
    let high = 1;
    for (let step = 0; step < SOLVE_STEPS; step += 1) {
      const middle = (low + high) / 2;
      if (coordinate(x1, x2, middle) < progress) {
        low = middle;
      } else {
        high = middle;
      }
    }
    return coordinate(y1, y2, (low + high) / 2);
  };
}
