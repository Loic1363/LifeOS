import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { labelsFit, shareOf, slotCenters, slotWidth } from "./column-slots";
import { DayStrip, shownDays, type StripDay } from "./DayStrip";
import {
  clockScaleOf,
  hourOfDay,
  placeOf,
  stageSharesOf,
  type NightBar,
} from "./night-clock";
import { isCrossedByLimit, limitSideOf } from "./limit-place";
import { hoursWithRoom, NightBars } from "./NightBars";
import { PillSentence } from "./PillSentence";
import { ProgressRing } from "./ProgressRing";
import { FactList } from "./StudioBlock";
import { ThinColumns, type ThinColumn } from "./ThinColumns";
import { TrackColumns, type TrackColumn } from "./TrackColumns";

const partsNamed = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
];

const shareIn = (element: HTMLElement | undefined): string =>
  element?.style.getPropertyValue("--share") ?? "";

describe("the slots of the columns", () => {
  it("share the width, with a gap between two", () => {
    expect(slotCenters(3, 110, 10)).toEqual([15, 55, 95]);
    expect(slotWidth(3, 110, 10)).toBe(30);
    expect(shareOf(3, 4)).toBe(0.75);
    expect(shareOf(9, 4)).toBe(1);
    expect(shareOf(3, 0)).toBe(0);
    expect(labelsFit(["1,505", "0"], 35, 7)).toBe(true);
    expect(labelsFit(["1,505", "0"], 34, 7)).toBe(false);
  });
});

describe("the limit line of the columns", () => {
  it("crosses the number of a column that ends just under it", () => {
    expect(isCrossedByLimit(4, 7, 34)).toBe(true);
    expect(isCrossedByLimit(7, 7, 34)).toBe(false);
    expect(isCrossedByLimit(33, 7, 34)).toBe(false);
    expect(isCrossedByLimit(3, 7, 8)).toBe(false);
    expect(isCrossedByLimit(4, undefined, 34)).toBe(false);
  });

  it("is named over the first column, or over the last when the first has no room", () => {
    expect(limitSideOf([3, 4, 0], 7, 8)).toBe("start");
    expect(limitSideOf([3, 34, 33], 7, 34)).toBe("end");
    expect(limitSideOf([3, 34, 5], 7, 34)).toBe("start");
    expect(limitSideOf([], 7, 34)).toBe("start");
  });
});

const WEEKS: readonly TrackColumn[] = [
  ["W44", 8, undefined],
  ["W45", 5, "highlighted"],
  ["W46", 1, "in-progress"],
].map(([key, value, state]) => ({
  key: String(key),
  label: String(key),
  shortLabel: String(key).slice(1),
  title: `${String(key)} · days`,
  value: Number(value),
  valueLabel: String(value),
  valueText: `${String(value)} drinks`,
  state: state as TrackColumn["state"],
}));

describe("TrackColumns", () => {
  const chart = (columns = WEEKS) => (
    <TrackColumns
      title="Drinks per week"
      summary="A summary."
      columns={columns}
      limit={{ value: 4, label: "Limit 4" }}
      insight={{
        tone: "good",
        parts: [
          { text: "5", figure: true },
          { text: " last week", figure: false },
        ],
      }}
      markedKey="W45"
      inProgressLabel="in progress"
      emptyMessage="Not enough weeks yet"
    />
  );

  it("draws one column a week on a track, one highlighted, the current one named as in progress", () => {
    render(chart());
    const columns = partsNamed("column");

    expect(columns.map((column) => column.dataset["state"])).toEqual([
      "plain",
      "highlighted",
      "in-progress",
    ]);
    expect(columns.map(shareIn)).toEqual(["1", "0.625", "0.125"]);
    expect(shareIn(partsNamed("limit")[0])).toBe("0.5");
    expect(partsNamed("limit")[0]?.dataset["side"]).toBe("start");
    expect(columns[2]).toHaveTextContent("1W46in progress");
    expect(columns[1]).not.toHaveTextContent("in progress");
    expect(columns[1]).toContainElement(
      partsNamed("insight-marker")[0] ?? null,
    );
    expect(screen.getByText("Limit 4")).toBeInTheDocument();
    expect(partsNamed("insight")[0]).toHaveTextContent("5 last week");
  });

  it("says itself in a summary and reads week by week with the keyboard", () => {
    render(chart());
    const reader = screen.getByRole("slider", {
      name: "Drinks per week, bar by bar",
    });

    expect(reader).toHaveAccessibleDescription("A summary.");
    expect(reader).toHaveAttribute("aria-valuetext", "W46 · days: 1 drinks");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute("aria-valuetext", "W45 · days: 5 drinks");
    expect(partsNamed("column")[1]?.dataset["active"]).toBe("true");
    fireEvent.blur(reader);
    expect(partsNamed("column")[1]?.dataset["active"]).toBe("false");
  });

  it("shortens its labels on the phone and says when there is too little to draw", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    const { rerender } = render(chart());
    expect(partsNamed("column")[0]).toHaveTextContent(/44$/);
    expect(partsNamed("column")[0]).not.toHaveTextContent("W44");

    rerender(chart(WEEKS.slice(0, 1)));
    expect(screen.getByText("Not enough weeks yet")).toBeVisible();
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("keeps the value of the highlighted column alone when the values do not all fit", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(40);
    render(chart(WEEKS.map((week) => ({ ...week, valueLabel: "1,505" }))));

    expect(screen.getAllByText("1,505")).toHaveLength(1);
    expect(partsNamed("column")[1]).toHaveTextContent("1,505");
    vi.restoreAllMocks();
  });
});

describe("ThinColumns", () => {
  const days: readonly ThinColumn[] = [2, null, 4].map((value, index) => ({
    key: `day-${String(index)}`,
    title: `Day ${String(index)}`,
    value,
    valueText: value === null ? "Nothing" : `${String(value)} L`,
    highlighted: index === 2,
  }));

  it("draws thin columns with one in coral, and no column for a missing day", () => {
    render(
      <ThinColumns
        title="Water"
        summary="A summary."
        columns={days}
        firstLabel="1 Nov"
        lastLabel="3 Nov"
        emptyMessage="Not enough days yet"
      />,
    );
    const columns = partsNamed("thin-column");

    expect(columns.map(shareIn)).toEqual(["0.5", "0", "1"]);
    expect(columns.map((column) => column.dataset["highlighted"])).toEqual([
      "false",
      "false",
      "true",
    ]);
    expect(columns.map((column) => column.childElementCount)).toEqual([
      1, 0, 1,
    ]);
    expect(screen.getByText("1 Nov")).toBeInTheDocument();
    const reader = screen.getByRole("slider");
    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute("aria-valuetext", "Day 1: Nothing");
  });

  it("leaves out the ends of the period when it is not given any", () => {
    const { container } = render(
      <ThinColumns
        title="Water"
        summary="A summary."
        columns={days}
        emptyMessage="Not enough days yet"
      />,
    );

    expect(partsNamed("thin-column")).toHaveLength(3);
    expect(container.querySelectorAll("p")).toHaveLength(1);
  });

  it("measures against the highest value it is given", () => {
    render(
      <ThinColumns
        title="Score"
        summary="A summary."
        columns={days}
        highest={100}
        firstLabel=""
        lastLabel=""
        emptyMessage=""
      />,
    );

    expect(shareIn(partsNamed("thin-column")[2])).toBe("0.04");
  });
});

const NIGHT: NightBar = {
  key: "2026-11-18",
  name: "Last night",
  title: "Wed 18 Nov",
  score: "83",
  asleep: "7 h 20 min",
  span: { from: -75, to: 379 },
  withoutSpan: "Times not recorded",
  stages: [
    { stage: "deep", seconds: 3600 },
    { stage: "light", seconds: 10_800 },
  ],
  valueText: "7 h 20 min · score 83",
  current: true,
};

describe("the clock of the nights", () => {
  it("covers every night in whole hours, with a label every few hours", () => {
    const scale = clockScaleOf([NIGHT], 600, 60);

    expect([scale.from, scale.to]).toEqual([-120, 420]);
    expect(scale.hours.map(hourOfDay)).toEqual([22, 0, 2, 4, 6]);
    expect(clockScaleOf([NIGHT], 150, 60).hours.map(hourOfDay)).toEqual([0, 6]);
    expect(placeOf(150, scale)).toBe(0.5);
  });

  it("widens for an unusual night, and shows a usual night when no time is known", () => {
    expect(
      clockScaleOf([NIGHT, { span: { from: 200, to: 790 } }], 600, 60).to,
    ).toBe(840);
    const unknown = clockScaleOf([{ span: null }], 600, 60);
    expect([unknown.from, unknown.to]).toEqual([-120, 480]);
  });

  it("drops the labels that would leave the scale", () => {
    const scale = clockScaleOf([NIGHT], 600, 60);

    expect(hoursWithRoom(scale, 600)).toEqual([0, 2, 4, 6]);
    expect(hoursWithRoom(scale, 0)).toEqual([-2, 0, 2, 4, 6]);
  });

  it("shares the length of a bar between the stages that have minutes", () => {
    expect(
      stageSharesOf([...NIGHT.stages, { stage: "awake", seconds: 0 }]),
    ).toEqual([
      { stage: "deep", share: 0.25 },
      { stage: "light", share: 0.75 },
    ]);
    expect(stageSharesOf([])).toEqual([]);
  });
});

describe("NightBars", () => {
  it("draws each night from bedtime to wake-up, says what is missing and reads night by night", () => {
    render(
      <NightBars
        title="Night by night"
        summary="A summary."
        nights={[
          NIGHT,
          { ...NIGHT, key: "b", title: "Tue 17 Nov", stages: [] },
          { ...NIGHT, key: "c", title: "Mon 16 Nov", span: null },
        ]}
        words={{
          night: "Night",
          score: "Score",
          highestScore: "of 100",
          asleep: "Asleep",
        }}
        legend={{
          label: "Sleep stages",
          stages: [{ stage: "deep", label: "Deep" }],
        }}
        stagesNote="The order of the stages is not recorded."
        markedKey="b"
      />,
    );
    const bars = partsNamed("night-bar");

    expect(bars).toHaveLength(2);
    expect(bars[0]?.style.getPropertyValue("--from")).toMatch(/^8\.33/);
    expect(partsNamed("night-stage")).toHaveLength(2);
    expect(partsNamed("night")[2]).toHaveTextContent("Times not recorded");
    expect(partsNamed("night")[1]).toContainElement(
      partsNamed("insight-marker")[0] ?? null,
    );
    expect(screen.getByRole("list", { name: "Sleep stages" })).toBeVisible();

    const reader = screen.getByRole("slider", {
      name: "Night by night, day by day",
    });
    expect(reader).toHaveAttribute("aria-orientation", "vertical");
    expect(reader).toHaveAccessibleDescription(
      "A summary. The order of the stages is not recorded.",
    );
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Wed 18 Nov: 7 h 20 min · score 83",
    );
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "ArrowDown" });
    expect(reader.getAttribute("aria-valuetext")).toMatch(/^Tue 17 Nov/);
    fireEvent.keyDown(reader, { key: "End" });
    expect(reader.getAttribute("aria-valuetext")).toMatch(/^Mon 16 Nov/);
    fireEvent.keyDown(reader, { key: "Home" });
    expect(reader).toHaveAttribute("aria-valuenow", "1");
    expect(partsNamed("night-tooltip")[0]).toHaveTextContent(
      "score 83The order of the stages is not recorded.",
    );
    fireEvent.keyDown(reader, { key: "ArrowDown" });
    expect(partsNamed("night-tooltip")[0]).not.toHaveTextContent(
      "The order of the stages",
    );
    fireEvent.pointerMove(reader, { clientY: 50 });
    expect(reader).toHaveAttribute("aria-valuenow", "2");
    vi.spyOn(reader, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 600, 240),
    );
    fireEvent.pointerMove(reader, { clientY: 50 });
    expect(reader).toHaveAttribute("aria-valuenow", "1");
    expect(partsNamed("night-tooltip")[0]?.dataset["side"]).toBe("below");
    expect(partsNamed("night-tooltip")[0]?.style.top).toBe("80px");
    fireEvent.pointerMove(reader, { clientY: 170 });
    expect(reader).toHaveAttribute("aria-valuenow", "3");
    expect(partsNamed("night-tooltip")[0]?.dataset["side"]).toBe("above");
    expect(partsNamed("night-tooltip")[0]?.style.top).toBe("160px");
    expect(partsNamed("night-tooltip")[0]).toHaveTextContent(
      "Mon 16 Nov7 h 20 min · score 83",
    );
    fireEvent.pointerLeave(reader);
    expect(partsNamed("night")[1]?.dataset["active"]).toBe("false");
  });
});

describe("ProgressRing", () => {
  it("draws its share and says its value", () => {
    render(
      <ProgressRing
        fraction={0.25}
        value="8 d"
        detail="19 h"
        reading="8 days"
      />,
    );

    expect(screen.getByRole("img", { name: "8 days" })).toHaveTextContent(
      "8 d19 h",
    );
    expect(partsNamed("ring-value")[0]).toHaveAttribute(
      "stroke-dashoffset",
      "75",
    );
  });
});

describe("PillSentence", () => {
  it("reads as one sentence and keeps the mark that closes a pill beside it", () => {
    render(
      <PillSentence
        sentence={[
          "You slept ",
          { pill: "7 h", tone: "coral", sign: "night" },
          ", and scored ",
          { pill: "83 of 100", tone: "green" },
          ".",
        ]}
      />,
    );
    const sentence = partsNamed("sentence")[0];

    expect(sentence?.textContent).toBe("You slept 7 h, and scored 83 of 100.");
    expect(screen.getByText("83 of 100").parentElement?.textContent).toBe(
      "83 of 100.",
    );
  });
});

describe("DayStrip", () => {
  const days: readonly StripDay[] = Array.from({ length: 14 }, (_, index) => ({
    key: String(index),
    weekday: "Mon",
    number: String(index + 1),
    mark:
      index === 0
        ? { kind: "dots", count: 9 }
        : index === 1
          ? { kind: "dash" }
          : index === 2
            ? { kind: "text", text: "83" }
            : { kind: "none" },
    reading: `Day ${String(index + 1)}`,
  }));

  it("marks the days, at most five dots, and chooses one", () => {
    const onChoose = vi.fn();
    render(
      <DayStrip label="Choose" days={days} chosen="13" onChoose={onChoose} />,
    );

    expect(screen.getAllByRole("button")).toHaveLength(14);
    expect(partsNamed("dot")).toHaveLength(5);
    expect(partsNamed("dash")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Day 3" })).toHaveTextContent(
      "Mon383",
    );
    expect(screen.getByRole("button", { pressed: true })).toHaveAccessibleName(
      "Day 14",
    );
    fireEvent.click(screen.getByRole("button", { name: "Day 2" }));
    expect(onChoose).toHaveBeenCalledWith("1");
  });

  it("shows seven days on the phone, the chosen one always among them", () => {
    expect(shownDays(days, "13", 7).map(({ key }) => key)).toEqual([
      "7",
      "8",
      "9",
      "10",
      "11",
      "12",
      "13",
    ]);
    expect(shownDays(days, "2", 7)[0]?.key).toBe("2");
    expect(shownDays(days, "lost", 7)[0]?.key).toBe("7");

    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    render(
      <DayStrip label="Choose" days={days} chosen="13" onChoose={vi.fn()} />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(7);
  });
});

describe("FactList", () => {
  it("pairs each label with its value, its note and a second value", () => {
    render(
      <FactList
        facts={[
          {
            key: "deep",
            label: "Deep",
            value: "1 h 17",
            note: "note",
            second: "1 h 18",
            stage: "deep",
          },
        ]}
      />,
    );

    expect(screen.getByRole("term")).toHaveTextContent("Deep");
    expect(
      screen.getAllByRole("definition").map((each) => each.textContent),
    ).toEqual(["1 h 17note", "1 h 18"]);
  });
});
