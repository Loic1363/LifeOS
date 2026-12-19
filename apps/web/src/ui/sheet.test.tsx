import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProgressBar, ProgressTrack } from "./charts/ProgressBar";
import { TrendChart } from "./charts/TrendChart";
import { CrossFade } from "./CrossFade/CrossFade";
import { DeltaText } from "./DeltaText/DeltaText";
import { HeroCard } from "./HeroCard/HeroCard";
import { HighlightList } from "./HighlightList/HighlightList";
import { KpiCard } from "./KpiCard/KpiCard";
import { MilestoneCard } from "./MilestoneCard/MilestoneCard";
import { StretchTimer } from "./StretchTimer/StretchTimer";
import { isTimeEntry, parseTimeEntry } from "./TimeField/time-entry";
import { TIME_FIELD_PLACEHOLDER, TimeField } from "./TimeField/TimeField";

const WEIGHT_DELTA = {
  direction: "positive",
  trend: "down",
  label: "0.8 kg",
} as const;

describe("parseTimeEntry", () => {
  it.each([
    ["16:28", "16:28"],
    ["1628", "16:28"],
    ["9:05", "09:05"],
    ["905", "09:05"],
    ["00:00", "00:00"],
    ["23:59", "23:59"],
    [" 07:30 ", "07:30"],
  ])("reads %s as %s", (text, time) => {
    expect(parseTimeEntry(text)).toBe(time);
  });

  it.each(["24:00", "23:60", "9", "16", "16:2", "4 pm", "", "12:345", ":30"])(
    "refuses %s",
    (text) => {
      expect(parseTimeEntry(text)).toBeNull();
    },
  );
});

describe("isTimeEntry", () => {
  it("accepts what can still become a time and nothing else", () => {
    for (const text of ["", "1", "16", "16:", "16:2", "16:28", "1628", ":3"]) {
      expect(isTimeEntry(text)).toBe(true);
    }
    for (const text of ["16:281", "4pm", "16.28", "16 28", "-1"]) {
      expect(isTimeEntry(text)).toBe(false);
    }
  });
});

describe("TimeField", () => {
  function open(name: string): HTMLInputElement {
    fireEvent.click(screen.getByRole("button", { name }));
    return screen.getByRole("textbox", { name: "Last beer" });
  }

  it("shows the time on 24 hours and names it", () => {
    render(<TimeField label="Last beer" value="16:28" onCommit={vi.fn()} />);

    expect(
      screen.getByRole("button", { name: "Last beer: 16:28" }),
    ).toHaveTextContent("16:28");
  });

  it("shows a placeholder while no time is set", () => {
    render(<TimeField label="Last beer" value={null} onCommit={vi.fn()} />);

    const button = screen.getByRole("button", { name: "Last beer: not set" });
    expect(button).toHaveTextContent(TIME_FIELD_PLACEHOLDER);
    expect(TIME_FIELD_PLACEHOLDER).toBe("--:--");
  });

  it("is a plain text entry, never the time input of the browser", () => {
    render(<TimeField label="Last beer" value="16:28" onCommit={vi.fn()} />);

    const input = open("Last beer: 16:28");

    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(input).not.toHaveAttribute("type", "time");
    expect(input).toHaveValue("16:28");
    expect(input).toHaveFocus();
  });

  it("can start in edit mode, with its entry focused and its time selected", () => {
    const onCommit = vi.fn();
    render(
      <TimeField
        label="Last beer"
        value="16:28"
        startsEditing
        onCommit={onCommit}
      />,
    );

    const input = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Last beer",
    });
    expect(input).toHaveFocus();
    expect(input).toHaveValue("16:28");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    fireEvent.change(input, { target: { value: "17:10" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onCommit).toHaveBeenCalledExactlyOnceWith("17:10");
    expect(
      screen.getByRole("button", { name: "Last beer: 16:28" }),
    ).toBeInTheDocument();
  });

  it("starts in edit mode on an empty entry when no time is set", () => {
    render(
      <TimeField
        label="Last beer"
        value={null}
        startsEditing
        onCommit={vi.fn()}
      />,
    );

    expect(screen.getByRole("textbox", { name: "Last beer" })).toHaveValue("");
  });

  it("commits a typed time with Enter, with or without the colon", () => {
    const onCommit = vi.fn();
    render(<TimeField label="Last beer" value="16:28" onCommit={onCommit} />);

    const input = open("Last beer: 16:28");
    fireEvent.change(input, { target: { value: "1905" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onCommit).toHaveBeenCalledExactlyOnceWith("19:05");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("commits when the field is left", () => {
    const onCommit = vi.fn();
    render(<TimeField label="Last beer" value={null} onCommit={onCommit} />);

    const input = open("Last beer: not set");
    fireEvent.change(input, { target: { value: "9:05" } });
    fireEvent.blur(input);

    expect(onCommit).toHaveBeenCalledExactlyOnceWith("09:05");
  });

  it("ignores keys that cannot belong to a time", () => {
    render(<TimeField label="Last beer" value="16:28" onCommit={vi.fn()} />);

    const input = open("Last beer: 16:28");
    fireEvent.change(input, { target: { value: "4pm" } });

    expect(input).toHaveValue("16:28");
  });

  it.each(["24:00", "23:60", "7"])(
    "refuses %s with a message and keeps the entry open",
    (text) => {
      const onCommit = vi.fn();
      render(<TimeField label="Last beer" value="16:28" onCommit={onCommit} />);

      const input = open("Last beer: 16:28");
      fireEvent.change(input, { target: { value: text } });
      fireEvent.keyDown(input, { key: "Enter" });

      expect(onCommit).not.toHaveBeenCalled();
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Use HH:MM, from 00:00 to 23:59",
      );
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAccessibleDescription(
        "Use HH:MM, from 00:00 to 23:59",
      );
    },
  );

  it("shows the refusal of its own rule and clears it on the next key", () => {
    const onCommit = vi.fn();
    render(
      <TimeField
        label="Last beer"
        value="16:28"
        validate={(time) => (time > "21:00" ? "Not in the future" : undefined)}
        onCommit={onCommit}
      />,
    );

    const input = open("Last beer: 16:28");
    fireEvent.change(input, { target: { value: "23:00" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(screen.getByRole("alert")).toHaveTextContent("Not in the future");
    fireEvent.change(input, { target: { value: "20:0" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.change(input, { target: { value: "20:00" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onCommit).toHaveBeenCalledExactlyOnceWith("20:00");
  });

  it("cancels with Escape without closing what surrounds it", () => {
    const onCommit = vi.fn();
    const onOuterKey = vi.fn();
    render(
      <div onKeyDown={onOuterKey}>
        <TimeField label="Last beer" value="16:28" onCommit={onCommit} />
      </div>,
    );

    const input = open("Last beer: 16:28");
    fireEvent.change(input, { target: { value: "19:00" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(onCommit).not.toHaveBeenCalled();
    expect(onOuterKey).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Last beer: 16:28" }),
    ).toBeInTheDocument();
  });

  it("does not commit an unchanged or an emptied entry", () => {
    const onCommit = vi.fn();
    render(<TimeField label="Last beer" value="16:28" onCommit={onCommit} />);

    fireEvent.blur(open("Last beer: 16:28"));
    const input = open("Last beer: 16:28");
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.blur(input);

    expect(onCommit).not.toHaveBeenCalled();
  });
});

describe("TimeField as a labelled field", () => {
  function renderField(
    props: Partial<Parameters<typeof TimeField>[0]> = {},
    onOuterKey = vi.fn(),
  ) {
    const onCommit = vi.fn();
    render(
      <div onKeyDown={onOuterKey}>
        <TimeField
          label="Start time"
          layout="field"
          value="14:00"
          onCommit={onCommit}
          {...props}
        />
      </div>,
    );
    return {
      onCommit,
      onOuterKey,
      input: screen.getByLabelText<HTMLInputElement>("Start time"),
    };
  }

  it("shows its label and its time in a text entry on 24 hours", () => {
    const { input } = renderField();

    expect(screen.getByText("Start time").tagName).toBe("LABEL");
    expect(input).toHaveValue("14:00");
    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(input).toHaveAttribute("placeholder", "HH:MM");
    expect(input).not.toHaveAttribute("type", "time");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("is empty while no time is set", () => {
    expect(renderField({ value: null }).input).toHaveValue("");
  });

  it("commits a typed time when it is left, with or without the colon", () => {
    const { input, onCommit } = renderField();

    fireEvent.change(input, { target: { value: "930" } });
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.blur(input);

    expect(onCommit).toHaveBeenCalledExactlyOnceWith("09:30");
  });

  it("keeps its time when it is emptied, unless it can be cleared", () => {
    const kept = renderField();
    fireEvent.change(kept.input, { target: { value: "" } });
    fireEvent.blur(kept.input);

    expect(kept.onCommit).not.toHaveBeenCalled();
    expect(kept.input).toHaveValue("14:00");
  });

  it("clears its time when it is emptied and a clear action is given", () => {
    const onClear = vi.fn();
    const { input, onCommit } = renderField({ onClear });

    fireEvent.change(input, { target: { value: "" } });
    fireEvent.blur(input);

    expect(onClear).toHaveBeenCalledOnce();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("clears nothing when it had no time", () => {
    const onClear = vi.fn();
    const { input } = renderField({ value: null, onClear });

    fireEvent.change(input, { target: { value: "1" } });
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.blur(input);

    expect(onClear).not.toHaveBeenCalled();
  });

  it("commits with Enter and lets the key reach what surrounds it", () => {
    const { input, onCommit, onOuterKey } = renderField();

    fireEvent.change(input, { target: { value: "16:45" } });
    fireEvent.keyDown(input, { key: "Enter", ctrlKey: true });

    expect(onCommit).toHaveBeenCalledExactlyOnceWith("16:45");
    expect(onOuterKey).toHaveBeenCalledOnce();
  });

  it.each(["24:00", "23:60", "7"])(
    "refuses %s, says why and returns to the time it had",
    (text) => {
      const { input, onCommit } = renderField();

      fireEvent.change(input, { target: { value: text } });
      fireEvent.blur(input);

      expect(onCommit).not.toHaveBeenCalled();
      expect(input).toHaveValue("14:00");
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Use HH:MM, from 00:00 to 23:59",
      );
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAccessibleDescription(
        "Use HH:MM, from 00:00 to 23:59",
      );
    },
  );

  it("keeps a refused Enter away from what surrounds it, and clears the message on the next key", () => {
    const { input, onOuterKey } = renderField();

    fireEvent.change(input, { target: { value: "99" } });
    fireEvent.keyDown(input, { key: "Enter", ctrlKey: true });

    expect(onOuterKey).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "1" } });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "false");
  });

  it("ignores keys that cannot belong to a time", () => {
    const { input } = renderField();

    fireEvent.change(input, { target: { value: "2pm" } });

    expect(input).toHaveValue("14:00");
  });

  it("shows the error it is given, under the field", () => {
    const { input } = renderField({ error: "Must be after the start" });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Must be after the start",
    );
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Must be after the start");
  });

  it("applies its own rule before committing", () => {
    const { input, onCommit } = renderField({
      validate: (time) => (time < "09:00" ? "Too early" : undefined),
    });

    fireEvent.change(input, { target: { value: "08:00" } });
    fireEvent.blur(input);

    expect(onCommit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Too early");
  });

  it("returns to its time with Escape while typing, and only then keeps the key", () => {
    const { input, onCommit, onOuterKey } = renderField();

    fireEvent.change(input, { target: { value: "19:00" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(input).toHaveValue("14:00");
    expect(onOuterKey).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.blur(input);

    expect(onOuterKey).toHaveBeenCalledOnce();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("does not commit an unchanged or an emptied entry", () => {
    const { input, onCommit } = renderField();

    fireEvent.change(input, { target: { value: "14:00" } });
    fireEvent.blur(input);
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.blur(input);

    expect(onCommit).not.toHaveBeenCalled();
    expect(input).toHaveValue("14:00");
  });
});

describe("StretchTimer", () => {
  const SLOTS = [
    { value: "5", unit: "h" },
    { value: "12", unit: "min" },
    { value: "08", unit: "s", steady: true },
  ];

  it("is regular by default and can be compact, keeping its tabular figures", () => {
    const { rerender } = render(
      <StretchTimer label="5 h 12 min 08 s" slots={SLOTS} />,
    );
    expect(screen.getByRole("timer")).toHaveAttribute("data-size", "regular");

    rerender(
      <StretchTimer label="5 h 12 min 08 s" slots={SLOTS} size="compact" />,
    );
    const timer = screen.getByRole("timer", { name: "5 h 12 min 08 s" });
    expect(timer).toHaveAttribute("data-size", "compact");
    expect(timer).toHaveAttribute("data-figures", "tabular");
  });

  it("is a timer named by its full reading", () => {
    render(<StretchTimer label="5 h 12 min 08 s" slots={SLOTS} />);

    const timer = screen.getByRole("timer", { name: "5 h 12 min 08 s" });
    expect(timer).toHaveTextContent("5h12min08s");
    expect(timer).toHaveAttribute("data-figures", "tabular");
  });

  it("gives every digit its own slot so that a change moves nothing", () => {
    const { container } = render(
      <StretchTimer label="5 h 12 min 08 s" slots={SLOTS} />,
    );

    const slots = [...container.querySelectorAll("[data-unit]")];
    expect(slots.map((slot) => slot.getAttribute("data-unit"))).toEqual([
      "h",
      "min",
      "s",
    ]);
    expect(
      slots.map((slot) => slot.firstElementChild?.children.length),
    ).toEqual([1, 2, 2]);
  });

  it("changes the seconds in place and cross-fades the other digits that change", () => {
    const { container, rerender } = render(
      <StretchTimer label="5 h 12 min 59 s" slots={SLOTS} />,
    );

    rerender(
      <StretchTimer
        label="5 h 13 min 00 s"
        slots={[
          { value: "5", unit: "h" },
          { value: "13", unit: "min" },
          { value: "00", unit: "s", steady: true },
        ]}
      />,
    );

    const leaving = [...container.querySelectorAll("[data-leaving]")];
    expect(leaving.map((digit) => digit.getAttribute("data-leaving"))).toEqual([
      "2",
    ]);
    expect(leaving[0]).toHaveTextContent("3");
    expect(leaving[0]).toHaveAttribute("data-speed", "timer");
    expect(
      container.querySelector('[data-unit="s"] [data-leaving]'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent("5h13min00s");
  });
});

describe("CrossFade", () => {
  it("shows a value at rest on its first render", () => {
    const { container } = render(<CrossFade value="101" />);

    expect(container).toHaveTextContent("101");
    expect(container.querySelector("[data-leaving]")).not.toBeInTheDocument();
  });

  it("keeps the value that leaves out of the text while the new one fades in", () => {
    const { container, rerender } = render(<CrossFade value="101" />);

    rerender(<CrossFade value="100.2" />);

    expect(container.textContent).toBe("100.2");
    expect(container.querySelector("[data-leaving]")).toHaveAttribute(
      "data-leaving",
      "101",
    );
    expect(container.querySelector("[data-speed]")).toHaveAttribute(
      "data-speed",
      "fast",
    );
  });

  it("does not fade when the same value is rendered again", () => {
    const { container, rerender } = render(<CrossFade value="101" />);

    rerender(<CrossFade value="101" />);

    expect(container.querySelector("[data-leaving]")).not.toBeInTheDocument();
  });
});

describe("DeltaText", () => {
  it("writes a change as text: an arrow, the number in its tone, the rest plain", () => {
    const { container } = render(
      <DeltaText delta={WEIGHT_DELTA}>this week</DeltaText>,
    );

    const figure = screen.getByText("0.8 kg");
    expect(figure).toHaveAttribute("data-direction", "positive");
    expect(figure).toHaveAttribute("data-trend", "down");
    expect(figure.querySelector("svg")).toBeInTheDocument();
    expect(screen.getByText("this week")).not.toHaveAttribute("data-direction");
    expect(container).toHaveTextContent("0.8 kg this week");
  });

  it("has a small size for the foot of a card", () => {
    const { container } = render(
      <DeltaText delta={WEIGHT_DELTA} size="sm">
        this week
      </DeltaText>,
    );

    expect(container.querySelector('[data-delta="text"]')).toHaveAttribute(
      "data-size",
      "sm",
    );
  });

  it("draws no arrow without a trend", () => {
    render(
      <DeltaText
        delta={{ direction: "neutral", trend: "flat", label: "Same" }}
      />,
    );

    expect(screen.getByText("Same").querySelector("svg")).toBeNull();
    expect(screen.getByText("Same")).toHaveAttribute(
      "data-direction",
      "neutral",
    );
  });
});

describe("ProgressBar on a plain surface", () => {
  it("splits its value into a figure and a plain rest, read together", () => {
    render(
      <ProgressBar
        label="Running this week"
        value="11.9"
        valueRest="of 20 km"
        fraction={0.595}
        detail="2 runs"
      />,
    );

    expect(screen.getByText("11.9")).toBeInTheDocument();
    expect(screen.getByText("of 20 km")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Running this week" }),
    ).toHaveAttribute("aria-valuetext", "11.9 of 20 km");
  });

  it("marks the figure, not the bar, when the value is negative", () => {
    render(
      <ProgressBar
        label="Alcohol this week"
        value="8"
        valueRest="of 7 max"
        valueTone="negative"
        fraction={8 / 7}
      />,
    );

    expect(screen.getByText("8").closest("[data-tone]")).toHaveAttribute(
      "data-tone",
      "negative",
    );
    expect(screen.getByRole("progressbar").firstElementChild).toHaveAttribute(
      "data-tone",
      "default",
    );
  });

  it("hatches the track of a figure that is missing", () => {
    render(
      <ProgressBar
        label="Gym"
        value="Not tracked yet"
        fraction={null}
        missing
      />,
    );

    expect(screen.getByRole("progressbar", { name: "Gym" })).toHaveAttribute(
      "data-state",
      "missing",
    );
    expect(
      screen.getByText("Not tracked yet").closest("[data-state]"),
    ).toHaveAttribute("data-state", "missing");
  });

  it("keeps a measured track by default", () => {
    render(<ProgressTrack fraction={0.5} valueText="half" label="Half" />);

    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "data-state",
      "measured",
    );
  });

  it("carries its place in the entrance of the page", () => {
    const { container } = render(
      <ProgressBar
        label="Social"
        value="250"
        fraction={0.8}
        entranceOrder={2}
      />,
    );

    expect(
      (container.firstElementChild as HTMLElement).style.getPropertyValue(
        "--entrance-order",
      ),
    ).toBe("2");
  });

  it("cross-fades its figure when it changes", () => {
    const { container, rerender } = render(
      <ProgressBar label="Alcohol this week" value="3" fraction={3 / 7} />,
    );

    rerender(
      <ProgressBar label="Alcohol this week" value="4" fraction={4 / 7} />,
    );

    expect(container.querySelector("[data-leaving]")).toHaveAttribute(
      "data-leaving",
      "3",
    );
  });
});

describe("the cards on a plain surface", () => {
  it("writes the delta of a KPI as text, without a badge, and adds a note", () => {
    const { container } = render(
      <KpiCard
        label="Alcohol this week"
        marker="drinks"
        value="3"
        unit="drinks"
        delta={{ direction: "negative", trend: "up", label: "3 more" }}
        comparison="than last week"
        note="4 of 5 alcohol-free days"
        surface="plain"
      />,
    );

    const card = container.querySelector("article");
    expect(card).toHaveAttribute("data-surface", "plain");
    expect(screen.getByText("3 more")).toHaveAttribute(
      "data-direction",
      "negative",
    );
    expect(screen.getByText("than last week")).toBeInTheDocument();
    expect(screen.getByText("4 of 5 alcohol-free days")).toBeInTheDocument();
    expect(container.querySelector('[data-delta="badge"]')).toBeNull();
    expect(container.querySelector('[data-delta="text"]')).not.toBeNull();
  });

  it("keeps a KPI card a card with its badge by default", () => {
    const { container } = render(
      <KpiCard label="Weight" value="101" unit="kg" delta={WEIGHT_DELTA} />,
    );

    expect(container.querySelector("article")).toHaveAttribute(
      "data-surface",
      "card",
    );
    expect(screen.getByText("0.8 kg")).toHaveAttribute("data-delta", "badge");
  });

  it("cross-fades the figure of a KPI when the day changes", () => {
    const { container, rerender } = render(
      <KpiCard label="Weight" value="101" unit="kg" surface="plain" />,
    );

    rerender(
      <KpiCard label="Weight" value="100.4" unit="kg" surface="plain" />,
    );

    expect(container.querySelector("[data-leaving]")).toHaveAttribute(
      "data-leaving",
      "101",
    );
    expect(screen.getByText("100.4")).toBeInTheDocument();
  });

  it("writes the delta of the score as text and orders its bars for the entrance", () => {
    const { container } = render(
      <HeroCard
        label="Evolution score"
        value="617"
        unit="/ 1000"
        delta={{ direction: "positive", trend: "up", label: "+93" }}
        comparison="over the last 30 days of habits"
        bars={[
          { label: "Health", value: "367", valueRest: "/ 400", fraction: 0.9 },
          {
            label: "Gym",
            value: "Not tracked yet",
            fraction: null,
            missing: true,
          },
          { label: "Social", value: "250", valueRest: "/ 300", fraction: 0.8 },
        ]}
        surface="plain"
      />,
    );

    expect(container.querySelector("article")).toHaveAttribute(
      "data-surface",
      "plain",
    );
    expect(screen.getByText("+93")).toHaveAttribute(
      "data-direction",
      "positive",
    );
    expect(
      screen.getByText("over the last 30 days of habits"),
    ).toBeInTheDocument();
    const groups = [
      ...container.querySelectorAll<HTMLElement>("[data-layout]"),
    ];
    expect(
      groups.map((group) => group.style.getPropertyValue("--entrance-order")),
    ).toEqual(["0", "1", "2"]);
    expect(screen.getByRole("progressbar", { name: "Gym" })).toHaveAttribute(
      "data-state",
      "missing",
    );
  });

  it("splits what remains of a milestone from its estimate", () => {
    render(
      <MilestoneCard
        label="Next milestone"
        milestone={{
          marker: "body",
          title: "Under 100 kg",
          fraction: 0.9,
          valueText: "1 kg to go",
          detail: "1 kg to go · about 2 weeks at your pace",
          remaining: {
            figure: "1 kg",
            text: "to go",
            estimate: "about 2 weeks at your pace",
          },
        }}
        highlightsLabel="Records"
        highlights={[
          {
            key: "longest-run",
            marker: "activity",
            title: "Longest run",
            value: "10 km",
            detail: "Sun 8 Nov",
          },
        ]}
        empty="Nothing yet"
        surface="plain"
      />,
    );

    expect(screen.getByText("1 kg")).toBeInTheDocument();
    expect(screen.getByText("about 2 weeks at your pace")).toBeInTheDocument();
    expect(
      screen.queryByText("1 kg to go · about 2 weeks at your pace"),
    ).not.toBeInTheDocument();
    const records = within(screen.getByRole("list", { name: "Records" }));
    expect(records.getByText("10 km")).toBeInTheDocument();
    expect(records.getByText("Sun 8 Nov")).toBeInTheDocument();
  });

  it("keeps the one-line detail of a milestone on a card", () => {
    render(
      <MilestoneCard
        label="Next milestone"
        milestone={{
          title: "Under 100 kg",
          fraction: 0.9,
          valueText: "1 kg to go",
          detail: "1 kg to go · about 2 weeks at your pace",
          remaining: { figure: "1 kg", text: "to go" },
        }}
        highlightsLabel="Records"
        highlights={[]}
        empty="Nothing yet"
      />,
    );

    expect(
      screen.getByText("1 kg to go · about 2 weeks at your pace"),
    ).toBeInTheDocument();
  });
});

describe("HighlightList", () => {
  it("sets the value of a record apart from its name", () => {
    render(
      <HighlightList
        label="Records"
        items={[
          { key: "streak", title: "Longest logging streak", value: "39 days" },
        ]}
      />,
    );

    expect(screen.getByText("39 days")).toBeInTheDocument();
    expect(screen.getByRole("listitem")).toHaveTextContent(
      "Longest logging streak 39 days",
    );
  });
});

describe("TrendChart", () => {
  it("takes a tall size and draws its line over a unit length", () => {
    const { container } = render(
      <TrendChart
        summary="Score over three weeks"
        size="tall"
        points={[
          { date: new Date(2026, 9, 30), value: 540 },
          { date: new Date(2026, 10, 6), value: 590 },
          { date: new Date(2026, 10, 13), value: 617 },
        ]}
      />,
    );

    expect(
      screen.getByRole("img", { name: "Score over three weeks" }),
    ).toHaveAttribute("data-size", "tall");
    expect(container.querySelector('[data-part="line"]')).toHaveAttribute(
      "pathLength",
      "1",
    );
  });
});
