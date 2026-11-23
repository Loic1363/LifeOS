import { FolderIcon } from "@solar-icons/react/linear/folder";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "./Checkbox/Checkbox";
import {
  ContextMenu,
  type MenuEntry,
  menuPointWithin,
} from "./ContextMenu/ContextMenu";
import {
  PaneSplitter,
  sizeAfterKey,
  sizeWithin,
} from "./PaneSplitter/PaneSplitter";
import { PathBar } from "./PathBar/PathBar";
import { StatusBar, StatusBarItem } from "./StatusBar/StatusBar";
import {
  Toolbar,
  ToolbarButton,
  ToolbarMenu,
  ToolbarSeparator,
} from "./Toolbar/Toolbar";
import { stepOfKey, type TreeNode, visibleRows } from "./TreeView/tree-rows";
import { TreeView } from "./TreeView/TreeView";

describe("Checkbox", () => {
  it("is named, reports the new state and whether Shift was held", () => {
    const onChange = vi.fn();
    render(
      <Checkbox label="Select a.txt" checked={false} onChange={onChange} />,
    );
    const box = screen.getByRole("checkbox", { name: "Select a.txt" });

    fireEvent.click(box);
    fireEvent.click(box, { shiftKey: true });

    expect(onChange).toHaveBeenNthCalledWith(1, true, { shiftKey: false });
    expect(onChange).toHaveBeenNthCalledWith(2, true, { shiftKey: true });
  });

  it("shows a partial state only while it is not checked", () => {
    const { rerender } = render(
      <Checkbox
        label="Select all"
        checked={false}
        indeterminate
        onChange={vi.fn()}
      />,
    );
    const box = screen.getByRole<HTMLInputElement>("checkbox");

    expect(box.indeterminate).toBe(true);
    rerender(
      <Checkbox label="Select all" checked indeterminate onChange={vi.fn()} />,
    );
    expect(box.indeterminate).toBe(false);
    expect(box).toBeChecked();
  });

  it("can leave the tab order and be disabled", () => {
    render(
      <Checkbox
        label="Select a.txt"
        checked={false}
        tabIndex={-1}
        disabled
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("checkbox")).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("checkbox")).toBeDisabled();
  });
});

const ENTRIES: readonly MenuEntry[] = [
  { kind: "action", id: "open", label: "Open" },
  { kind: "action", id: "rename", label: "Rename", glyph: PenIcon, hint: "F2" },
  { kind: "action", id: "paste", label: "Paste", disabled: true },
  { kind: "separator", id: "before-delete" },
  { kind: "action", id: "delete", label: "Delete", tone: "danger" },
];

function MenuHarness({
  onChoose,
}: {
  onChoose: (id: string) => void;
}): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        Row
      </button>
      <button type="button">Elsewhere</button>
      {open && (
        <ContextMenu
          label="Actions for a.txt"
          position={{ x: 40, y: 60 }}
          entries={ENTRIES}
          onChoose={onChoose}
          onClose={() => {
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function openMenu(onChoose = vi.fn()): HTMLElement {
  render(<MenuHarness onChoose={onChoose} />);
  const row = screen.getByRole("button", { name: "Row" });
  row.focus();
  fireEvent.click(row);
  return screen.getByRole("menu", { name: "Actions for a.txt" });
}

describe("ContextMenu", () => {
  it("opens where it is asked, on its first action", () => {
    const menu = openMenu();

    expect(menu).toHaveStyle({ left: "40px", top: "60px" });
    expect(within(menu).getByRole("menuitem", { name: "Open" })).toHaveFocus();
    expect(within(menu).getAllByRole("separator")).toHaveLength(1);
    expect(within(menu).getByText("F2")).toBeInTheDocument();
  });

  it("moves with the arrows, Home and End, past what is disabled", () => {
    const menu = openMenu();
    const named = (name: string): HTMLElement =>
      within(menu).getByRole("menuitem", { name });

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(named("Rename F2")).toHaveFocus();
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(named("Delete")).toHaveFocus();
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(named("Open")).toHaveFocus();
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(named("Delete")).toHaveFocus();
    fireEvent.keyDown(menu, { key: "Home" });
    expect(named("Open")).toHaveFocus();
    fireEvent.keyDown(menu, { key: "End" });
    expect(named("Delete")).toHaveFocus();
    expect(named("Paste")).toBeDisabled();
  });

  it("closes, then tells what was chosen", () => {
    const onChoose = vi.fn();
    const menu = openMenu(onChoose);

    fireEvent.click(within(menu).getByRole("menuitem", { name: "Delete" }));

    expect(onChoose).toHaveBeenCalledWith("delete");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes on Escape, on Tab and on a press outside, back on what opened it", () => {
    const onChoose = vi.fn();
    const menu = openMenu(onChoose);
    const row = screen.getByRole("button", { name: "Row" });

    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(row).toHaveFocus();

    fireEvent.click(row);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Tab" });
    expect(screen.queryByRole("menu")).toBeNull();

    fireEvent.click(row);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Elsewhere" }));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(onChoose).not.toHaveBeenCalled();
  });

  it("stays open on a press inside, and keeps its focus on a disabled action", () => {
    const menu = openMenu();
    const paste = within(menu).getByRole("menuitem", { name: "Paste" });

    fireEvent.pointerDown(within(menu).getByRole("menuitem", { name: "Open" }));
    expect(fireEvent.mouseDown(paste)).toBe(false);
    fireEvent.click(paste);

    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Open" })).toHaveFocus();
  });

  it("closes on Escape even when the focus has left it", () => {
    openMenu();
    screen.getByRole("button", { name: "Elsewhere" }).focus();

    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("marks a checked choice", () => {
    render(
      <ContextMenu
        label="View"
        position={{ x: 0, y: 0 }}
        entries={[
          { kind: "action", id: "details", label: "Details", checked: true },
          { kind: "action", id: "icons", label: "Large icons", checked: false },
        ]}
        onChoose={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("menuitemcheckbox", { name: "Details" }),
    ).toBeChecked();
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Large icons" }),
    ).not.toBeChecked();
  });

  it("is kept inside the window", () => {
    const viewport = { width: 1000, height: 800 };
    const menu = { width: 200, height: 300 };

    expect(menuPointWithin({ x: 40, y: 60 }, menu, viewport)).toEqual({
      x: 40,
      y: 60,
    });
    expect(menuPointWithin({ x: 950, y: 700 }, menu, viewport)).toEqual({
      x: 800,
      y: 500,
    });
    expect(
      menuPointWithin({ x: 10, y: 10 }, { width: 2000, height: 900 }, viewport),
    ).toEqual({ x: 0, y: 0 });
  });
});

describe("Toolbar", () => {
  it("groups named buttons, with or without their text", () => {
    const onClick = vi.fn();
    render(
      <Toolbar label="Files actions">
        <ToolbarButton
          glyph={FolderIcon}
          label="New folder"
          showLabel
          onClick={onClick}
        />
        <ToolbarSeparator />
        <ToolbarButton glyph={PenIcon} label="Rename" onClick={onClick} />
      </Toolbar>,
    );
    const toolbar = screen.getByRole("toolbar", { name: "Files actions" });

    expect(
      within(toolbar).getByRole("button", { name: "New folder" }),
    ).toHaveTextContent("New folder");
    expect(
      within(toolbar).getByRole("button", { name: "Rename" }),
    ).toHaveTextContent("");
    expect(
      within(toolbar).getByRole("button", { name: "Rename" }),
    ).toHaveAttribute("title", "Rename");
    fireEvent.click(within(toolbar).getByRole("button", { name: "Rename" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("disables what does not apply and says what is switched on", () => {
    const onClick = vi.fn();
    render(
      <Toolbar label="Files actions">
        <ToolbarButton
          glyph={PenIcon}
          label="Rename"
          disabled
          onClick={onClick}
        />
        <ToolbarButton
          glyph={FolderIcon}
          label="Preview pane"
          pressed
          onClick={onClick}
        />
      </Toolbar>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Rename" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Preview pane" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("opens a menu under its button and closes it on a second click", () => {
    const onChoose = vi.fn();
    render(
      <Toolbar label="Files actions">
        <ToolbarMenu
          glyph={FolderIcon}
          label="Sort"
          entries={[
            { kind: "action", id: "name", label: "Name", checked: true },
            { kind: "action", id: "size", label: "Size", checked: false },
          ]}
          onChoose={onChoose}
        />
      </Toolbar>,
    );
    const sort = screen.getByRole("button", { name: "Sort" });

    expect(sort).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(sort);
    expect(sort).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Size" }));
    expect(onChoose).toHaveBeenCalledWith("size");
    expect(screen.queryByRole("menu")).toBeNull();

    fireEvent.click(sort);
    fireEvent.click(sort);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

function node(
  id: string,
  children: readonly TreeNode[] = [],
  expanded = children.length > 0,
): TreeNode {
  return {
    id,
    label: id === "" ? "Files" : (id.split("/").at(-1) ?? id),
    expandable: true,
    expanded,
    children,
  };
}

const TREE: readonly TreeNode[] = [
  node("", [
    node("Documents"),
    node("Photos", [node("Photos/2026"), node("Photos/2027")]),
    { ...node("Videos"), expandable: false },
  ]),
];

describe("the rows of a tree", () => {
  it("are the nodes under expanded nodes, with their level and their parent", () => {
    expect(
      visibleRows(TREE).map((row) => [row.node.id, row.level, row.parentId]),
    ).toEqual([
      ["", 1, null],
      ["Documents", 2, ""],
      ["Photos", 2, ""],
      ["Photos/2026", 3, "Photos"],
      ["Photos/2027", 3, "Photos"],
      ["Videos", 2, ""],
    ]);
  });

  it.each([
    ["ArrowDown", "Documents", { kind: "focus", id: "Photos" }],
    ["ArrowDown", "Videos", null],
    ["ArrowDown", null, { kind: "focus", id: "" }],
    ["ArrowUp", "Photos", { kind: "focus", id: "Documents" }],
    ["ArrowUp", "", null],
    ["Home", "Videos", { kind: "focus", id: "" }],
    ["End", "", { kind: "focus", id: "Videos" }],
    [
      "ArrowRight",
      "Documents",
      { kind: "toggle", id: "Documents", expanded: true },
    ],
    ["ArrowRight", "Photos", { kind: "focus", id: "Photos/2026" }],
    ["ArrowRight", "Videos", null],
    ["ArrowLeft", "Photos", { kind: "toggle", id: "Photos", expanded: false }],
    ["ArrowLeft", "Photos/2027", { kind: "focus", id: "Photos" }],
    ["ArrowLeft", "Videos", { kind: "focus", id: "" }],
    ["Enter", "Photos/2026", { kind: "open", id: "Photos/2026" }],
    [" ", "Videos", { kind: "open", id: "Videos" }],
    ["a", "Videos", null],
  ])("answer %j on %j", (key, focused, step) => {
    expect(stepOfKey(key, visibleRows(TREE), focused)).toEqual(step);
  });
});

describe("TreeView", () => {
  function renderTree(
    handlers: Partial<Parameters<typeof TreeView>[0]> = {},
  ): HTMLElement {
    render(
      <TreeView
        label="Folders"
        nodes={TREE}
        glyph={FolderIcon}
        currentId="Photos/2026"
        onOpen={vi.fn()}
        onToggle={vi.fn()}
        {...handlers}
      />,
    );
    return screen.getByRole("tree", { name: "Folders" });
  }

  it("shows the visible folders with their level, the current one marked", () => {
    const tree = renderTree();
    const items = within(tree).getAllByRole("treeitem");

    expect(items.map((item) => item.getAttribute("aria-level"))).toEqual([
      "1",
      "2",
      "2",
      "3",
      "3",
      "2",
    ]);
    expect(
      within(tree).getByRole("treeitem", { name: /2026/ }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(tree).getByRole("treeitem", { name: /2026/ }),
    ).toHaveAttribute("tabindex", "0");
    expect(
      within(tree).getByRole("treeitem", { name: /Photos/ }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(
      within(tree).getByRole("treeitem", { name: /Videos/ }),
    ).not.toHaveAttribute("aria-expanded");
  });

  it("opens a folder on a click and toggles it by its arrow only", () => {
    const onOpen = vi.fn();
    const onToggle = vi.fn();
    const tree = renderTree({ onOpen, onToggle });

    fireEvent.click(within(tree).getByRole("treeitem", { name: /Documents/ }));
    expect(onOpen).toHaveBeenCalledWith("Documents");
    expect(onToggle).not.toHaveBeenCalled();

    fireEvent.click(
      within(tree).getByRole("button", { name: "Expand Documents" }),
    );
    fireEvent.click(
      within(tree).getByRole("button", { name: "Collapse Photos" }),
    );
    expect(onToggle).toHaveBeenNthCalledWith(1, "Documents", true);
    expect(onToggle).toHaveBeenNthCalledWith(2, "Photos", false);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("moves, expands and opens with the keyboard", () => {
    const onOpen = vi.fn();
    const onToggle = vi.fn();
    const tree = renderTree({ onOpen, onToggle });
    const item = (name: RegExp): HTMLElement =>
      within(tree).getByRole("treeitem", { name });
    item(/2026/).focus();

    fireEvent.keyDown(item(/2026/), { key: "ArrowDown" });
    expect(item(/2027/)).toHaveFocus();
    fireEvent.keyDown(item(/2027/), { key: "ArrowLeft" });
    expect(item(/Photos/)).toHaveFocus();
    fireEvent.keyDown(item(/Photos/), { key: "ArrowLeft" });
    expect(onToggle).toHaveBeenCalledWith("Photos", false);
    fireEvent.keyDown(item(/Photos/), { key: "Enter" });
    expect(onOpen).toHaveBeenCalledWith("Photos");
  });

  it("asks for a menu on a right click and with the menu key", () => {
    const onMenu = vi.fn();
    const tree = renderTree({ onMenu });
    const documents = within(tree).getByRole("treeitem", { name: /Documents/ });

    fireEvent.contextMenu(documents, { clientX: 30, clientY: 50 });
    expect(onMenu).toHaveBeenCalledWith("Documents", { x: 30, y: 50 });

    documents.focus();
    fireEvent.keyDown(documents, { key: "ContextMenu" });
    fireEvent.keyDown(documents, { key: "F10", shiftKey: true });
    expect(onMenu).toHaveBeenCalledTimes(3);
    expect(onMenu.mock.calls[1]?.[0]).toBe("Documents");
  });

  it("hands a key pressed on a row to its owner first, and stops there when it is taken", () => {
    const onOpen = vi.fn();
    const onRowKeyDown = vi.fn(
      (id: string, event: { key: string; preventDefault: () => void }) => {
        if (event.key === "Enter" && id === "Documents") {
          event.preventDefault();
        }
      },
    );
    const tree = renderTree({ onOpen, onRowKeyDown });
    const documents = within(tree).getByRole("treeitem", { name: /Documents/ });
    const photos = within(tree).getByRole("treeitem", { name: /Photos/ });

    fireEvent.keyDown(documents, { key: "Enter" });
    fireEvent.keyDown(photos, { key: "Enter" });

    expect(onRowKeyDown.mock.calls.map(([id]) => id)).toEqual([
      "Documents",
      "Photos",
    ]);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith("Photos");
  });

  it("marks the folder something is dragged over and hands it the drop", () => {
    const onDrop = vi.fn();
    const tree = renderTree({
      dropTargetId: "Documents",
      dropHandlersFor: (id) => ({
        onDrop: () => {
          onDrop(id);
        },
      }),
    });
    const documents = within(tree).getByRole("treeitem", { name: /Documents/ });

    expect(documents).toHaveAttribute("data-drop-target", "true");
    fireEvent.drop(documents);
    expect(onDrop).toHaveBeenCalledWith("Documents");
  });
});

describe("PaneSplitter", () => {
  it("keeps a size between its bounds, as a whole number", () => {
    expect(sizeWithin(300.4, 176, 480)).toBe(300);
    expect(sizeWithin(20, 176, 480)).toBe(176);
    expect(sizeWithin(900, 176, 480)).toBe(480);
  });

  it.each([
    ["ArrowRight", "start", 316],
    ["ArrowLeft", "start", 284],
    ["ArrowLeft", "end", 316],
    ["ArrowRight", "end", 284],
    ["Home", "start", 176],
    ["End", "end", 480],
    ["Enter", "start", null],
  ] as const)("answers %s on a pane at the %s as %j", (key, side, size) => {
    expect(
      sizeAfterKey(key, { value: 300, min: 176, max: 480, step: 16 }, side),
    ).toBe(size);
  });

  it("is a named separator that says its size", () => {
    render(
      <PaneSplitter
        label="Resize the navigation pane"
        value={248}
        min={176}
        max={480}
        side="start"
        onChange={vi.fn()}
      />,
    );
    const splitter = screen.getByRole("separator", {
      name: "Resize the navigation pane",
    });

    expect(splitter).toHaveAttribute("aria-valuenow", "248");
    expect(splitter).toHaveAttribute("aria-valuemin", "176");
    expect(splitter).toHaveAttribute("aria-valuemax", "480");
    expect(splitter).toHaveAttribute("aria-orientation", "vertical");
  });

  it("resizes with the keyboard and stops at its bounds", () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    render(
      <PaneSplitter
        label="Resize"
        value={470}
        min={176}
        max={480}
        side="start"
        onChange={onChange}
        onCommit={onCommit}
      />,
    );

    fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
    fireEvent.keyDown(screen.getByRole("separator"), { key: "Home" });

    expect(onChange.mock.calls).toEqual([[480], [176]]);
    expect(onCommit.mock.calls).toEqual([[480], [176]]);
  });

  it("follows the pointer while it is dragged, and commits where it is released", () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    render(
      <PaneSplitter
        label="Resize"
        value={360}
        min={240}
        max={720}
        side="end"
        onChange={onChange}
        onCommit={onCommit}
      />,
    );
    const splitter = screen.getByRole("separator");

    fireEvent.pointerMove(splitter, { clientX: 500 });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.pointerDown(splitter, { button: 0, clientX: 1000, pointerId: 1 });
    fireEvent.pointerMove(splitter, { clientX: 960, pointerId: 1 });
    fireEvent.pointerMove(splitter, { clientX: 1200, pointerId: 1 });
    fireEvent.pointerUp(splitter, { pointerId: 1 });
    fireEvent.pointerMove(splitter, { clientX: 900, pointerId: 1 });

    expect(onChange.mock.calls).toEqual([[400], [240]]);
    expect(onCommit.mock.calls).toEqual([[240]]);
  });
});

const TRAIL = [
  { label: "Files", href: "/files" },
  { label: "Photos", href: "/files/Photos" },
  { label: "2026", href: "/files/Photos/2026" },
];

function PathHarness({
  onSubmit,
  error = null,
}: {
  onSubmit: (path: string) => void;
  error?: string | null;
}): ReactElement {
  const [editing, setEditing] = useState(false);
  return (
    <PathBar
      label="Folders"
      items={TRAIL}
      path="Photos/2026"
      editing={editing}
      error={error}
      onFollow={vi.fn()}
      onEdit={() => {
        setEditing(true);
      }}
      onSubmit={onSubmit}
      onCancel={() => {
        setEditing(false);
      }}
    />
  );
}

describe("PathBar", () => {
  it("shows the trail, each step but the last a link", () => {
    const onFollow = vi.fn();
    render(
      <PathBar
        label="Folders"
        items={TRAIL}
        path="Photos/2026"
        editing={false}
        onFollow={onFollow}
        onEdit={vi.fn()}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("link", { name: "Photos" }));
    expect(onFollow).toHaveBeenCalledWith(TRAIL[1], 1);
    expect(screen.getByText("2026")).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("turns into a field holding the path when its empty part is clicked", () => {
    render(<PathHarness onSubmit={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Edit the path" }));
    const field = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Path",
    });

    expect(field).toHaveValue("Photos/2026");
    expect(field).toHaveFocus();
    expect(field.selectionStart).toBe(0);
    expect(field.selectionEnd).toBe("Photos/2026".length);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("goes on Enter with what was typed", () => {
    const onSubmit = vi.fn();
    render(<PathHarness onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole("button", { name: "Edit the path" }));
    const field = screen.getByRole("textbox", { name: "Path" });

    fireEvent.change(field, { target: { value: "Documents\\Taxes" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(onSubmit).toHaveBeenCalledWith("Documents\\Taxes");
  });

  it("gives up on Escape and when the field loses the focus", () => {
    const onSubmit = vi.fn();
    render(<PathHarness onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: "Edit the path" }));
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(
      screen.getByRole("navigation", { name: "Folders" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit the path" }));
    fireEvent.blur(screen.getByRole("textbox"));
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("explains a path that is refused, beside the field", () => {
    render(
      <PathHarness onSubmit={vi.fn()} error="No folder at “Photos/2030”" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Edit the path" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "No folder at “Photos/2030”",
    );
    expect(screen.getByRole("textbox")).toBeInvalid();
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(
      "No folder at “Photos/2030”",
    );
  });
});

describe("StatusBar", () => {
  it("is a named group of short facts, the changing one announced", () => {
    render(
      <StatusBar label="Folder status">
        <StatusBarItem>7 items</StatusBarItem>
        <StatusBarItem announced>2 selected · 1.2 MB</StatusBarItem>
        <StatusBarItem align="end">213 GB free of 930 GB</StatusBarItem>
      </StatusBar>,
    );
    const bar = screen.getByRole("group", { name: "Folder status" });

    expect(within(bar).getByText("7 items")).not.toHaveAttribute("aria-live");
    expect(within(bar).getByText("2 selected · 1.2 MB")).toHaveAttribute(
      "aria-live",
      "polite",
    );
    expect(within(bar).getByText("213 GB free of 930 GB")).toHaveAttribute(
      "data-align",
      "end",
    );
  });
});
