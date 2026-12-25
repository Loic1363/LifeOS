import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { rulesOf, type CssRule } from "../../../../test/css-rules";
import comparedStyles from "./ComparedBars.module.css?raw";
import { ComparedBars } from "./ComparedBars";
import { CounterFigure } from "./CounterFigure";
import eveningStyles from "./EveningRanges.module.css?raw";
import {
  EVENING_AXIS,
  EveningRanges,
  axisHours,
  axisShareOf,
  type EveningRange,
} from "./EveningRanges";
import { KeyFigure, KeyFigures } from "./KeyFigure";
import listStyles from "./OutingList.module.css?raw";
import { OutingList } from "./OutingList";
import barsStyles from "./PeopleBars.module.css?raw";
import { PeopleBars } from "./PeopleBars";
import bubbleStyles from "./PeopleBubbles.module.css?raw";
import { PeopleBubbles, nameFits, type BubblePerson } from "./PeopleBubbles";
import avatarStyles from "./PersonAvatar.module.css?raw";
import { PointsMeter } from "./PointsMeter";
import quietStyles from "./QuietPeople.module.css?raw";
import { QuietPeople } from "./QuietPeople";
import { RoundedBars, barsThatFit, type RoundedBar } from "./RoundedBars";

const MOTION = "(prefers-reduced-motion: no-preference)";

const INFO = { label: "About", text: "Explained" };

function movingRules(css: string): readonly CssRule[] {
  return rulesOf(css).filter(({ body }) =>
    /(^|;)\s*(transition|animation)\b/.test(body),
  );
}

function person(id: number, name: string) {
  return { id, name };
}

const BUBBLES: readonly BubblePerson[] = [
  ["Romain", 4],
  ["Sarah", 3],
  ["Clara", 1],
].map(([name, outings], index) => ({
  person: person(index + 1, String(name)),
  outings: Number(outings),
  lead: String(name),
  valueText: `${String(name)} · ${String(outings)} outings`,
}));

describe("the motion of the Social charts", () => {
  it.each([
    ["bubbles", bubbleStyles],
    ["evening ranges", eveningStyles],
    ["compared bars", comparedStyles],
    ["latest outings", listStyles],
    ["people bars", barsStyles],
    ["quiet people", quietStyles],
    ["avatars", avatarStyles],
  ])("moves the %s only without reduced motion", (_, css) => {
    const moving = movingRules(css);
    expect(moving.length).toBeGreaterThan(0);
    for (const rule of moving) {
      expect(
        rule.media.some((each) => each.includes(MOTION)),
        rule.selector,
      ).toBe(true);
    }
  });
});

describe("PeopleBubbles", () => {
  it("draws one bubble a person, each with its words for the keyboard", () => {
    render(
      <PeopleBubbles
        title="Who you see most"
        summary="3 people"
        people={BUBBLES}
        info={INFO}
        emptyMessage="Nobody"
      />,
    );

    const bubbles = document.querySelectorAll('[data-part="bubble"]');
    expect(bubbles).toHaveLength(3);
    expect(bubbles[0]).toHaveAttribute("aria-label", "Romain · 4 outings");
    expect(bubbles[0]).toHaveAttribute("tabindex", "0");
  });

  it("dims the other bubbles and shows the box of the one pointed at", () => {
    render(
      <PeopleBubbles
        title="Who you see most"
        summary="3 people"
        people={BUBBLES}
        info={INFO}
        emptyMessage="Nobody"
      />,
    );

    const [, sarah] = document.querySelectorAll('[data-part="bubble"]');
    fireEvent.pointerEnter(sarah ?? document.body);

    expect(document.querySelector('[data-part="bubbles"]')).toHaveAttribute(
      "data-pointing",
      "true",
    );
    expect(sarah).toHaveAttribute("data-active", "true");
    expect(screen.getByText("Sarah · 3 outings")).toBeInTheDocument();
  });

  it("writes a name only when it fits in its bubble, the initial otherwise", () => {
    expect(nameFits("Sam", 40)).toBe(true);
    expect(nameFits("Bartholomew", 20)).toBe(false);
  });

  it("says so in one line without anybody", () => {
    render(
      <PeopleBubbles
        title="Who you see most"
        summary="Nobody"
        people={[]}
        info={INFO}
        emptyMessage="Nobody named in 30 days"
      />,
    );

    expect(screen.getByText("Nobody named in 30 days")).toBeInTheDocument();
  });
});

const RANGES: readonly EveningRange[] = [
  {
    key: "a",
    dateText: "Sat 19 Dec",
    from: 21 * 60,
    to: 25 * 60 + 30,
    late: true,
    lead: "Sat 19 Dec · Bar",
    valueText: "21:00 → 01:30",
  },
  {
    key: "b",
    dateText: "Fri 18 Dec",
    from: 12 * 60,
    to: 14 * 60,
    late: false,
    lead: "Fri 18 Dec · Lunch",
    valueText: "12:00 → 14:00",
  },
];

describe("EveningRanges", () => {
  it("places times on a 17:00 to 06:00 axis and clamps those outside it", () => {
    expect(axisShareOf(EVENING_AXIS.from)).toBe(0);
    expect(axisShareOf(EVENING_AXIS.to)).toBe(1);
    expect(axisShareOf(12 * 60)).toBe(0);
    expect(axisShareOf(32 * 60)).toBe(1);
    expect(axisShareOf(23 * 60 + 30)).toBeCloseTo(0.5);
  });

  it("labels every second hour, every fourth when narrow", () => {
    expect(axisHours(700)).toEqual([18, 20, 22, 24, 26, 28, 30]);
    expect(axisHours(200)).toEqual([18, 22, 26, 30]);
  });

  it("draws one row an outing, the late ones apart, with the box of the row pointed at", () => {
    render(
      <EveningRanges
        title="Evening by evening"
        summary="2 outings"
        ranges={RANGES}
        info={INFO}
        emptyMessage="No timed outing"
        hourLabel={(hour) => `${String(hour).padStart(2, "0")}:00`}
      />,
    );

    const rows = document.querySelectorAll('[data-part="evening-range"]');
    expect(rows).toHaveLength(2);
    expect(rows[0]?.querySelector("[data-late]")).toHaveAttribute(
      "data-late",
      "true",
    );
    fireEvent.pointerEnter(rows[1] ?? document.body);
    expect(screen.getByText("12:00 → 14:00")).toBeInTheDocument();
  });
});

describe("the bars of Social", () => {
  const weeks = (counts: readonly number[]): readonly RoundedBar[] =>
    counts.map((count, index) => ({
      key: String(index),
      title: `W${String(index)}`,
      value: count,
      mark: count >= 2 ? "social-four" : "social-two",
      valueLabel: String(count),
      label: `W${String(index)}`,
      strong: index === counts.length - 1,
      valueText: `${String(count)} outings`,
      progress: index === counts.length - 1,
    }));

  it("keeps the newest whole weeks that fit, at least the least asked", () => {
    expect(barsThatFit(40, 1200, 12)).toBe(40);
    expect(barsThatFit(40, 300, 12)).toBe(12);
    expect(barsThatFit(5, 300, 12)).toBe(5);
    expect(barsThatFit(14, 330, 10, 36)).toBe(10);
  });

  it("draws an empty week as an outline and the current week with a ring", () => {
    render(
      <RoundedBars
        title="Outings per week"
        summary="3 weeks"
        bars={weeks([2, 0, 1])}
        scaleTop={3}
        replayKey="a"
        emptyMessage="None"
        emptyAsStub
        info={INFO}
      />,
    );

    expect(document.querySelector('[data-part="empty-bar"]')).toHaveAttribute(
      "data-stub",
      "true",
    );
    const drawn = document.querySelectorAll('[data-part="rounded-bar"]');
    expect(drawn[0]).toHaveAttribute("data-progress", "false");
    expect(drawn[1]).toHaveAttribute("data-progress", "true");
    expect(screen.getByRole("button", { name: "About" })).toBeInTheDocument();
  });

  it("grows a person bar in the color of the person", () => {
    render(
      <PeopleBars
        title="Most seen"
        summary="2 people"
        people={[
          {
            person: person(3, "Clara"),
            value: 4,
            valueLabel: "4",
            valueText: "Clara · 4 outings",
          },
          {
            person: person(7, "Hugo"),
            value: 2,
            valueLabel: "2",
            valueText: "Hugo · 2 outings",
          },
        ]}
        emptyMessage="Nobody"
      />,
    );

    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveAttribute("aria-label", "Clara · 4 outings");
    expect(rows[1]?.querySelector('[data-person="seven"]')).not.toBeNull();
  });

  it("turns a bar of someone not seen for over 30 days to the warning", () => {
    render(
      <QuietPeople
        title="Not seen for a while"
        summary="2 people"
        info={INFO}
        emptyMessage="Everyone seen"
        people={[
          {
            person: person(1, "Romain"),
            daysText: "16 days ago",
            share: 0.27,
            long: false,
            valueText: "Romain",
          },
          {
            person: person(2, "Sarah"),
            daysText: "40 days ago",
            share: 0.67,
            long: true,
            valueText: "Sarah",
          },
        ]}
      />,
    );

    const fills = document.querySelectorAll("[data-long]");
    expect([...fills].map((fill) => fill.getAttribute("data-long"))).toEqual([
      "false",
      "true",
    ]);
  });

  it("says in one line that there are not enough nights, and keeps the counts in the i", () => {
    render(
      <ComparedBars
        title="Sleep after an outing"
        summary="Not enough"
        bars={[]}
        info={{ label: "About the nights", text: "3 nights after an outing" }}
        emptyMessage="Not enough nights yet"
      />,
    );

    expect(screen.getByText("Not enough nights yet")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "About the nights" }),
    ).toBeInTheDocument();
  });

  it("fills the meter of the pillar, never past its end", () => {
    render(<PointsMeter share={1.4} reading="300 of 300 points" />);

    const meter = screen.getByRole("img", { name: "300 of 300 points" });
    expect(meter.firstElementChild).toHaveStyle({ "--share": "1" });
  });
});

describe("the figures and the list of Social", () => {
  it("adds an i to a figure or a counter that has more to say", () => {
    render(
      <>
        <CounterFigure
          title="Average time home"
          slots={[{ value: "00:30", unit: "" }]}
          info={{ label: "About the average", text: "1 outing left out." }}
          lines={["Out for 4 h", "Latest return 03:00"]}
        />
        <KeyFigures>
          <KeyFigure
            label="Drinks on outing days"
            value="3.1"
            info={{ label: "About the drinks", text: "8 days with an outing" }}
          />
        </KeyFigures>
      </>,
    );

    expect(
      screen.getByRole("button", { name: "About the average" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "About the drinks" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Latest return 03:00")).toBeInTheDocument();
  });

  it("lists the latest outings with at most the avatars asked, then the others counted", () => {
    render(
      <OutingList
        title="Latest outings"
        emptyMessage="No outing yet"
        mostAvatars={2}
        othersLabel={(count) => `${String(count)} more`}
        outings={[
          {
            key: "a",
            dateText: "Sat 19 Dec",
            description: "Bar",
            people: [person(1, "A"), person(2, "B"), person(3, "C")],
            peopleText: "A, B and C",
          },
        ]}
      />,
    );

    const faces = screen.getByRole("list", { name: "A, B and C" });
    expect(within(faces).getAllByRole("listitem")).toHaveLength(3);
    expect(within(faces).getByLabelText("1 more")).toHaveTextContent("+1");
  });
});
