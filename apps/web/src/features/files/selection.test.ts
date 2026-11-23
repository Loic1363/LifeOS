import { describe, expect, it } from "vitest";
import {
  draggedPaths,
  outcomeOfClick,
  outcomeOfKey,
  type PressedKey,
  readDraggedPaths,
  selectionAfterCheck,
  targetsOf,
  treeCommandOfKey,
  writeDraggedPaths,
} from "./entries-interaction";
import {
  allSelected,
  extendedTo,
  focusedAt,
  focusedOn,
  focusMoved,
  isAllSelected,
  NO_SELECTION,
  type Selection,
  selectOnly,
  toggled,
  withinOrder,
  withoutPaths,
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
  });

  it("leaves what is checked alone while the focus moves", () => {
    const moved = focusMoved(toggled(selectOnly("b"), "d"), ORDER, 1, false);

    expect(pathsOf(moved)).toEqual(["b", "d"]);
    expect(moved.focus).toBe("e");
    expect(moved.anchor).toBe("e");
    expect(pathsOf(focusedOn(NO_SELECTION, "c"))).toEqual([]);
    expect(focusedAt(selectOnly("b"), ORDER, "last", false)).toMatchObject({
      focus: "e",
      paths: new Set(["b"]),
    });
  });

  it("unchecks everything and keeps the focus where it is", () => {
    const cleared = withoutPaths(toggled(selectOnly("b"), "d"));

    expect(pathsOf(cleared)).toEqual([]);
    expect(cleared.focus).toBe("d");
    expect(withoutPaths(NO_SELECTION)).toBe(NO_SELECTION);
  });

  it("knows when every listed item is checked", () => {
    expect(isAllSelected(allSelected(ORDER), ORDER)).toBe(true);
    expect(isAllSelected(selectOnly("b"), ORDER)).toBe(false);
    expect(isAllSelected(NO_SELECTION, [])).toBe(false);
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
  function selectionAfterClick(
    selection: Selection,
    path: string,
    modifiers: Partial<typeof NO_MODIFIER>,
  ): Selection {
    const outcome = outcomeOfClick(selection, ORDER, path, {
      ...NO_MODIFIER,
      ...modifiers,
    });
    if (outcome.kind !== "selection") {
      throw new Error("The click opened the item");
    }
    return outcome.selection;
  }

  it("opens with a plain click, whatever is checked", () => {
    expect(outcomeOfClick(NO_SELECTION, ORDER, "b", NO_MODIFIER)).toEqual({
      kind: "open",
    });
    expect(outcomeOfClick(selectOnly("d"), ORDER, "b", NO_MODIFIER)).toEqual({
      kind: "open",
    });
  });

  it("toggles with Ctrl or Command and extends with Shift", () => {
    const one = selectOnly("b");
    expect(pathsOf(selectionAfterClick(one, "d", { ctrlKey: true }))).toEqual([
      "b",
      "d",
    ]);
    expect(pathsOf(selectionAfterClick(one, "d", { metaKey: true }))).toEqual([
      "b",
      "d",
    ]);
    expect(pathsOf(selectionAfterClick(one, "d", { shiftKey: true }))).toEqual([
      "b",
      "c",
      "d",
    ]);
    expect(
      pathsOf(selectionAfterClick(NO_SELECTION, "c", { ctrlKey: true })),
    ).toEqual(["c"]);
  });

  it("checks one item with its box, and a range with Shift", () => {
    const one = selectionAfterCheck(NO_SELECTION, ORDER, "b", false);
    expect(pathsOf(one)).toEqual(["b"]);
    expect(pathsOf(selectionAfterCheck(one, ORDER, "d", false))).toEqual([
      "b",
      "d",
    ]);
    expect(pathsOf(selectionAfterCheck(one, ORDER, "b", false))).toEqual([]);
    expect(pathsOf(selectionAfterCheck(one, ORDER, "e", true))).toEqual([
      "b",
      "c",
      "d",
      "e",
    ]);
  });

  it("acts on what is checked, otherwise on the focused item", () => {
    expect(targetsOf(toggled(selectOnly("d"), "b"), ORDER)).toEqual(["b", "d"]);
    expect(targetsOf(focusedOn(NO_SELECTION, "c"), ORDER)).toEqual(["c"]);
    expect(targetsOf(focusedOn(NO_SELECTION, "gone"), ORDER)).toEqual([]);
    expect(targetsOf(NO_SELECTION, ORDER)).toEqual([]);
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
  it("moves the focus with the arrows without checking anything, and extends with Shift", () => {
    expect(selectionAfterKey(key("ArrowDown"), selectOnly("b")).focus).toBe(
      "c",
    );
    expect(selectionAfterKey(key("ArrowUp"), selectOnly("b")).focus).toBe("a");
    expect(
      pathsOf(
        selectionAfterKey(key("ArrowDown"), focusedOn(NO_SELECTION, "b")),
      ),
    ).toEqual([]);
    expect(
      pathsOf(selectionAfterKey(key("ArrowDown"), selectOnly("b"))),
    ).toEqual(["b"]);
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
    expect(
      pathsOf(selectionAfterKey(key(" "), focusedOn(selectOnly("b"), "d"))),
    ).toEqual(["b", "d"]);
    expect(outcomeOfKey(key(" "), NO_SELECTION, ORDER)).toBeNull();
  });

  function commandOf(
    pressed: ReturnType<typeof key>,
    selection: Selection,
  ): string | null {
    const outcome = outcomeOfKey(pressed, selection, ORDER);
    return outcome?.kind === "command" ? outcome.command : null;
  }

  it("opens the focused item with Enter, checked or not", () => {
    expect(commandOf(key("Enter"), focusedOn(NO_SELECTION, "b"))).toBe("open");
    expect(commandOf(key("Enter"), selectOnly("b"))).toBe("open");
    expect(commandOf(key("Enter"), NO_SELECTION)).toBeNull();
  });

  it("deletes with Delete and renames with F2, on what is checked or focused", () => {
    expect(commandOf(key("Delete"), selectOnly("b"))).toBe("delete");
    expect(commandOf(key("Delete"), focusedOn(NO_SELECTION, "b"))).toBe(
      "delete",
    );
    expect(commandOf(key("F2"), selectOnly("b"))).toBe("rename");
    expect(commandOf(key("Delete"), NO_SELECTION)).toBeNull();
    expect(commandOf(key("x"), selectOnly("b"))).toBeNull();
  });

  it("cuts, copies and pastes with Ctrl or Command", () => {
    expect(commandOf(key("x", { ctrlKey: true }), selectOnly("b"))).toBe("cut");
    expect(commandOf(key("C", { metaKey: true }), selectOnly("b"))).toBe(
      "copy",
    );
    expect(commandOf(key("v", { ctrlKey: true }), NO_SELECTION)).toBe("paste");
    expect(commandOf(key("x", { ctrlKey: true }), NO_SELECTION)).toBeNull();
    expect(commandOf(key("z", { ctrlKey: true }), selectOnly("b"))).toBeNull();
  });

  it("asks for the menu with the menu key and with Shift+F10", () => {
    expect(commandOf(key("ContextMenu"), focusedOn(NO_SELECTION, "b"))).toBe(
      "menu",
    );
    expect(commandOf(key("F10", { shiftKey: true }), selectOnly("b"))).toBe(
      "menu",
    );
    expect(commandOf(key("F10"), selectOnly("b"))).toBeNull();
    expect(commandOf(key("ContextMenu"), NO_SELECTION)).toBeNull();
  });
});

describe("the keyboard in the folder tree", () => {
  const pressed = (
    key: string,
    modifiers: Partial<PressedKey> = {},
  ): PressedKey => ({
    key,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    ...modifiers,
  });

  it("pastes with Ctrl+V or Cmd+V, whatever the case of the letter", () => {
    expect(treeCommandOfKey(pressed("v", { ctrlKey: true }))).toBe("paste");
    expect(treeCommandOfKey(pressed("V", { ctrlKey: true }))).toBe("paste");
    expect(treeCommandOfKey(pressed("v", { metaKey: true }))).toBe("paste");
  });

  it("leaves every other key to the tree", () => {
    expect(treeCommandOfKey(pressed("v"))).toBeNull();
    expect(
      treeCommandOfKey(pressed("v", { ctrlKey: true, shiftKey: true })),
    ).toBeNull();
    expect(treeCommandOfKey(pressed("c", { ctrlKey: true }))).toBeNull();
    expect(treeCommandOfKey(pressed("ArrowDown"))).toBeNull();
  });
});
