import { describe, expect, it } from "vitest";
import {
  draggedPaths,
  outcomeOfKey,
  readDraggedPaths,
  selectionAfterClick,
  writeDraggedPaths,
} from "./entries-interaction";
import {
  allSelected,
  extendedTo,
  focusMoved,
  NO_SELECTION,
  type Selection,
  selectOnly,
  toggled,
  withinOrder,
} from "./selection";

const ORDER = ["a", "b", "c", "d", "e"];
const NO_MODIFIER = { shiftKey: false, ctrlKey: false, metaKey: false };

const pathsOf = (selection: Selection): string[] => [...selection.paths].sort();

function key(
  name: string,
  modifiers: Partial<typeof NO_MODIFIER> = {},
): typeof NO_MODIFIER & { key: string } {
  return { key: name, ...NO_MODIFIER, ...modifiers };
}

function selectionAfterKey(
  pressed: ReturnType<typeof key>,
  selection: Selection,
): Selection {
  const outcome = outcomeOfKey(pressed, selection, ORDER);
  if (outcome?.kind !== "selection") {
    throw new Error(`"${pressed.key}" did not change the selection`);
  }
  return outcome.selection;
}

describe("the selection", () => {
  it("selects one item, and toggles others in and out", () => {
    const one = selectOnly("b");
    expect(pathsOf(one)).toEqual(["b"]);
    expect(pathsOf(toggled(one, "d"))).toEqual(["b", "d"]);
    expect(pathsOf(toggled(toggled(one, "d"), "b"))).toEqual(["d"]);
  });

  it("extends from the anchor to the item, in either direction", () => {
    expect(pathsOf(extendedTo(selectOnly("b"), ORDER, "d"))).toEqual([
      "b",
      "c",
      "d",
    ]);
    expect(pathsOf(extendedTo(selectOnly("d"), ORDER, "a"))).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
    expect(extendedTo(selectOnly("d"), ORDER, "a").anchor).toBe("d");
  });

  it("extends from the item itself when nothing was selected", () => {
    expect(pathsOf(extendedTo(NO_SELECTION, ORDER, "c"))).toEqual(["c"]);
  });

  it("moves the focus by one, stopping at both ends", () => {
    expect(focusMoved(NO_SELECTION, ORDER, 1, false).focus).toBe("a");
    expect(focusMoved(NO_SELECTION, ORDER, -1, false).focus).toBe("e");
    expect(focusMoved(selectOnly("e"), ORDER, 1, false).focus).toBe("e");
    expect(focusMoved(selectOnly("a"), ORDER, -1, false).focus).toBe("a");
    expect(pathsOf(focusMoved(selectOnly("b"), ORDER, 1, false))).toEqual([
      "c",
    ]);
  });

  it("grows and shrinks a range while the focus moves with Shift", () => {
    const grown = focusMoved(
      focusMoved(selectOnly("b"), ORDER, 1, true),
      ORDER,
      1,
      true,
    );
    expect(pathsOf(grown)).toEqual(["b", "c", "d"]);
    expect(pathsOf(focusMoved(grown, ORDER, -1, true))).toEqual(["b", "c"]);
  });

  it("selects everything and nothing of an empty folder", () => {
    expect(pathsOf(allSelected(ORDER))).toEqual(ORDER);
    expect(focusMoved(NO_SELECTION, [], 1, false)).toBe(NO_SELECTION);
  });

  it("forgets what is no longer listed and keeps the rest as it is", () => {
    const selection = toggled(selectOnly("b"), "x");
    const kept = withinOrder(selection, ORDER);
    expect(pathsOf(kept)).toEqual(["b"]);
    expect(kept.focus).toBeNull();
    const untouched = selectOnly("c");
    expect(withinOrder(untouched, ORDER)).toBe(untouched);
  });
});

describe("the pointer", () => {
  it("selects with a click, toggles with Ctrl or Command and extends with Shift", () => {
    const one = selectionAfterClick(NO_SELECTION, ORDER, "b", NO_MODIFIER);
    expect(pathsOf(one)).toEqual(["b"]);
    expect(
      pathsOf(
        selectionAfterClick(one, ORDER, "d", { ...NO_MODIFIER, ctrlKey: true }),
      ),
    ).toEqual(["b", "d"]);
    expect(
      pathsOf(
        selectionAfterClick(one, ORDER, "d", { ...NO_MODIFIER, metaKey: true }),
      ),
    ).toEqual(["b", "d"]);
    expect(
      pathsOf(
        selectionAfterClick(one, ORDER, "d", {
          ...NO_MODIFIER,
          shiftKey: true,
        }),
      ),
    ).toEqual(["b", "c", "d"]);
  });

  it("drags the whole selection from one of its items, otherwise the item alone", () => {
    const selection = toggled(selectOnly("d"), "b");
    expect(draggedPaths(selection, ORDER, "d")).toEqual(["b", "d"]);
    expect(draggedPaths(selection, ORDER, "a")).toEqual(["a"]);
  });

  it("carries the dragged paths as text and reads nothing from anything else", () => {
    const stored = new Map<string, string>();
    const transfer = {
      setData: (type: string, value: string) => {
        stored.set(type, value);
      },
      getData: (type: string) => stored.get(type) ?? "",
    };

    expect(readDraggedPaths(transfer)).toEqual([]);
    writeDraggedPaths(transfer, ["a", "b"]);
    expect(readDraggedPaths(transfer)).toEqual(["a", "b"]);
    expect(readDraggedPaths({ getData: () => '{"a":1}' })).toEqual([]);
    expect(readDraggedPaths({ getData: () => '["a",2]' })).toEqual(["a"]);
  });
});

describe("the keyboard", () => {
  it("moves with the arrows and extends with Shift", () => {
    expect(selectionAfterKey(key("ArrowDown"), selectOnly("b")).focus).toBe(
      "c",
    );
    expect(selectionAfterKey(key("ArrowUp"), selectOnly("b")).focus).toBe("a");
    expect(
      pathsOf(
        selectionAfterKey(
          key("ArrowRight", { shiftKey: true }),
          selectOnly("b"),
        ),
      ),
    ).toEqual(["b", "c"]);
  });

  it("jumps to both ends with Home and End", () => {
    expect(selectionAfterKey(key("End"), selectOnly("b")).focus).toBe("e");
    expect(
      pathsOf(
        selectionAfterKey(key("Home", { shiftKey: true }), selectOnly("c")),
      ),
    ).toEqual(["a", "b", "c"]);
  });

  it("selects everything with Ctrl+A or Command+A, and clears with Escape", () => {
    expect(
      pathsOf(selectionAfterKey(key("a", { ctrlKey: true }), NO_SELECTION)),
    ).toEqual(ORDER);
    expect(
      pathsOf(selectionAfterKey(key("A", { metaKey: true }), NO_SELECTION)),
    ).toEqual(ORDER);
    expect(pathsOf(selectionAfterKey(key("Escape"), selectOnly("b")))).toEqual(
      [],
    );
    expect(outcomeOfKey(key("Escape"), NO_SELECTION, ORDER)).toBeNull();
  });

  it("toggles the focused item with the space bar", () => {
    expect(pathsOf(selectionAfterKey(key(" "), selectOnly("b")))).toEqual([]);
    expect(outcomeOfKey(key(" "), NO_SELECTION, ORDER)).toBeNull();
  });

  it("opens with Enter, deletes with Delete and renames with F2, only with a selection", () => {
    expect(outcomeOfKey(key("Enter"), selectOnly("b"), ORDER)).toEqual({
      kind: "command",
      command: "open",
    });
    expect(outcomeOfKey(key("Delete"), selectOnly("b"), ORDER)).toEqual({
      kind: "command",
      command: "delete",
    });
    expect(outcomeOfKey(key("F2"), selectOnly("b"), ORDER)).toEqual({
      kind: "command",
      command: "rename",
    });
    expect(outcomeOfKey(key("Delete"), NO_SELECTION, ORDER)).toBeNull();
    expect(outcomeOfKey(key("x"), selectOnly("b"), ORDER)).toBeNull();
  });
});
