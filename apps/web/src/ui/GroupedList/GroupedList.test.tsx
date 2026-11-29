import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AreaChip } from "../AreaChip/AreaChip";
import { StateMark } from "../StateMark/StateMark";
import { StatusChip } from "../StatusChip/StatusChip";
import {
  GroupedList,
  LIST_GROUP_TONES,
  ListGroup,
  ListLine,
  ListNote,
  WatchMark,
  listColumnsAt,
} from "./GroupedList";
import listStyles from "./GroupedList.module.css?raw";

function rulesOf(selector: string): string {
  const start = listStyles.indexOf(`${selector} {`);
  return start === -1
    ? ""
    : listStyles.slice(start, listStyles.indexOf("}", start));
}

describe("GroupedList", () => {
  it("names each group by its title and shows its count beside it", () => {
    render(
      <GroupedList>
        <ListGroup tone="todo" title="To do today" count={2}>
          <ListLine
            mark={<StateMark state="planned" label="Planned" />}
            name="Vacuum"
            area={<AreaChip area="home" label="Home" />}
            value="Any time of the day"
          />
        </ListGroup>
        <ListGroup tone="done" title="Done" count={0}>
          <ListLine
            mark={<StateMark state="done" label="Done" />}
            name="Drinks"
            area={<AreaChip area="drinks" label="Drinks" />}
            value="No alcohol"
          />
        </ListGroup>
      </GroupedList>,
    );

    const todo = screen.getByRole("region", { name: "To do today" });
    expect(within(todo).getByRole("heading", { level: 3 })).toHaveTextContent(
      "To do today2",
    );
    expect(within(todo).getByRole("heading", { level: 3 })).toHaveAttribute(
      "data-tone",
      "todo",
    );
    expect(
      within(todo).getByRole("list", { name: "To do today" }),
    ).toContainElement(within(todo).getByRole("listitem", { name: "Vacuum" }));
    expect(
      within(screen.getByRole("region", { name: "Done" })).getByRole("heading"),
    ).toHaveAttribute("data-tone", "done");
  });

  it("has a tone for what is to do, to watch and done", () => {
    expect(LIST_GROUP_TONES).toEqual(["todo", "watch", "done"]);
  });

  it("lays a line out as its mark, its name, its area, its value with a chip, its context and its actions", () => {
    render(
      <ul>
        <ListLine
          mark={<StateMark state="planned" label="Planned" />}
          name="Change the sheets"
          area={<AreaChip area="home" label="Home" />}
          value="Due since 2 days"
          flagged
          chip={<StatusChip tone="problem">Overdue</StatusChip>}
          context="Every 14 days"
          actions={<button type="button">Done</button>}
        />
      </ul>,
    );
    const line = screen.getByRole("listitem", { name: "Change the sheets" });

    expect(line).toHaveTextContent(
      "Change the sheetsHomeDue since 2 daysOverdueEvery 14 daysDone",
    );
    expect(within(line).getByRole("img", { name: "Planned" })).toBeVisible();
    expect(
      within(line).getByText("Due since 2 days").parentElement,
    ).toHaveAttribute("data-flagged", "true");
    expect(within(line).getByText("Every 14 days")).toHaveAttribute(
      "title",
      "Every 14 days",
    );
    expect(within(line).getByRole("button", { name: "Done" })).toBeVisible();
  });

  it("draws a progress track between the value and its chip when it is given one", () => {
    render(
      <ul>
        <ListLine
          mark={<WatchMark />}
          name="Gym this week"
          area={<AreaChip area="gym" label="Gym" />}
          value="1 session to go"
          progress={<span role="progressbar" aria-label="Progress" />}
          chip={<StatusChip tone="warning">Ends today</StatusChip>}
        />
      </ul>,
    );
    const value = screen.getByText("1 session to go").parentElement;

    expect(
      [...(value?.children ?? [])].map((cell) => cell.textContent),
    ).toEqual(["1 session to go", "", "Ends today"]);
    expect(value?.children[1]).toContainElement(
      screen.getByRole("progressbar"),
    );
    expect(rulesOf(".progress")).toContain("width: var(--size-field-sm)");
    expect(rulesOf('.sheet[data-columns="aligned"] .progress')).toContain(
      "width: var(--size-field-md)",
    );
  });

  it("keeps the six cells of a line without a context or an action, and says that its second row is empty", () => {
    render(
      <ul>
        <ListLine
          mark={<StateMark state="done" />}
          name="Mood and energy"
          area={<AreaChip area="neutral" label="Day" />}
          value="Mood 4/5"
        />
      </ul>,
    );
    const line = screen.getByRole("listitem", { name: "Mood and energy" });
    const [lead, trail] = [...line.children];

    expect(lead?.children).toHaveLength(4);
    expect(trail?.children).toHaveLength(2);
    expect(trail).toHaveAttribute("data-trail", "none");
    expect(within(line).getByText("Mood 4/5").parentElement).toHaveAttribute(
      "data-flagged",
      "false",
    );
  });

  it("shows a line that only has a context or only an action on its second row", () => {
    render(
      <ul>
        <ListLine
          mark={<StateMark state="done" />}
          name="Vacuum"
          area={<AreaChip area="home" label="Home" />}
          value="Any time of the day"
          context="Done on Wed 18 Nov"
        />
      </ul>,
    );

    expect(
      screen.getByRole("listitem", { name: "Vacuum" }).lastElementChild,
    ).toHaveAttribute("data-trail", "shown");
  });

  it("marks a quiet line, which is drawn lighter", () => {
    render(
      <ul>
        <ListLine
          mark={<WatchMark />}
          name="Next: Long run"
          area={<AreaChip area="activity" label="Activity" />}
          value="Tomorrow"
          quiet
        />
      </ul>,
    );

    expect(screen.getByRole("listitem")).toHaveAttribute("data-quiet", "true");
  });

  it("names the watch mark when it is given a label, and hides it otherwise", () => {
    const { rerender } = render(<WatchMark label="To watch" />);

    expect(screen.getByRole("img", { name: "To watch" })).toBeVisible();
    rerender(<WatchMark />);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("says in one line that nothing is there", () => {
    render(
      <GroupedList>
        <ListNote>Nothing to do, to watch or done today</ListNote>
      </GroupedList>,
    );

    expect(
      screen.getByText("Nothing to do, to watch or done today").tagName,
    ).toBe("P");
    expect(screen.queryByRole("region")).toBeNull();
  });
});

describe("the layout of a grouped list", () => {
  it("is one sheet as the sheet of Today: hairline, sheet radius, raised surface and its shadow", () => {
    const sheet = rulesOf(".sheet");

    expect(sheet).toContain("border-radius: var(--radius-sheet)");
    expect(sheet).toContain("background: var(--color-surface-raised)");
    expect(sheet).toContain("box-shadow: var(--shadow-raised)");
    expect(sheet).toContain(
      "border: var(--border-hairline) solid var(--color-hairline)",
    );
  });

  it("tints the three group bars with the status tokens of the theme", () => {
    expect(rulesOf(".head")).toContain(
      "--head-tint: var(--color-surface-hover)",
    );
    expect(rulesOf('.head[data-tone="todo"]')).toContain(
      "--head-tint: var(--color-status-warning-surface)",
    );
    expect(rulesOf('.head[data-tone="done"]')).toContain(
      "--head-tint: var(--color-status-ok-surface)",
    );
  });

  it("aligns its columns from a sheet of 960 px, whatever the width of the window", () => {
    expect(listColumnsAt(960, 960)).toBe("aligned");
    expect(listColumnsAt(1608, 960)).toBe("aligned");
    expect(listColumnsAt(959, 960)).toBe("folded");
    expect(listColumnsAt(0, 960)).toBe("folded");
  });

  it("measures its own sheet, so a list in a narrow pane of a wide window folds", () => {
    const width = vi
      .spyOn(HTMLElement.prototype, "clientWidth", "get")
      .mockReturnValue(700);
    const { container, unmount } = render(
      <GroupedList>
        <ListNote>Nothing</ListNote>
      </GroupedList>,
    );

    expect(container.firstElementChild).toHaveAttribute(
      "data-columns",
      "folded",
    );
    unmount();
    width.mockReturnValue(1608);
    const wide = render(
      <GroupedList>
        <ListNote>Nothing</ListNote>
      </GroupedList>,
    );
    expect(wide.container.firstElementChild).toHaveAttribute(
      "data-columns",
      "aligned",
    );
    width.mockRestore();
  });

  it("aligns six columns on one grid shared by every line, the first three at fixed widths", () => {
    expect(listStyles).toMatch(
      /^\.sheet\[data-columns="aligned"\] \{\s*display: grid;\s*grid-template-columns:\s*calc\(var\(--size-icon\) \+ var\(--space-5\)\)\s*var\(--size-grouped-list-name\)\s*var\(--size-grouped-list-area\)\s*minmax\(0, 1\.25fr\)\s*minmax\(0, 1fr\)\s*auto;/m,
    );
    expect(listStyles).toMatch(
      /\.sheet\[data-columns="aligned"\] \.line \{\s*display: grid;\s*grid-template-columns: subgrid;\s*grid-column: 1 \/ -1;/,
    );
    expect(listStyles).toMatch(
      /\.sheet\[data-columns="aligned"\] \.trail \{\s*display: contents;/,
    );
  });

  it("folds a line to two rows below that: the value at the end of the first, the context beside the actions on the second", () => {
    expect(rulesOf(".line")).toContain("flex-direction: column");
    expect(rulesOf(".value")).toContain("flex: 1 1 0");
    expect(rulesOf(".value")).toContain("justify-content: flex-end");
    expect(rulesOf(".name")).toContain("max-width: 60%");
    expect(rulesOf(".context")).toContain("text-overflow: ellipsis");
    expect(rulesOf(".context")).toContain("white-space: nowrap");
    expect(rulesOf('.trail[data-trail="none"]')).toContain("display: none");
    expect(rulesOf(".context:empty")).toContain("display: none");
  });

  it("gives the context a row of its own only when less than a field is left beside the actions", () => {
    expect(listStyles).toMatch(/^\.trail \{\s*flex-wrap: wrap;/m);
    expect(rulesOf(".context")).toContain("flex: 1 1 var(--size-field-md)");
  });

  it("makes the actions as tall as a large control on a phone", () => {
    const phoneActions = rulesOf('[data-layout="narrow"] .actions button');

    expect(phoneActions).toContain("min-height: var(--size-control-lg)");
    expect(phoneActions).toContain("min-width: var(--size-control-lg)");
  });
});
