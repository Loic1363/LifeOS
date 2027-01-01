import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AftermathBars } from "./AftermathBars";
import { ChoicePills } from "./ChoicePills";
import { ComparedRows } from "./ComparedRows";
import { LinkMatrix } from "./LinkMatrix";
import { MeasureNotes } from "./MeasureNotes";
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

  it("draws a given trend line across the scatter, measured as one length", () => {
    render(
      <PairScatter
        label="3 days of A against B"
        points={[
          { key: 0, across: 0, up: 1 },
          { key: 1, across: 1, up: 0 },
        ]}
        trend={{ from: { across: 0, up: 1 }, to: { across: 1, up: 0 } }}
        color={SLEEP}
        acrossLabel="A"
        upLabel="B"
      />,
    );
    const line = screen
      .getByRole("img", { name: "3 days of A against B" })
      .querySelector('[data-part="scatter-trend"]');

    expect(line).toHaveAttribute("pathLength", "1");
    expect(line).toHaveAttribute("d", "M 20 20 L 400 240");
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

  it("draws the series of a progress tile on a path of length one, with two shaded windows and their values", () => {
    const { container } = render(
      <ul>
        <ProgressCurve
          label="Stress"
          color={SLEEP}
          name="Stress: 32 at first, 27 now, better"
          plot={{
            runs: [
              [
                { across: 0, up: 1 },
                { across: 0.5, up: 0.5 },
              ],
              [{ across: 1, up: 0 }],
            ],
            first: { from: 0, to: 0.25, level: 1, text: "32" },
            last: { from: 0.75, to: 1, level: 0, text: "27" },
          }}
          better
          verdict="Better"
          order={0}
        />
      </ul>,
    );
    const tile = screen.getByRole("listitem", {
      name: "Stress: 32 at first, 27 now, better",
    });
    const curve = container.querySelector('[data-part="progress-curve"]');

    expect(tile).toHaveAttribute("data-better", "true");
    expect(curve).toHaveAttribute("pathLength", "1");
    expect(curve).toHaveAttribute("d", "M 14 14 L 120 45 M 226 76");
    expect(
      container.querySelectorAll('[data-part="progress-band"]'),
    ).toHaveLength(2);
    expect(
      container.querySelectorAll('[data-part="progress-level"]'),
    ).toHaveLength(2);
    expect(
      [...container.querySelectorAll('[data-part="progress-value"]')].map(
        (value) => value.textContent,
      ),
    ).toEqual(["32", "27"]);
    expect(within(tile).getByText("Better")).toBeInTheDocument();
  });

  it("draws no level for a window without an average, and nothing without a plot", () => {
    const { container } = render(
      <ul>
        <ProgressCurve
          label="Stress"
          color={SLEEP}
          name="Stress"
          plot={{
            runs: [],
            first: { from: 0, to: 0.25, level: null, text: "–" },
            last: { from: 0.75, to: 1, level: 0.5, text: "27" },
          }}
          better={false}
          verdict="Uncertain"
          order={0}
        />
        <ProgressCurve
          label="Mood"
          color={SLEEP}
          name="Mood"
          plot={null}
          better={false}
          verdict="Uncertain"
          order={1}
        />
      </ul>,
    );

    expect(
      container.querySelectorAll('[data-part="progress-curve"]'),
    ).toHaveLength(0);
    expect(
      container.querySelectorAll('[data-part="progress-level"]'),
    ).toHaveLength(1);
    expect(container.querySelectorAll("svg")).toHaveLength(1);
  });

  it("shows the word of a strength", () => {
    render(<StrengthChip level="strong" label="Strong" />);

    expect(screen.getByText("Strong")).toHaveAttribute("data-level", "strong");
  });
});

describe("the notes behind the information button", () => {
  const LINES = [
    "The first 14 days against the last 14.",
    "The range is a 90 % interval.",
  ];

  function renderNotes(): HTMLElement {
    render(
      <>
        <p>
          Headline <MeasureNotes label="How this is measured" lines={LINES} />
        </p>
        <button type="button">Elsewhere</button>
      </>,
    );
    return screen.getByRole("button", { name: "How this is measured" });
  }

  it("shows no note until the button is activated, then the same lines in a popover", () => {
    const button = renderNotes();

    expect(screen.queryByText(LINES[0] ?? "")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    const notes = screen.getByRole("dialog", { name: "How this is measured" });

    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button).toHaveAttribute("aria-controls", notes.id);
    expect(
      within(notes)
        .getAllByRole("paragraph")
        .map((line) => line.textContent),
    ).toEqual(LINES);
    expect(notes).toHaveFocus();
  });

  it("closes with the button and gives the focus back to it", () => {
    const button = renderNotes();
    fireEvent.click(button);
    fireEvent.click(button);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
  });

  it("closes with Escape and gives the focus back to the button", () => {
    const button = renderNotes();
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("closes with a click or a tap outside, giving the focus back when nothing else took it", () => {
    const button = renderNotes();
    fireEvent.click(button);
    fireEvent.click(screen.getByText(/^Headline/));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
  });

  it("stays open for a click inside it, and closes without taking the focus back when the focus leaves", () => {
    const button = renderNotes();
    fireEvent.click(button);
    fireEvent.click(screen.getByText(LINES[0] ?? ""));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    act(() => {
      elsewhere.focus();
    });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(elsewhere).toHaveFocus();
  });

  it("closes when Tab leaves it, even with nothing to take the focus after it", () => {
    const button = renderNotes();
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Tab" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});
