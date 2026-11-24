import { describe, expect, it } from "vitest";
import { relative } from "../../../test/files-folders.js";
import {
  type Pin,
  QUICK_ACCESS_MAX,
  isCompleteOrder,
  isQuickAccessFull,
  pinnedAt,
  pinsAfterMove,
} from "./quick-access.js";
import { formatRelativePath } from "./relative-path.js";

function pins(...paths: string[]): readonly Pin[] {
  return paths.map((path, index) => ({ id: index + 1, path: relative(path) }));
}

function written(moved: readonly Pin[]): readonly string[] {
  return moved.map(
    (pin) => `${String(pin.id)}: ${formatRelativePath(pin.path)}`,
  );
}

describe("a pinned folder", () => {
  it("is found by its path, whatever the case", () => {
    const pinned = pins("Photos/2026", "Documents");

    expect(pinnedAt(pinned, relative("photos/2026"), "ignored")?.id).toBe(1);
    expect(pinnedAt(pinned, relative("Documents"), "ignored")?.id).toBe(2);
    expect(pinnedAt(pinned, relative("Photos"), "ignored")).toBeNull();
    expect(
      pinnedAt(pinned, relative("Photos/2026/June"), "ignored"),
    ).toBeNull();
  });
});

describe("a pinned folder on a drive where case matters", () => {
  it("is found by its exact path only", () => {
    const pinned = pins("Photos/2026", "photos/2026");

    expect(pinnedAt(pinned, relative("Photos/2026"), "significant")?.id).toBe(
      1,
    );
    expect(pinnedAt(pinned, relative("photos/2026"), "significant")?.id).toBe(
      2,
    );
    expect(pinnedAt(pinned, relative("PHOTOS/2026"), "significant")).toBeNull();
  });

  it("follows its own folder and not the folder of another case", () => {
    const change = pinsAfterMove(
      pins("Photos/2026", "photos/2026"),
      relative("photos"),
      relative("Pictures"),
      "significant",
    );

    expect(written(change.moved)).toEqual(["2: Pictures/2026"]);
    expect(change.dropped).toEqual([]);
  });

  it("keeps a pin that arrives beside a pin of another case", () => {
    const change = pinsAfterMove(
      pins("Old/Photos", "photos"),
      relative("Old/Photos"),
      relative("Photos"),
      "significant",
    );

    expect(written(change.moved)).toEqual(["1: Photos"]);
    expect(change.dropped).toEqual([]);
  });
});

describe("the size of Quick access", () => {
  it("is full at 50 folders", () => {
    const paths = Array.from(
      { length: QUICK_ACCESS_MAX },
      (_, index) => `Folder ${String(index)}`,
    );

    expect(QUICK_ACCESS_MAX).toBe(50);
    expect(isQuickAccessFull(pins(...paths))).toBe(true);
    expect(isQuickAccessFull(pins(...paths.slice(1)))).toBe(false);
  });
});

describe("the order of the pins", () => {
  const pinned = pins("A", "B", "C");

  it("names every pin once", () => {
    expect(isCompleteOrder(pinned, [3, 1, 2])).toBe(true);
    expect(isCompleteOrder([], [])).toBe(true);
  });

  it.each([
    ["a pin is missing", [3, 1]],
    ["a pin is named twice", [3, 1, 1]],
    ["a pin is unknown", [3, 1, 4]],
    ["a pin is added", [3, 1, 2, 4]],
  ])("is refused when %s", (_, ids) => {
    expect(isCompleteOrder(pinned, ids)).toBe(false);
  });
});

describe("the pins after a folder moved", () => {
  it("follow the folder itself", () => {
    const change = pinsAfterMove(
      pins("Photos", "Documents"),
      relative("Photos"),
      relative("Pictures"),
      "ignored",
    );

    expect(written(change.moved)).toEqual(["1: Pictures"]);
    expect(change.dropped).toEqual([]);
  });

  it("follow a parent that was renamed or moved", () => {
    const change = pinsAfterMove(
      pins("Photos/2026/June", "Photos/2026", "Photos 2", "Documents"),
      relative("Photos"),
      relative("Archive/Pictures"),
      "ignored",
    );

    expect(written(change.moved)).toEqual([
      "1: Archive/Pictures/2026/June",
      "2: Archive/Pictures/2026",
    ]);
  });

  it("follow a folder whose name changed by its case only", () => {
    const change = pinsAfterMove(
      pins("photos/2026"),
      relative("photos"),
      relative("Photos"),
      "ignored",
    );

    expect(written(change.moved)).toEqual(["1: Photos/2026"]);
    expect(change.dropped).toEqual([]);
  });

  it("leave the other pins alone", () => {
    const change = pinsAfterMove(
      pins("Documents", "Music"),
      relative("Photos"),
      relative("Pictures"),
      "ignored",
    );

    expect(change).toEqual({ moved: [], dropped: [] });
  });

  it("drop the pin that arrives where another pin already points", () => {
    const change = pinsAfterMove(
      pins("Old/Photos", "Photos", "Old/Photos/2026"),
      relative("Old/Photos"),
      relative("Photos"),
      "ignored",
    );

    expect(written(change.moved)).toEqual(["3: Photos/2026"]);
    expect(change.dropped).toEqual([1]);
  });
});
