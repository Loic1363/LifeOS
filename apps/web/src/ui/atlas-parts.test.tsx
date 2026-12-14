import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RadarChart, type RadarAxis } from "./charts/RadarChart";
import { Sparkline } from "./charts/Sparkline";
import { SegmentedMeter } from "./SegmentedMeter/SegmentedMeter";
import { RingGauge } from "./RingGauge/RingGauge";

const AXES: readonly RadarAxis[] = [
  {
    key: "health",
    label: "Health",
    area: "body",
    fraction: 0.59,
    valueText: "59%",
    detailText: "236 / 400",
  },
  {
    key: "social",
    label: "Social",
    area: "social",
    fraction: null,
    valueText: "–",
    detailText: "Not tracked yet",
  },
  {
    key: "learning",
    label: "Learning",
    area: "learning",
    fraction: 0.28,
    valueText: "28%",
    detailText: "84 / 300",
  },
];

describe("RadarChart", () => {
  it("is a figure named by its summary, with the name, share and points of each axis at its vertex", () => {
    render(<RadarChart summary="Pillars of the score" axes={AXES} />);
    const figure = screen.getByRole("figure", { name: "Pillars of the score" });
    const labels = [...figure.querySelectorAll("p")];

    expect(labels.map((label) => label.textContent)).toEqual([
      "Health 59%236 / 400",
      "Social –Not tracked yet",
      "Learning 28%84 / 300",
    ]);
    expect(
      labels.map((label) => [
        label.dataset["area"],
        label.dataset["vertical"],
        label.dataset["horizontal"],
      ]),
    ).toEqual([
      ["body", "top", "center"],
      ["social", "bottom", "end"],
      ["learning", "bottom", "start"],
    ]);
  });

  it("draws four rings, three spokes, the reading and one dot per axis, the missing one marked", () => {
    const { container } = render(<RadarChart summary="Pillars" axes={AXES} />);

    expect(container.querySelectorAll("polygon")).toHaveLength(5);
    expect(container.querySelectorAll("line")).toHaveLength(3);
    expect(
      [...container.querySelectorAll("[data-missing]")].map(
        (dot) => (dot as HTMLElement).dataset["missing"],
      ),
    ).toEqual(["false", "true", "false"]);
  });
});

describe("Sparkline", () => {
  it("is an image named by its summary, with a line, its area and an end point", () => {
    const { container } = render(
      <Sparkline summary="Score per week" values={[600, 700, 650]} />,
    );

    expect(
      screen.getByRole("img", { name: "Score per week" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("path")).toHaveLength(2);
  });

  it("stays empty with fewer than two values", () => {
    const { container } = render(
      <Sparkline summary="Not enough history" values={[600]} />,
    );

    expect(container.querySelector("svg")).toBeNull();
  });
});

describe("RingGauge at its small size", () => {
  it("marks itself small and keeps its share and its text", () => {
    const { container } = render(
      <RingGauge size="sm" fraction={0.33} area="gym" text="33%" />,
    );
    const ring = container.firstElementChild as HTMLElement;

    expect(ring).toHaveAttribute("data-size", "sm");
    expect(ring).toHaveAttribute("data-area", "gym");
    expect(container.querySelectorAll("circle")[1]).toHaveAttribute(
      "stroke-dashoffset",
      "67",
    );
    expect(ring).toHaveTextContent("33%");
  });

  it("is of the usual size unless asked", () => {
    const { container } = render(
      <RingGauge fraction={0.5} area="body" text="50%" />,
    );

    expect(container.firstElementChild).toHaveAttribute("data-size", "md");
  });
});

describe("SegmentedMeter at its small size", () => {
  it("draws five steps for a score out of 5", () => {
    render(
      <SegmentedMeter
        label="Mood"
        value={3}
        maximum={5}
        segments={5}
        valueText="3 / 5"
        size="sm"
      />,
    );
    const meter = screen.getByRole("meter", { name: "Mood" });

    expect(meter).toHaveAttribute("data-size", "sm");
    expect(meter).toHaveAttribute("aria-valuetext", "3 / 5");
    expect(
      [...meter.children].map(
        (segment) => (segment as HTMLElement).dataset["fill"],
      ),
    ).toEqual(["full", "full", "full", "empty", "empty"]);
  });
});

describe("SegmentedMeter", () => {
  it("is a meter from 0 to the maximum, with one segment per step", () => {
    render(
      <SegmentedMeter
        label="Evolution score"
        value={824}
        maximum={1000}
        segments={10}
        valueText="824 of 1000, level 8"
      />,
    );
    const meter = screen.getByRole("meter", { name: "Evolution score" });

    expect(meter).toHaveAttribute("aria-valuenow", "824");
    expect(meter).toHaveAttribute("aria-valuemax", "1000");
    expect(meter).toHaveAttribute("aria-valuetext", "824 of 1000, level 8");
    expect(
      [...meter.children].map(
        (segment) => (segment as HTMLElement).dataset["fill"],
      ),
    ).toEqual([
      "full",
      "full",
      "full",
      "full",
      "full",
      "full",
      "full",
      "full",
      "part",
      "empty",
    ]);
  });

  it("has no current value while the score is unknown", () => {
    render(
      <SegmentedMeter
        label="Score"
        value={null}
        maximum={1000}
        segments={10}
      />,
    );
    const meter = screen.getByRole("meter", { name: "Score" });

    expect(meter).not.toHaveAttribute("aria-valuenow");
    expect(
      [...meter.children].every(
        (segment) => (segment as HTMLElement).dataset["fill"] === "empty",
      ),
    ).toBe(true);
  });
});
