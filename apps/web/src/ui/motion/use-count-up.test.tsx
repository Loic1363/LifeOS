import { act, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultScale, REDUCED_MOTION_QUERY } from "../../style";
import { useCountUp } from "./use-count-up";

function Counter({
  target,
  play,
}: {
  target: number;
  play: boolean;
}): ReactElement {
  return <p data-testid="count">{useCountUp(target, play)}</p>;
}

const shown = (): number => Number(screen.getByTestId("count").textContent);

function prefersReducedMotion(reduced: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: reduced && query === REDUCED_MOTION_QUERY,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useCountUp", () => {
  it("counts from zero up to the value within the count-up duration, slowing down at the end", () => {
    prefersReducedMotion(false);
    render(<Counter target={307} play />);

    expect(shown()).toBe(0);
    act(() => {
      vi.advanceTimersByTime(defaultScale.motionMilliseconds.countUp / 2);
    });
    expect(shown()).toBeGreaterThan(250);
    expect(shown()).toBeLessThan(307);

    act(() => {
      vi.advanceTimersByTime(defaultScale.motionMilliseconds.countUp);
    });
    expect(shown()).toBe(307);
  });

  it("shows the value at once when it is not asked to play", () => {
    prefersReducedMotion(false);
    render(<Counter target={307} play={false} />);

    expect(shown()).toBe(307);
  });

  it("shows the value at once under reduced motion, even when asked to play", () => {
    prefersReducedMotion(true);
    render(<Counter target={307} play />);

    expect(shown()).toBe(307);
    act(() => {
      vi.advanceTimersByTime(defaultScale.motionMilliseconds.countUp);
    });
    expect(shown()).toBe(307);
  });
});
