import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { areaNames } from "../style";
import { EntryCard } from "./EntryCard/EntryCard";
import type { DeltaDirection } from "./DeltaBadge/DeltaBadge";
import { HeroCard } from "./HeroCard/HeroCard";
import { HighlightList } from "./HighlightList/HighlightList";
import { KpiCard } from "./KpiCard/KpiCard";
import { MilestoneCard } from "./MilestoneCard/MilestoneCard";

describe("EntryCard", () => {
  it.each(areaNames)("carries the %s area with its square", (area) => {
    render(<EntryCard area={area} title="Weight" secondary="78.4 kg" />);
    const card = screen.getByRole("article");
    expect(card).toHaveAttribute("data-area", area);
    const marker = card.querySelector(`span[data-area="${area}"]`);
    expect(marker).not.toBeNull();
    expect(card.querySelector("svg")).toBeNull();
  });

  it("shows its title and secondary line without a link", () => {
    render(<EntryCard area="body" title="Weight" secondary="78.4 kg" />);
    expect(screen.getByRole("heading", { name: "Weight" })).toBeInTheDocument();
    expect(screen.getByText("78.4 kg")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows its optional link", () => {
    render(
      <EntryCard
        area="sleep"
        title="Night sleep"
        secondary="23:10–06:52"
        link={{ label: "See details", href: "/sleep" }}
      />,
    );
    expect(screen.getByRole("link", { name: "See details" })).toHaveAttribute(
      "href",
      "/sleep",
    );
  });
  it("shows several lines", () => {
    render(
      <EntryCard
        area="drinks"
        title="Drinks"
        lines={["Water 1.5 L", "Coffee 2 cups"]}
      />,
    );
    const card = screen.getByRole("article");
    expect(card).toHaveAttribute("data-state", "filled");
    expect(within(card).getByText("Water 1.5 L")).toBeInTheDocument();
    expect(within(card).getByText("Coffee 2 cups")).toBeInTheDocument();
  });

  it("shows its empty message instead of its values", () => {
    render(
      <EntryCard
        area="body"
        title="Body"
        secondary="82.45 kg"
        empty="Not logged"
      />,
    );
    const card = screen.getByRole("article");
    expect(card).toHaveAttribute("data-state", "empty");
    expect(within(card).getByText("Not logged")).toBeInTheDocument();
    expect(within(card).queryByText("82.45 kg")).not.toBeInTheDocument();
    expect(card.querySelector('span[data-area="body"]')).not.toBeNull();
  });

  it("can be neutral, with a grey square", () => {
    render(<EntryCard title="Mood and energy" secondary="Mood 4/5" />);
    const card = screen.getByRole("article");
    expect(card).toHaveAttribute("data-area", "neutral");
    expect(card.querySelector('span[data-area="neutral"]')).not.toBeNull();
  });

  it("opens from its title button", () => {
    const onOpen = vi.fn();
    render(
      <EntryCard
        area="body"
        title="Weight"
        secondary="82.45 kg"
        openLabel="Log body"
        onOpen={onOpen}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Log body" }));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});

describe("KpiCard", () => {
  it("marks its label with the square of its area", () => {
    render(<KpiCard label="Weight" marker="body" value="101" unit="kg" />);
    const heading = screen.getByRole("heading", { name: "Weight" });
    expect(heading.querySelector('[data-area="body"]')).not.toBeNull();
  });

  it("has no square without a marker", () => {
    render(<KpiCard label="Weight" value="101" />);
    const heading = screen.getByRole("heading", { name: "Weight" });
    expect(heading.querySelector("[data-area]")).toBeNull();
  });

  it("shows its label, number, unit and comparison", () => {
    render(
      <KpiCard
        label="Average sleep"
        value="7.6"
        unit="h"
        delta={{ direction: "positive", label: "+4%" }}
        comparison="vs last week"
      />,
    );
    const card = screen.getByRole("article");
    expect(
      within(card).getByRole("heading", { name: "Average sleep" }),
    ).toBeInTheDocument();
    expect(within(card).getByText("7.6")).toBeInTheDocument();
    expect(within(card).getByText("h")).toBeInTheDocument();
    expect(within(card).getByText("vs last week")).toBeInTheDocument();
  });

  it.each<[DeltaDirection, string]>([
    ["positive", "+4%"],
    ["negative", "−12%"],
    ["neutral", "0%"],
  ])("renders a %s delta badge", (direction, label) => {
    render(
      <KpiCard
        label="Daily steps"
        value="8,412"
        delta={{ direction, label }}
      />,
    );
    const badge = screen.getByText(label);
    expect(badge).toHaveAttribute("data-direction", direction);
    expect(badge.querySelector("svg")).not.toBeNull();
  });

  it("leaves out the unit and the comparison when they are not given", () => {
    render(
      <KpiCard
        label="Daily steps"
        value="8,412"
        delta={{ direction: "neutral", label: "0%" }}
      />,
    );
    expect(screen.getByRole("article")).toHaveTextContent(
      /^Daily steps8,4120%$/,
    );
  });

  it("can stand without a delta badge", () => {
    render(
      <KpiCard
        label="Streak"
        value="5"
        unit="days"
        comparison="Longest 12 days"
      />,
    );
    const card = screen.getByRole("article");
    expect(card.querySelector("[data-direction]")).toBeNull();
    expect(within(card).getByText("Longest 12 days")).toBeInTheDocument();
  });

  it("writes its delta as plain text in a bordered card when asked, without a badge", () => {
    const { container } = render(
      <KpiCard
        label="Alcohol this month"
        value="6"
        unit="drinks"
        delta={{ direction: "positive", trend: "down", label: "−5 drinks" }}
        deltaStyle="text"
        comparison="11 drinks by 13 Oct"
      />,
    );

    const card = screen.getByRole("article");
    expect(card).toHaveAttribute("data-surface", "card");
    expect(container.querySelector('[data-delta="badge"]')).toBeNull();
    expect(container.querySelector('[data-delta="text"]')).toHaveAttribute(
      "data-size",
      "sm",
    );
    expect(screen.getByText("−5 drinks")).toHaveAttribute(
      "data-direction",
      "positive",
    );
    expect(card).toHaveTextContent("−5 drinks 11 drinks by 13 Oct");
  });

  it("shows a second figure", () => {
    render(
      <KpiCard
        label="Mood · Energy"
        value="4"
        unit="mood"
        secondFigure={{ value: "2", unit: "energy" }}
      />,
    );
    expect(screen.getByRole("article")).toHaveTextContent(
      /^Mood · Energy4mood2energy$/,
    );
  });

  it("draws the arrow of its trend, whatever the badge color", () => {
    render(
      <KpiCard
        label="Weight"
        value="82.1"
        delta={{ direction: "positive", label: "−0.35 kg", trend: "down" }}
      />,
    );
    const badge = screen.getByText("−0.35 kg");
    expect(badge).toHaveAttribute("data-direction", "positive");
    expect(badge).toHaveAttribute("data-trend", "down");
    expect(badge.querySelector("svg")).not.toBeNull();
  });

  it("draws no arrow when its trend is none", () => {
    render(
      <KpiCard
        label="Alcohol this week"
        value="0"
        unit="drinks"
        delta={{
          direction: "positive",
          label: "Alcohol-free so far",
          trend: "none",
        }}
      />,
    );
    expect(
      screen.getByText("Alcohol-free so far").querySelector("svg"),
    ).toBeNull();
  });
});

describe("KpiCard without a figure", () => {
  it("shows its placeholder instead of the figures", () => {
    render(
      <KpiCard
        label="Mood · Energy"
        value="–"
        unit="mood"
        placeholder="Not logged"
      />,
    );
    const card = screen.getByRole("article");
    expect(within(card).getByText("Not logged")).toBeInTheDocument();
    expect(within(card).queryByText("mood")).toBeNull();
    expect(within(card).queryByText("–")).toBeNull();
  });
});

describe("HeroCard", () => {
  const BARS = [
    {
      label: "Weight journey",
      value: "31.1 %",
      fraction: 0.311,
      detail: "111.5 → 101.7 → 80 kg",
    },
    {
      label: "Running this week",
      value: "18.4 of 20 km",
      fraction: 0.92,
      detail: "3 runs",
    },
  ];

  it("shows its label, its large figure with a unit, and its change", () => {
    render(
      <HeroCard
        label="Weight journey"
        value="101.7"
        unit="kg"
        delta={{ direction: "positive", label: "−0.3 kg", trend: "down" }}
        comparison="since Thu 12 Nov"
        bars={BARS}
      />,
    );
    const card = screen.getByRole("article");
    expect(
      within(card).getByRole("heading", { level: 3, name: "Weight journey" }),
    ).toBeInTheDocument();
    expect(within(card).getByText("101.7")).toBeInTheDocument();
    expect(within(card).getByText("kg")).toBeInTheDocument();
    expect(within(card).getByText("−0.3 kg")).toHaveAttribute(
      "data-direction",
      "positive",
    );
    expect(within(card).getByText("since Thu 12 Nov")).toBeInTheDocument();
  });

  it("lays its progress bars out inline, each detail beside its label", () => {
    render(<HeroCard label="Weight journey" value="101.7" bars={BARS} />);
    const bars = screen.getAllByRole("progressbar");
    expect(bars).toHaveLength(2);
    expect(
      screen.getByRole("progressbar", { name: "Running this week" }),
    ).toHaveAttribute("aria-valuenow", "92");
    for (const bar of bars) {
      expect(bar.parentElement).toHaveAttribute("data-layout", "inline");
    }
    expect(screen.getByText("111.5 → 101.7 → 80 kg")).toBeInTheDocument();
  });

  it("shows a score out of its maximum with pillars that open their criteria", () => {
    render(
      <HeroCard
        label="Evolution score"
        value="436"
        unit="/ 1000"
        delta={{ direction: "negative", label: "−12", trend: "down" }}
        comparison="last 30 days of habits"
        bars={[
          {
            label: "Health",
            value: "236 / 400",
            fraction: 0.59,
            detail: "Sleep, alcohol, running, weight",
            breakdown: {
              title: "Health",
              rows: [{ label: "Sleep", value: "78 / 100" }],
            },
          },
          {
            label: "Gym",
            value: "0 / 100",
            fraction: null,
            detail: "Planned next",
            placeholder: "Not tracked yet",
          },
        ]}
      />,
    );
    const card = screen.getByRole("article");
    expect(within(card).getByText("436")).toBeInTheDocument();
    expect(within(card).getByText("/ 1000")).toBeInTheDocument();
    expect(within(card).getByText("−12")).toHaveAttribute(
      "data-direction",
      "negative",
    );
    expect(within(card).getAllByRole("progressbar")).toHaveLength(1);
    expect(within(card).getByText("Not tracked yet")).toBeInTheDocument();
    fireEvent.focus(within(card).getByRole("group", { name: "Health" }));
    expect(within(card).getByRole("tooltip")).toHaveTextContent(
      "Sleep78 / 100",
    );
  });

  it("shows its placeholder instead of the figure and holds its chart", () => {
    render(
      <HeroCard
        label="Weight journey"
        value="–"
        placeholder="No weight logged"
        bars={[]}
      >
        <svg data-testid="chart" />
      </HeroCard>,
    );
    expect(screen.getByText("No weight logged")).toBeInTheDocument();
    expect(screen.queryByText("–")).not.toBeInTheDocument();
    expect(screen.getByTestId("chart")).toBeInTheDocument();
  });
});

describe("HighlightList", () => {
  it("lists each highlight with its square, its title and its detail", () => {
    render(
      <HighlightList
        label="Records"
        items={[
          {
            key: "run",
            marker: "activity",
            title: "Longest run · 12.4 km",
            detail: "Sun 8 Nov",
          },
          { key: "streak", title: "Longest streak · 39 days" },
        ]}
      />,
    );
    const rows = within(
      screen.getByRole("list", { name: "Records" }),
    ).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Longest run · 12.4 kmSun 8 Nov");
    expect(rows[0]?.querySelector('[data-area="activity"]')).not.toBeNull();
    expect(rows[1]).toHaveTextContent("Longest streak · 39 days");
    expect(rows[1]?.querySelector('[data-area="neutral"]')).not.toBeNull();
  });

  it("keeps the value after the title unless asked for columns", () => {
    render(
      <HighlightList
        label="Records"
        items={[{ key: "weight", title: "Lowest weight", value: "100.4 kg" }]}
      />,
    );
    const list = screen.getByRole("list", { name: "Records" });

    expect(list).toHaveAttribute("data-layout", "inline");
    expect(within(list).getByText("Lowest weight").textContent).toBe(
      "Lowest weight 100.4 kg",
    );
  });

  it("puts the value then the date in their own columns, after the name", () => {
    render(
      <HighlightList
        label="Records"
        layout="columns"
        items={[
          {
            key: "weight",
            marker: "body",
            title: "Lowest weight",
            value: "100.4 kg",
            detail: "Wed 2 Dec",
          },
          { key: "streak", title: "Longest streak", detail: "Sun 8 Nov" },
        ]}
      />,
    );
    const list = screen.getByRole("list", { name: "Records" });
    const [first, second] = within(list).getAllByRole("listitem");

    expect(list).toHaveAttribute("data-layout", "columns");
    expect(
      [...(first?.children ?? [])].map((cell) => cell.textContent),
    ).toEqual(["", "Lowest weight", "100.4 kg", "Wed 2 Dec"]);
    expect(
      [...(second?.children ?? [])].map((cell) => cell.textContent),
    ).toEqual(["", "Longest streak", "", "Sun 8 Nov"]);
  });
});

describe("MilestoneCard", () => {
  const MILESTONE = {
    marker: "body",
    title: "Under 100 kg",
    fraction: 0.852,
    valueText: "1.7 kg to go",
    detail: "1.7 kg to go · about 3 weeks at your pace",
  } as const;
  const RECORDS = [
    { key: "run", title: "Longest run · 12.4 km", detail: "Sun 8 Nov" },
  ];

  it("shows the milestone with its progress, then the highlights", () => {
    render(
      <MilestoneCard
        label="Next milestone"
        milestone={MILESTONE}
        highlightsLabel="Records"
        highlights={RECORDS}
        empty="Nothing yet"
      />,
    );
    const card = screen.getByRole("article");
    expect(
      within(card).getByRole("heading", { level: 3, name: "Next milestone" }),
    ).toBeInTheDocument();
    const bar = within(card).getByRole("progressbar", {
      name: "Under 100 kg",
    });
    expect(bar).toHaveAttribute("aria-valuenow", "85");
    expect(bar).toHaveAttribute("aria-valuetext", "1.7 kg to go");
    expect(
      within(card).getByText("1.7 kg to go · about 3 weeks at your pace"),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("heading", { level: 3, name: "Records" }),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("list", { name: "Records" }),
    ).toBeInTheDocument();
    expect(within(card).queryByText("Nothing yet")).not.toBeInTheDocument();
  });

  it("leaves the milestone block out when there is no milestone", () => {
    render(
      <MilestoneCard
        label="Next milestone"
        highlightsLabel="Records"
        highlights={RECORDS}
        empty="Nothing yet"
      />,
    );
    expect(
      screen.queryByRole("heading", { name: "Next milestone" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Records" })).toBeInTheDocument();
  });

  it("leaves the highlights out when there are none", () => {
    render(
      <MilestoneCard
        label="Next milestone"
        milestone={MILESTONE}
        highlightsLabel="Records"
        highlights={[]}
        empty="Nothing yet"
      />,
    );
    expect(
      screen.queryByRole("heading", { name: "Records" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("says so when it has neither", () => {
    render(
      <MilestoneCard
        label="Next milestone"
        highlightsLabel="Records"
        highlights={[]}
        empty="Nothing yet"
      />,
    );
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
