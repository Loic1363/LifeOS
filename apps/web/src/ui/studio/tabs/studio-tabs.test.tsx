import { MoonIcon } from "@solar-icons/react/linear/moon";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StudioButton } from "../StudioButton";
import { FigureChips, MOST_CHIPS } from "./FigureChips";
import { KeyFigure, KeyFigures } from "./KeyFigure";
import { MiniColumns } from "./MiniColumns";
import { SquareBar } from "./SquareBar";
import { SquareColumns, type SquareColumn } from "./SquareColumns";
import { BoardRow, StudioBoard } from "./StudioBoard";
import { StudioTabs, type StudioTab } from "./StudioTabs";

const partsNamed = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
];

const TABS: readonly StudioTab[] = ["one", "two", "three"].map(
  (key, index) => ({
    key,
    label: key,
    href: `/x?view=${key}`,
    glyph: MoonIcon,
    value: String(index),
    unit: "today",
    accent: index === 0 ? "coral" : "slate",
    chart: (
      <MiniColumns
        tone="amount"
        columns={[{ key: "day", lit: index, current: true }]}
      />
    ),
  }),
);

function renderTabs(current = "one") {
  const onOpen = vi.fn();
  render(
    <StudioTabs
      title="Area"
      subtitle="Today"
      label="Area sections"
      tabs={TABS}
      current={current}
      onOpen={onOpen}
    >
      {(span) => <p>span {span}</p>}
    </StudioTabs>,
  );
  return onOpen;
}

const tab = (name: RegExp): HTMLElement => screen.getByRole("tab", { name });

describe("StudioTabs", () => {
  it("is a list of tabs with their name and their value, over the panel of the open one", () => {
    renderTabs("two");
    const list = screen.getByRole("tablist", { name: "Area sections" });

    expect(
      within(list)
        .getAllByRole("tab")
        .map((each) => [
          each.textContent,
          each.getAttribute("aria-selected"),
          each.tabIndex,
          each.getAttribute("href"),
        ]),
    ).toEqual([
      ["one 0 today", "false", -1, "/x?view=one"],
      ["two 1 today", "true", 0, "/x?view=two"],
      ["three 2 today", "false", -1, "/x?view=three"],
    ]);
    const panel = screen.getByRole("tabpanel", { name: "two 1 today" });
    expect(panel).toHaveTextContent("span wide");
    expect(tab(/^two/)).toHaveAttribute("aria-controls", panel.id);
    expect(partsNamed("mini-columns")).toHaveLength(3);
    expect(
      within(list)
        .getAllByRole("tab")
        .map((each) => each.dataset["accent"]),
    ).toEqual(["coral", "slate", "slate"]);
  });

  it("moves the focus with the arrows, Home and End without opening anything", () => {
    const onOpen = renderTabs();
    const press = (key: string): void => {
      fireEvent.keyDown(document.activeElement ?? document.body, { key });
    };

    tab(/^one/).focus();
    press("ArrowRight");
    expect(tab(/^two/)).toHaveFocus();
    press("End");
    expect(tab(/^three/)).toHaveFocus();
    press("ArrowRight");
    expect(tab(/^one/)).toHaveFocus();
    press("ArrowLeft");
    expect(tab(/^three/)).toHaveFocus();
    press("Home");
    expect(tab(/^one/)).toHaveFocus();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("opens a tab on a click, on Space and on Enter, and leaves a click with a modifier to the browser", () => {
    const onOpen = renderTabs();

    fireEvent.click(tab(/^two/));
    expect(onOpen).toHaveBeenLastCalledWith("two");
    fireEvent.keyDown(tab(/^three/), { key: " " });
    expect(onOpen).toHaveBeenLastCalledWith("three");
    fireEvent.click(tab(/^two/), { ctrlKey: true });
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(tab(/^two/).tagName).toBe("A");
  });
});

const COLUMNS: readonly SquareColumn[] = [
  ["W1", 5, "met"],
  ["W2", 2.5, "free"],
  ["W3", 1, "stretch"],
].map(([key, value, mark], index) => ({
  key: String(key),
  label: String(key),
  shortLabel: String(key).slice(1),
  title: `${String(key)} title`,
  value: Number(value),
  valueLabel: String(value),
  valueText: `${String(value)} units`,
  mark: mark as SquareColumn["mark"],
  state: index === 2 ? "in-progress" : undefined,
}));

const squares = (columns = COLUMNS, names: "columns" | "ends" = "columns") => (
  <SquareColumns
    title="Units per week"
    summary="A summary."
    lines={["One square is one unit."]}
    columns={columns}
    step={1}
    rows={7}
    target={5}
    names={names}
    markedKey="W1"
    inProgressLabel="in progress"
    emptyMessage="Not enough weeks yet"
  />
);

describe("SquareColumns", () => {
  it("fills one square a unit, the last one in part, with a line at the target", () => {
    render(squares());
    const columns = partsNamed("square-column");

    expect(
      columns.map((column) =>
        [
          ...column.querySelectorAll<HTMLElement>(
            '[data-part="filled-square"]',
          ),
        ].map((square) => square.style.getPropertyValue("--share")),
      ),
    ).toEqual([["1", "1", "1", "1", "1"], ["1", "1", "0.5"], ["1"]]);
    expect(columns.map((column) => column.textContent)).toEqual([
      "5W1",
      "2.5W2",
      "1W3in progress",
    ]);
    expect(
      partsNamed("target-line")[0]?.style.getPropertyValue("--above"),
    ).toBe("2");
    expect(columns[0]).toContainElement(
      partsNamed("insight-marker")[0] ?? null,
    );
    expect(partsNamed("chart-line")[0]).toHaveTextContent(
      "One square is one unit.",
    );
  });

  it("reads column by column with the keyboard, and shows the box of one", () => {
    render(squares(COLUMNS, "ends"));
    const reader = screen.getByRole("slider");

    expect(reader).toHaveAccessibleDescription("A summary.");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute("aria-valuetext", "W2 title: 2.5 units");
    expect(screen.getByText("2.5 units")).toBeInTheDocument();
    expect(partsNamed("square-column")[0]).toHaveTextContent("");
  });

  it("sets its chips beside the title and the detail of a column in its box", () => {
    render(
      <SquareColumns
        title="Units per week"
        summary="A summary."
        chips={[{ text: "Avg 3 · 2 wk", tone: "neutral" }]}
        columns={COLUMNS.map((column) =>
          column.key === "W2"
            ? { ...column, detail: "Over the limit" }
            : column,
        )}
        step={1}
        rows={7}
        names="columns"
        inProgressLabel="in progress"
        emptyMessage="Not enough weeks yet"
      />,
    );
    const reader = screen.getByRole("slider");

    expect(
      screen.getByRole("heading", { name: "Units per week" }).parentElement,
    ).toHaveTextContent("Units per weekAvg 3 · 2 wk");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "W2 title: 2.5 units · Over the limit",
    );
    expect(screen.getByText("Over the limit")).toBeInTheDocument();
  });

  it("says when there is too little to draw", () => {
    render(squares(COLUMNS.slice(0, 1)));

    expect(screen.getByText("Not enough weeks yet")).toBeVisible();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

describe("the small parts of a panel", () => {
  it("say a bar of squares in words", () => {
    render(
      <SquareBar
        value={8.5}
        step={1}
        squares={11}
        mark="stretch"
        reading="8 of 11 days"
      />,
    );

    expect(
      screen.getByRole("img", { name: "8 of 11 days" }).children,
    ).toHaveLength(11);
    expect(partsNamed("filled-square")).toHaveLength(9);
  });

  it("give a figure with its unit, its chip and its note", () => {
    render(
      <KeyFigures>
        <KeyFigure
          label="Drinks"
          value="12"
          unit="this month"
          chips={[{ text: "2 more", tone: "coral", direction: "up" }]}
          note="from 10"
        />
      </KeyFigures>,
    );

    expect(screen.getByText("Drinks").tagName).toBe("DT");
    expect(partsNamed("key-figure")[0]).toHaveTextContent(
      "Drinks12 this month2 morefrom 10",
    );
    expect(screen.getByText("2 more").closest("dd")).toHaveTextContent(
      "12 this month2 more",
    );
  });

  it("show two chips at most", () => {
    render(
      <FigureChips
        chips={["one", "two", "three"].map((text) => ({
          text,
          tone: "neutral" as const,
        }))}
      />,
    );

    expect(partsNamed("chip").map((chip) => chip.textContent)).toEqual([
      "one",
      "two",
    ]);
    expect(MOST_CHIPS).toBe(2);
  });

  it("open the box of a bar of squares on hover and on focus", () => {
    render(
      <SquareBar
        value={8}
        step={1}
        squares={11}
        mark="stretch"
        reading="8 of 11 days · Longest 11 d"
        box={{ lead: "Longest 11 d", value: "8 of 11 days" }}
      />,
    );
    const bar = screen.getByRole("img", {
      name: "8 of 11 days · Longest 11 d",
    });

    expect(screen.queryByText("Longest 11 d")).toBeNull();
    fireEvent.mouseEnter(bar);
    expect(screen.getByText("Longest 11 d")).toBeInTheDocument();
    fireEvent.mouseLeave(bar);
    expect(screen.queryByText("Longest 11 d")).toBeNull();
    fireEvent.focus(bar);
    expect(screen.getByText("8 of 11 days")).toBeInTheDocument();
  });

  it("place the blocks of every row on the columns of one grid", () => {
    render(
      <StudioBoard>
        <BoardRow layout="thirds">
          <p>a</p>
          <p>b</p>
          <p>c</p>
        </BoardRow>
        <BoardRow layout="wide-first">
          <p>ab</p>
          <p>c</p>
        </BoardRow>
      </StudioBoard>,
    );

    expect(partsNamed("board-row").map((row) => row.dataset["layout"])).toEqual(
      ["thirds", "wide-first"],
    );
    expect(partsNamed("board")[0]?.children).toHaveLength(2);
  });

  it("keep a button that has nothing to do in reach, with the reason", () => {
    const onClick = vi.fn();
    render(
      <StudioButton
        glyph={MoonIcon}
        label="Edit"
        labelled
        unavailable="Nothing to edit yet."
        onClick={onClick}
      />,
    );
    const button = screen.getByRole("button", { name: "Edit" });

    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAttribute("title", "Nothing to edit yet.");
    expect(button).toHaveAccessibleDescription("Nothing to edit yet.");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});
