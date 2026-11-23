import type { FilesPin } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { fileEntry, folderEntry } from "../../../test/fake-files-api";
import { ApiError } from "../../data";
import type { MenuEntry } from "../../ui";
import { availableActions } from "./available-actions";
import {
  canPasteInto,
  clipboardAfterPaste,
  clipboardOf,
  clipboardText,
  isCut,
} from "./clipboard";
import { DEFAULT_ORDER } from "./entry-order";
import {
  blankMenu,
  itemMenu,
  layoutOfMenu,
  orderAfterMenu,
  pinMenu,
  pinsAfterDrop,
  pinsAfterStep,
  sortEntries,
  treeMenu,
  viewEntries,
} from "./entry-menus";
import {
  ancestorsOf,
  type FilesLocation,
  folderLocation,
  fullPlaceOf,
  isSearching,
  locationAbove,
  ROOT_LOCATION,
  searchedFolder,
  TRASH_LOCATION,
} from "./files-location";
import {
  expandedAfterToggle,
  expandedToShow,
  ONLY_THE_ROOT,
  treeOf,
} from "./folder-tree";
import {
  historyAfter,
  historyAfterMove,
  historyOf,
  isHistoryAt,
  locationOfPlace,
  type PageHistory,
  placeBack,
  placeForward,
} from "./page-history";
import { namesAFile, pathOfEntry, pathRefusalText } from "./path-entry";
import { selectionText } from "./status-summary";

function searchOf(
  path: string,
  query: string,
  scope: FilesLocation["scope"] = "drive",
): FilesLocation {
  return { ...folderLocation(path), query, scope };
}

describe("a place on the drive, for the explorer", () => {
  it("lists the folders above a folder, from the root", () => {
    expect(ancestorsOf("")).toEqual([]);
    expect(ancestorsOf("Photos")).toEqual([""]);
    expect(ancestorsOf("Photos/2026/June")).toEqual([
      "",
      "Photos",
      "Photos/2026",
    ]);
  });

  it("names a folder with everything above it", () => {
    expect(fullPlaceOf("")).toBe("Files");
    expect(fullPlaceOf("Photos/2026")).toBe("Files / Photos / 2026");
  });

  it("searches the whole drive unless the folder is asked for", () => {
    expect(isSearching(folderLocation("Photos"))).toBe(false);
    expect(isSearching(searchOf("Photos", "beach"))).toBe(true);
    expect(isSearching({ ...TRASH_LOCATION, query: "beach" })).toBe(false);
    expect(searchedFolder(searchOf("Photos", "beach"))).toBe("");
    expect(searchedFolder(searchOf("Photos", "beach", "folder"))).toBe(
      "Photos",
    );
  });

  it("goes up to the parent, out of a search and out of the trash", () => {
    expect(locationAbove(folderLocation("Photos/2026"))).toEqual(
      folderLocation("Photos"),
    );
    expect(locationAbove(folderLocation("Photos"))).toEqual(ROOT_LOCATION);
    expect(locationAbove(ROOT_LOCATION)).toBeNull();
    expect(locationAbove(searchOf("Photos", "beach"))).toEqual(
      folderLocation("Photos"),
    );
    expect(locationAbove(searchOf("", "beach"))).toEqual(ROOT_LOCATION);
    expect(locationAbove(TRASH_LOCATION)).toEqual(ROOT_LOCATION);
  });
});

describe("the clipboard of the page", () => {
  const cut = clipboardOf("move", ["Photos/a.jpg", "Photos/2026"]);
  const copied = clipboardOf("copy", ["notes.txt"]);

  it("holds nothing when nothing was chosen", () => {
    expect(clipboardOf("move", [])).toBeNull();
    expect(cut).toEqual({
      mode: "move",
      paths: ["Photos/a.jpg", "Photos/2026"],
    });
  });

  it("says what it holds", () => {
    expect(clipboardText(cut)).toBe("2 items to move");
    expect(clipboardText(copied)).toBe("1 item to copy");
    expect(clipboardText(null)).toBeNull();
  });

  it("marks what was cut, not what was copied", () => {
    expect(isCut(cut, "Photos/a.jpg")).toBe(true);
    expect(isCut(cut, "Photos/b.jpg")).toBe(false);
    expect(isCut(copied, "notes.txt")).toBe(false);
    expect(isCut(null, "notes.txt")).toBe(false);
  });

  it("pastes into another folder, never into the folder itself or what is below it", () => {
    expect(canPasteInto(cut, "Documents")).toBe(true);
    expect(canPasteInto(cut, "")).toBe(true);
    expect(canPasteInto(cut, "Photos/2026")).toBe(false);
    expect(canPasteInto(cut, "Photos/2026/June")).toBe(false);
    expect(canPasteInto(cut, "Photos/2026 bis")).toBe(true);
    expect(canPasteInto(null, "Documents")).toBe(false);
  });

  it("does not move items into the folder they are already in, but copies them there", () => {
    expect(canPasteInto(cut, "Photos")).toBe(false);
    expect(canPasteInto(clipboardOf("copy", ["Photos/a.jpg"]), "Photos")).toBe(
      true,
    );
    expect(
      canPasteInto(
        clipboardOf("move", ["Photos/a.jpg", "notes.txt"]),
        "Photos",
      ),
    ).toBe(true);
  });

  it("is emptied by a move and kept by a copy", () => {
    expect(cut === null ? null : clipboardAfterPaste(cut)).toBeNull();
    expect(copied === null ? null : clipboardAfterPaste(copied)).toBe(copied);
  });
});

describe("the history of the page", () => {
  function visited(...locations: FilesLocation[]): PageHistory {
    const [first = ROOT_LOCATION, ...rest] = locations;
    return rest.reduce(
      (history, location) => historyAfterMove(history, location, "open"),
      historyOf(first),
    );
  }

  const pathOf = (history: PageHistory, step: "back" | "forward"): string => {
    const place = step === "back" ? placeBack(history) : placeForward(history);
    return place === null ? "nowhere" : locationOfPlace(place).path;
  };

  it("starts with one place and nowhere to go", () => {
    const history = historyOf(folderLocation("Photos"));

    expect(placeBack(history)).toBeNull();
    expect(placeForward(history)).toBeNull();
  });

  it("goes back through the folders that were opened, then forward again", () => {
    const history = visited(
      ROOT_LOCATION,
      folderLocation("Photos"),
      folderLocation("Photos/2026"),
    );
    const back = historyAfterMove(history, folderLocation("Photos"), "back");

    expect(pathOf(history, "back")).toBe("Photos");
    expect(pathOf(history, "forward")).toBe("nowhere");
    expect(back.places).toHaveLength(3);
    expect(pathOf(back, "back")).toBe("");
    expect(pathOf(back, "forward")).toBe("Photos/2026");
    expect(
      historyAfterMove(back, folderLocation("Photos/2026"), "forward").index,
    ).toBe(2);
  });

  it("forgets what was ahead once another folder is opened", () => {
    const history = historyAfterMove(
      historyAfterMove(
        visited(ROOT_LOCATION, folderLocation("Photos")),
        ROOT_LOCATION,
        "back",
      ),
      folderLocation("Documents"),
      "open",
    );

    expect(history.places.map((place) => place.path)).toEqual([
      "",
      "Documents",
    ]);
    expect(pathOf(history, "forward")).toBe("nowhere");
  });

  it("adds a place when the folder one came from is opened again", () => {
    const history = visited(
      ROOT_LOCATION,
      folderLocation("Photos"),
      ROOT_LOCATION,
    );

    expect(history.places.map((place) => place.path)).toEqual([
      "",
      "Photos",
      "",
    ]);
    expect(pathOf(history, "back")).toBe("Photos");
    expect(pathOf(history, "forward")).toBe("nowhere");
  });

  it("follows the Back and Forward buttons of the browser by the place they lead to", () => {
    const history = visited(
      ROOT_LOCATION,
      folderLocation("Photos"),
      folderLocation("Photos/2026"),
    );
    const back = historyAfter(history, folderLocation("Photos"));
    const forward = historyAfter(back, folderLocation("Photos/2026"));
    const elsewhere = historyAfter(back, folderLocation("Documents"));

    expect(back.index).toBe(1);
    expect(forward.index).toBe(2);
    expect(elsewhere.places.map((place) => place.path)).toEqual([
      "",
      "Photos",
      "Documents",
    ]);
  });

  it("opens a new place when a Back or a Forward leads somewhere else", () => {
    const history = visited(ROOT_LOCATION, folderLocation("Photos"));

    expect(
      historyAfterMove(history, folderLocation("Documents"), "back").places.map(
        (place) => place.path,
      ),
    ).toEqual(["", "Photos", "Documents"]);
    expect(isHistoryAt(history, folderLocation("Photos"))).toBe(true);
    expect(isHistoryAt(history, ROOT_LOCATION)).toBe(false);
  });

  it("does not move for a preview or for the same place", () => {
    const history = visited(ROOT_LOCATION, folderLocation("Photos"));
    const previewing = { ...folderLocation("Photos"), preview: "a.jpg" };

    expect(historyAfter(history, previewing)).toBe(history);
    expect(historyAfterMove(history, previewing, "open")).toBe(history);
  });

  it("keeps one place for a search while its text is typed", () => {
    const history = visited(
      folderLocation("Photos"),
      searchOf("Photos", "b"),
      searchOf("Photos", "be"),
      searchOf("Photos", "beach"),
    );

    expect(history.places.map((place) => place.query)).toEqual(["", "beach"]);
    expect(placeBack(history)).toMatchObject({ path: "Photos", query: "" });
  });

  it("counts the trash and a change of scope as places", () => {
    const history = visited(
      ROOT_LOCATION,
      TRASH_LOCATION,
      searchOf("", "beach"),
      searchOf("", "beach", "folder"),
    );

    expect(history.places.map((place) => place.view)).toEqual([
      "folder",
      "trash",
      "folder",
    ]);
    expect(history.places.at(-1)?.scope).toBe("folder");
  });
});

describe("a typed path", () => {
  it.each([
    ["Photos/2026", "Photos/2026"],
    ["Photos\\2026", "Photos/2026"],
    ["  /Photos//2026/ ", "Photos/2026"],
    ["\\Photos\\ 2026 \\", "Photos/2026"],
    ["", ""],
    ["/", ""],
  ])("reads %j as %j", (typed, path) => {
    expect(pathOfEntry(typed)).toBe(path);
  });

  const refusal = (
    code: ConstructorParameters<typeof ApiError>[1],
    issue?: string,
  ): ApiError =>
    new ApiError(
      400,
      code,
      "The request is invalid",
      issue === undefined ? [] : [{ path: "path", message: issue }],
    );

  it("knows when it names a file", () => {
    expect(namesAFile(refusal("validation_failed", "is not a folder"))).toBe(
      true,
    );
    expect(namesAFile(refusal("validation_failed", "is reserved"))).toBe(false);
    expect(namesAFile(refusal("not_found"))).toBe(false);
    expect(namesAFile(new Error("boom"))).toBe(false);
  });

  it("explains why it is refused", () => {
    expect(pathRefusalText("Photos/2030", refusal("not_found"))).toBe(
      "No folder at “Photos/2030”",
    );
    expect(
      pathRefusalText(
        "a:b",
        refusal("validation_failed", "“a:b” must not contain :"),
      ),
    ).toBe("That path can't be used: “a:b” must not contain :");
    expect(pathRefusalText("x", refusal("validation_failed"))).toBe(
      "That path can't be used",
    );
    expect(pathRefusalText("x", refusal("files_unreachable"))).toBe(
      "The drive can't be reached",
    );
  });
});

describe("the folder tree", () => {
  const loaded = new Map([
    [
      "",
      [
        { name: "Documents", path: "Documents" },
        { name: "Photos", path: "Photos" },
      ],
    ],
    ["Photos", [{ name: "2026", path: "Photos/2026" }]],
    ["Photos/2026", []],
  ]);

  it("opens what leads to a folder, without opening the folder itself", () => {
    expect([...expandedToShow(ONLY_THE_ROOT, "Photos/2026")]).toEqual([
      "",
      "Photos",
    ]);
    expect(expandedToShow(ONLY_THE_ROOT, "")).toBe(ONLY_THE_ROOT);
    expect(expandedToShow(ONLY_THE_ROOT, "Photos")).toBe(ONLY_THE_ROOT);
  });

  it("opens and closes one folder at a time", () => {
    const opened = expandedAfterToggle(ONLY_THE_ROOT, "Photos", true);

    expect([...opened]).toEqual(["", "Photos"]);
    expect([...expandedAfterToggle(opened, "", false)]).toEqual(["Photos"]);
    expect([...ONLY_THE_ROOT]).toEqual([""]);
  });

  it("starts at the drive and shows the folders of what is open", () => {
    const [drive] = treeOf(new Set(["", "Photos"]), loaded);

    expect(drive).toMatchObject({ id: "", label: "Files", expanded: true });
    expect(drive?.children.map((node) => node.label)).toEqual([
      "Documents",
      "Photos",
    ]);
    expect(drive?.children[1]?.children.map((node) => node.id)).toEqual([
      "Photos/2026",
    ]);
    expect(drive?.children[0]?.children).toEqual([]);
  });

  it("keeps the arrow of a folder until it is known to hold no folder", () => {
    const [drive] = treeOf(new Set(["", "Photos", "Photos/2026"]), loaded);
    const [documents, photos] = drive?.children ?? [];

    expect(documents).toMatchObject({ expandable: true, expanded: false });
    expect(photos).toMatchObject({ expandable: true, expanded: true });
    expect(photos?.children[0]).toMatchObject({
      expandable: false,
      expanded: false,
    });
  });

  it("shows the drive closed while its folders are not loaded", () => {
    expect(treeOf(ONLY_THE_ROOT, new Map())[0]).toMatchObject({
      expandable: true,
      expanded: false,
      children: [],
    });
  });
});

describe("the status of a folder", () => {
  it("counts what is checked and adds up the sizes of files", () => {
    expect(selectionText([])).toBeNull();
    expect(selectionText([fileEntry("a.jpg", 1024)])).toBe("1 selected · 1 KB");
    expect(
      selectionText([fileEntry("a.jpg", 1024 ** 2), fileEntry("b.jpg", 512)]),
    ).toBe("2 selected · 1 MB");
  });

  it("gives no size once a folder is checked", () => {
    expect(
      selectionText([fileEntry("a.jpg", 1024), folderEntry("Photos")]),
    ).toBe("2 selected");
  });
});

describe("the actions that apply", () => {
  const base = {
    inTrash: false,
    searching: false,
    folder: "Photos",
    targets: [],
    clipboard: null,
  };
  const enabled = (context: Parameters<typeof availableActions>[0]): string[] =>
    Object.entries(availableActions(context))
      .filter(([, allowed]) => allowed)
      .map(([name]) => name);

  it("are New folder and Upload when nothing is checked", () => {
    expect(enabled(base)).toEqual(["newFolder", "upload"]);
  });

  it("are everything but Paste for one file, and no Download for a folder", () => {
    expect(enabled({ ...base, targets: [fileEntry("Photos/a.jpg")] })).toEqual([
      "newFolder",
      "upload",
      "cut",
      "copy",
      "rename",
      "remove",
      "download",
    ]);
    expect(
      enabled({ ...base, targets: [folderEntry("Photos/2026")] }),
    ).not.toContain("download");
  });

  it("are Cut, Copy and Delete for several items", () => {
    expect(
      enabled({
        ...base,
        targets: [fileEntry("Photos/a.jpg"), fileEntry("Photos/b.jpg")],
      }),
    ).toEqual(["newFolder", "upload", "cut", "copy", "remove"]);
  });

  it("include Paste when the clipboard can go into this folder", () => {
    const clipboard = clipboardOf("move", ["notes.txt"]);

    expect(enabled({ ...base, clipboard })).toContain("paste");
    expect(enabled({ ...base, folder: "", clipboard })).not.toContain("paste");
  });

  it("leave out New folder, Upload and Paste among search results", () => {
    expect(
      enabled({
        ...base,
        searching: true,
        targets: [fileEntry("Photos/a.jpg")],
        clipboard: clipboardOf("copy", ["notes.txt"]),
      }),
    ).toEqual(["cut", "copy", "rename", "remove", "download"]);
  });

  it("are none in the trash", () => {
    expect(
      enabled({ ...base, inTrash: true, targets: [fileEntry("a.jpg")] }),
    ).toEqual([]);
  });
});

describe("the menus", () => {
  const labels = (entries: readonly MenuEntry[]): string[] =>
    entries.map((entry) => (entry.kind === "separator" ? "—" : entry.label));
  const named = (entries: readonly MenuEntry[], label: string) =>
    entries.find((entry) => entry.kind === "action" && entry.label === label);

  it("offer a file everything but Paste and the pin", () => {
    const file = fileEntry("Photos/a.jpg");

    expect(
      labels(
        itemMenu({
          clicked: file,
          targets: [file],
          searching: false,
          pinned: false,
          clipboard: null,
        }),
      ),
    ).toEqual(["Open", "Download", "—", "Cut", "Copy", "Rename", "Delete"]);
  });

  it("offer a folder Paste and the pin, or the way to unpin it", () => {
    const folder = folderEntry("Photos");
    const menu = (pinned: boolean, held: readonly string[]) =>
      itemMenu({
        clicked: folder,
        targets: [folder],
        searching: false,
        pinned,
        clipboard: clipboardOf("move", held),
      });

    expect(labels(menu(false, ["notes.txt"]))).toEqual([
      "Open",
      "—",
      "Cut",
      "Copy",
      "Paste",
      "Rename",
      "Delete",
      "—",
      "Pin to Quick access",
    ]);
    expect(named(menu(false, ["notes.txt"]), "Paste")).toMatchObject({
      disabled: false,
    });
    expect(named(menu(false, []), "Paste")).toMatchObject({ disabled: true });
    expect(named(menu(false, ["Photos"]), "Paste")).toMatchObject({
      disabled: true,
    });
    expect(labels(menu(true, [])).at(-1)).toBe("Unpin from Quick access");
  });

  it("offer several items Cut, Copy and Delete only", () => {
    const targets = [fileEntry("a.jpg"), folderEntry("Photos")];

    expect(
      labels(
        itemMenu({
          clicked: folderEntry("Photos"),
          targets,
          searching: false,
          pinned: false,
          clipboard: null,
        }),
      ),
    ).toEqual(["Cut", "Copy", "Delete"]);
  });

  it("add Open folder for a search result", () => {
    const file = fileEntry("Photos/a.jpg");

    expect(
      labels(
        itemMenu({
          clicked: file,
          targets: [file],
          searching: true,
          pinned: false,
          clipboard: null,
        }),
      ).slice(0, 3),
    ).toEqual(["Open", "Open folder", "Download"]);
  });

  it("offer the empty part of a folder what creates, pastes, sorts and shows", () => {
    const menu = blankMenu({
      actions: availableActions({
        inTrash: false,
        searching: false,
        folder: "",
        targets: [],
        clipboard: null,
      }),
      order: DEFAULT_ORDER,
      layout: "details",
    });

    expect(labels(menu)).toEqual([
      "New folder",
      "Upload",
      "Paste",
      "—",
      "Name",
      "Date modified",
      "Type",
      "Size",
      "—",
      "Ascending",
      "Descending",
      "—",
      "Details",
      "Large icons",
    ]);
    expect(named(menu, "Paste")).toMatchObject({ disabled: true });
    expect(named(menu, "Name")).toMatchObject({ checked: true });
    expect(named(menu, "Details")).toMatchObject({ checked: true });
  });

  it("change the order and the view from what was chosen", () => {
    const [, modified] = sortEntries(DEFAULT_ORDER);
    const byDate = orderAfterMenu(DEFAULT_ORDER, modified?.id ?? "");

    expect(byDate).toEqual({ column: "modified", direction: "ascending" });
    expect(orderAfterMenu(byDate, "direction:descending")).toEqual({
      column: "modified",
      direction: "descending",
    });
    expect(orderAfterMenu(byDate, "view:icons")).toBe(byDate);
    expect(layoutOfMenu("view:icons")).toBe("icons");
    expect(layoutOfMenu("view:mosaic")).toBeNull();
    expect(layoutOfMenu("sort:name")).toBeNull();
    expect(labels(viewEntries("icons", true))).toEqual([
      "Details",
      "Large icons",
      "—",
      "Navigation pane",
    ]);
    expect(named(viewEntries("icons", false), "Navigation pane")).toMatchObject(
      {
        checked: false,
      },
    );
  });

  it("offer a folder of the tree no rename, and the drive only Open and Paste", () => {
    expect(
      labels(treeMenu({ path: "Photos", pinned: false, clipboard: null })),
    ).toEqual([
      "Open",
      "—",
      "Cut",
      "Copy",
      "Paste",
      "Delete",
      "—",
      "Pin to Quick access",
    ]);
    expect(
      labels(treeMenu({ path: "", pinned: false, clipboard: null })),
    ).toEqual(["Open", "Paste"]);
    expect(
      labels(treeMenu({ path: "Photos", pinned: true, clipboard: null })).at(
        -1,
      ),
    ).toBe("Unpin from Quick access");
  });

  const PINS: readonly FilesPin[] = [
    { id: 1, name: "Photos", path: "Photos" },
    { id: 2, name: "Documents", path: "Documents" },
    { id: 3, name: "2026", path: "Photos/2026" },
  ];

  it("offer a pin its place in the list, and the way out of it", () => {
    const menu = (index: number) =>
      pinMenu({
        pin: PINS[index] ?? { id: 0, name: "Missing", path: "Missing" },
        pins: PINS,
        clipboard: null,
      });

    expect(labels(menu(1))).toEqual([
      "Open",
      "Paste",
      "—",
      "Move up",
      "Move down",
      "—",
      "Unpin from Quick access",
    ]);
    expect(named(menu(0), "Move up")).toMatchObject({ disabled: true });
    expect(named(menu(0), "Move down")).toMatchObject({ disabled: false });
    expect(named(menu(2), "Move down")).toMatchObject({ disabled: true });
  });

  it("move a pin by one step, or before the pin it is dropped on", () => {
    expect(pinsAfterStep(PINS, 3, -1)).toEqual([1, 3, 2]);
    expect(pinsAfterStep(PINS, 1, 1)).toEqual([2, 1, 3]);
    expect(pinsAfterStep(PINS, 1, -1)).toEqual([1, 2, 3]);
    expect(pinsAfterStep(PINS, 9, 1)).toEqual([1, 2, 3]);
    expect(pinsAfterDrop(PINS, 3, 1)).toEqual([3, 1, 2]);
    expect(pinsAfterDrop(PINS, 1, 3)).toEqual([2, 1, 3]);
    expect(pinsAfterDrop(PINS, 2, 2)).toEqual([1, 2, 3]);
    expect(pinsAfterDrop(PINS, 9, 1)).toEqual([1, 2, 3]);
  });
});
