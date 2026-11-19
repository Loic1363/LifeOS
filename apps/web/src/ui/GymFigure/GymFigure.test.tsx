import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { defaultScale } from "../../style";
import {
  GYM_FIGURE_NAMES,
  GymFigure,
  SIMPLIFIED_BELOW_PX,
  figureHost,
  isGymFigureName,
} from "./GymFigure";

const { sizesPx } = defaultScale;

describe("GymFigure", () => {
  it.each(GYM_FIGURE_NAMES)(
    "draws the %s figure as a labelled image",
    (name) => {
      render(<GymFigure figure={name} label={`Figure ${name}`} />);
      const figure = screen.getByRole("img", { name: `Figure ${name}` });
      expect(figure.querySelector("svg")).not.toBeNull();
      expect(figure.querySelector(".gf-band")).not.toBeNull();
      expect(figure).toHaveAttribute("data-figure", name);
    },
  );

  it("uses the simplified drawing at 64 px and the full one at 240 px", () => {
    expect(sizesPx.figureSm).toBe(64);
    expect(sizesPx.figureLg).toBe(240);
    expect(sizesPx.figureSm).toBeLessThan(SIMPLIFIED_BELOW_PX);
    expect(sizesPx.figureLg).toBeGreaterThanOrEqual(SIMPLIFIED_BELOW_PX);
    render(
      <>
        <GymFigure figure="curl" label="Small curl" size="sm" />
        <GymFigure figure="curl" label="Large curl" size="lg" />
      </>,
    );
    expect(screen.getByRole("img", { name: "Small curl" })).toHaveClass(
      "gf-simplified",
    );
    expect(screen.getByRole("img", { name: "Large curl" })).not.toHaveClass(
      "gf-simplified",
    );
  });

  it("moves on hover by default, always or never when asked", () => {
    render(
      <>
        <GymFigure figure="plank" label="Default" />
        <GymFigure figure="plank" label="Always" motion="always" />
        <GymFigure figure="plank" label="Never" motion="never" />
      </>,
    );
    expect(screen.getByRole("img", { name: "Default" })).toHaveClass(
      "gf-on-hover",
    );
    expect(screen.getByRole("img", { name: "Always" })).toHaveClass(
      "gf-always",
    );
    const still = screen.getByRole("img", { name: "Never" });
    expect(still).not.toHaveClass("gf-always");
    expect(still).not.toHaveClass("gf-on-hover");
  });

  it("draws the neutral figure, which never moves, for an exercise without a drawing", () => {
    render(<GymFigure figure={null} label="Custom exercise" motion="always" />);
    const figure = screen.getByRole("img", { name: "Custom exercise" });
    expect(figure).toHaveAttribute("data-figure", "neutral");
    expect(figure).toHaveClass("gf-neutral");
    expect(figure).not.toHaveClass("gf-always");
    expect(figure.querySelector(".gf-dumbbell")).toBeNull();
  });

  it("holds a dumbbell only in the curl", () => {
    render(
      <>
        <GymFigure figure="curl" label="Curl" />
        <GymFigure figure="squat" label="Squat" />
      </>,
    );
    expect(
      screen.getByRole("img", { name: "Curl" }).querySelector(".gf-dumbbell"),
    ).not.toBeNull();
    expect(
      screen.getByRole("img", { name: "Squat" }).querySelector(".gf-dumbbell"),
    ).toBeNull();
  });

  it("recognises figure names and marks hosts that wake their figures", () => {
    expect(isGymFigureName("pushUp")).toBe(true);
    expect(isGymFigureName("neutral")).toBe(false);
    expect(figureHost).toEqual({ "data-figure-host": "" });
  });
});
