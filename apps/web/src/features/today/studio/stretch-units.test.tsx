import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { studioTodayMotionMs } from "../../../style";
import {
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../../../test/viewport";
import { StretchUnits } from "./FigureStrip";
import type { StretchUnitView } from "./figure-strip";

function units(days: string, hours: string): readonly StretchUnitView[] {
  return [
    { key: "d", amount: days, unit: "d", between: " ", text: `${days} d` },
    { key: "h", amount: hours, unit: "h", between: " ", text: `${hours} h` },
  ];
}

function watchAnimations(): ReturnType<typeof vi.fn> {
  const animate = vi.fn();
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    writable: true,
    value: animate,
  });
  return animate;
}

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, "animate");
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("StretchUnits", () => {
  it("slides in only the unit that changed, never on the first display", () => {
    const animate = watchAnimations();
    const { container, rerender } = render(
      <StretchUnits units={units("6", "4")} />,
    );
    expect(animate).not.toHaveBeenCalled();

    rerender(<StretchUnits units={units("6", "5")} />);

    expect(animate).toHaveBeenCalledTimes(1);
    expect(animate.mock.contexts[0]).toBe(
      container.querySelector('[data-unit="h"]'),
    );
    expect(animate.mock.calls[0]?.[1]).toMatchObject({
      duration: studioTodayMotionMs.timerSlide,
    });
    expect(container).toHaveTextContent("6 d 5 h");
  });

  it("changes the figures at once with reduced motion", () => {
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: true });
    const animate = watchAnimations();
    const { rerender, container } = render(
      <StretchUnits units={units("6", "4")} />,
    );

    rerender(<StretchUnits units={units("6", "5")} />);

    expect(animate).not.toHaveBeenCalled();
    expect(container).toHaveTextContent("6 d 5 h");
  });
});
