import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AftermathBars } from "./AftermathBars";
import { ChoicePills } from "./ChoicePills";
import { ComparedRows } from "./ComparedRows";
import { LinkMatrix } from "./LinkMatrix";
import { PairScatter } from "./PairScatter";
import { ProgressCurve } from "./ProgressCurve";
import { StrengthChip } from "./StrengthChip";

const SLEEP = "var(--color-area-sleep-accent)";

describe("the link matrix", () => {
  it("names its dots, tells the chosen one and chooses another", () => {
    const chosen = vi.fn();
    render(
      <LinkMatrix
        label="What goes together"
        rows={[{ key: "b", label: "Sleep score", color: SLEEP }]}
        columns={[{ key: "a", label: "Alcoholic drinks", color: SLEEP }]}
        cells={[
          [
            {
              key: "a|b",
              diagonal: 0,
              dot: {
                direction: "opposite",
                strength: "strong",
                name: "Alcoholic drinks and Sleep score, opposite",
              },
            },
          ],
        ]}
        chosen={null}
        legend={{
          together: "together",
          opposite: "opposite",
          larger: "larger",
        }}
        onChoose={chosen}
      />,
    );
    const dot = within(
      screen.getByRole("group", { name: "What goes together" }),
    ).getByRole("button", {
      name: "Alcoholic drinks and Sleep score, opposite",
    });

    expect(dot).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(dot);
    expect(chosen).toHaveBeenCalledWith("a|b");
  });
});

describe("the parts of the Studio Insights tabs", () => {
  it("draws the scatter of a pair as points only, labelled", () => {
    render(
      <PairScatter
        label="3 days of A against B"
        points={[
          { key: 0, across: 0, up: 1 },
          { key: 1, across: 1, up: 0 },
        ]}
        color={SLEEP}
        acrossLabel="A"
        upLabel="B"
      />,
    );
    const plot = screen.getByRole("img", { name: "3 days of A against B" });

    expect(plot.querySelectorAll("circle")).toHaveLength(2);
    expect(plot.querySelector("path")).toBeNull();
  });

  it("presses one pill and chooses another", () => {
    const chosen = vi.fn();
    render(
      <ChoicePills
        label="Trigger"
        choices={[
          { value: "run", label: "A run" },
          { value: "outing", label: "An outing" },
        ]}
        chosen="run"
        onChoose={chosen}
      />,
    );

    expect(screen.getByRole("button", { name: "A run" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "An outing" }));
    expect(chosen).toHaveBeenCalledWith("outing");
  });

  it("marks an uncertain row with a chip and gives each row its name", () => {
    render(
      <ComparedRows
        label="Habits compared"
        rows={[
          {
            key: "run",
            label: "A run",
            color: null,
            dumbbell: { without: 0.2, with: 0.8 },
            firstText: "70",
            secondText: "68",
            difference: "+1 point",
            interval: null,
            days: "40 days",
            state: "uncertain",
            name: "A run: 70 with it, 68 without it, +1 point, uncertain",
          },
        ]}
        color={SLEEP}
        firstLabel="with"
        secondLabel="without"
        uncertain="Uncertain"
        narrow={false}
      />,
    );
    const row = screen.getByRole("listitem", {
      name: "A run: 70 with it, 68 without it, +1 point, uncertain",
    });

    expect(row).toHaveAttribute("data-state", "uncertain");
    expect(within(row).getByText("Uncertain")).toHaveAttribute(
      "data-level",
      "uncertain",
    );
  });

  it("names every bar of an outcome and tells which are clear", () => {
    render(
      <AftermathBars
        label="Sleep score"
        color={SLEEP}
        bars={[
          {
            key: "day",
            day: "Day",
            value: -9,
            low: -12,
            high: -6,
            text: "−9",
            clear: true,
            name: "The trigger day: −9 points",
          },
          {
            key: "next",
            day: "+1",
            value: 1,
            low: -2,
            high: 4,
            text: "+1",
            clear: false,
            name: "The next day: Uncertain, not clear",
          },
        ]}
        reach={12}
        order={0}
      />,
    );
    const bars = within(
      screen.getByRole("list", { name: "Sleep score" }),
    ).getAllByRole("listitem");

    expect(bars.map((bar) => bar.dataset["clear"])).toEqual(["true", "false"]);
    expect(bars.map((bar) => bar.dataset["rises"])).toEqual(["false", "true"]);
  });

  it("draws a progress curve on a path of length one, in color only when better", () => {
    const { container } = render(
      <ul>
        <ProgressCurve
          label="Stress"
          color={SLEEP}
          name="Stress: 32 at first, 27 now, better"
          firstText="32"
          lastText="27"
          rises={false}
          better
          verdict="Better"
          order={0}
        />
      </ul>,
    );

    expect(container.querySelector("path")).toHaveAttribute("pathLength", "1");
    expect(
      screen.getByRole("listitem", {
        name: "Stress: 32 at first, 27 now, better",
      }),
    ).toHaveAttribute("data-better", "true");
  });

  it("shows the word of a strength", () => {
    render(<StrengthChip level="strong" label="Strong" />);

    expect(screen.getByText("Strong")).toHaveAttribute("data-level", "strong");
  });
});
