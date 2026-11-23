import { describe, expect, it } from "vitest";
import { fileEntry, folderEntry } from "../../../test/fake-files-api";
import { ApiError } from "../../data";
import { defaultScale } from "../../style";
import { droppedFilesOf } from "./dropped-files";
import {
  DEFAULT_ORDER,
  orderAfterChoosing,
  orderedEntries,
} from "./entry-order";
import { detailText, sizeText } from "./file-kinds";
import {
  isInside,
  joinPath,
  nameOf,
  parentOf,
  placeOf,
  segmentsOf,
  trailOf,
} from "./files-location";
import { messageOfFilesError, tooManyAttemptsText } from "./files-messages";
import { actionsFor } from "./item-actions";
import {
  fractionOf,
  isUploading,
  nextToSend,
  type UploadItem,
  uploadsAfter,
  uploadsHeading,
} from "./upload-queue";
import {
  defaultViewPreferences,
  readViewPreferences,
  VIEW_PREFERENCES_KEY,
  viewBoundsOf,
  writeViewPreferences,
} from "./view-preferences";

describe("a place on the drive", () => {
  it("splits and joins paths, the root being empty", () => {
    expect(segmentsOf("")).toEqual([]);
    expect(segmentsOf("Photos/2026")).toEqual(["Photos", "2026"]);
    expect(joinPath("", "Photos")).toBe("Photos");
    expect(joinPath("Photos", "2026")).toBe("Photos/2026");
    expect(parentOf("Photos/2026/beach.jpg")).toBe("Photos/2026");
    expect(parentOf("Photos")).toBe("");
    expect(nameOf("Photos/2026/beach.jpg")).toBe("beach.jpg");
  });

  it("lists the steps from the root to a folder", () => {
    expect(trailOf("")).toEqual([{ label: "Files", path: "" }]);
    expect(trailOf("Photos/2026")).toEqual([
      { label: "Files", path: "" },
      { label: "Photos", path: "Photos" },
      { label: "2026", path: "Photos/2026" },
    ]);
  });

  it("names the folder that holds an item", () => {
    expect(placeOf("beach.jpg")).toBe("Files");
    expect(placeOf("Photos/2026/beach.jpg")).toBe("Files / Photos / 2026");
  });

  it("knows a folder and what lies inside it, not its namesakes", () => {
    expect(isInside("Photos", "Photos")).toBe(true);
    expect(isInside("Photos/2026", "Photos")).toBe(true);
    expect(isInside("Photos 2", "Photos")).toBe(false);
  });
});

describe("the order of a folder", () => {
  const entries = [
    fileEntry("b.txt", 300, "2026-11-01T10:00:00.000Z"),
    folderEntry("Zoo"),
    fileEntry("a10.jpg", 20, "2026-11-03T10:00:00.000Z"),
    fileEntry("a2.jpg", 5000, "2026-11-02T10:00:00.000Z"),
    folderEntry("Alpha"),
  ];
  const names = (order: Parameters<typeof orderedEntries>[1]): string[] =>
    orderedEntries(entries, order).map((entry) => entry.name);

  it("puts folders first and reads numbers in names as numbers", () => {
    expect(names(DEFAULT_ORDER)).toEqual([
      "Alpha",
      "Zoo",
      "a2.jpg",
      "a10.jpg",
      "b.txt",
    ]);
  });

  it("keeps folders first when the order is reversed", () => {
    expect(names({ column: "name", direction: "descending" })).toEqual([
      "Zoo",
      "Alpha",
      "b.txt",
      "a10.jpg",
      "a2.jpg",
    ]);
  });

  it("orders by size, by date and by kind", () => {
    expect(names({ column: "size", direction: "descending" }).slice(2)).toEqual(
      ["a2.jpg", "b.txt", "a10.jpg"],
    );
    expect(
      names({ column: "modified", direction: "ascending" }).slice(2),
    ).toEqual(["b.txt", "a2.jpg", "a10.jpg"]);
    expect(names({ column: "kind", direction: "ascending" }).slice(2)).toEqual([
      "a2.jpg",
      "a10.jpg",
      "b.txt",
    ]);
  });

  it("starts a new column ascending and flips the current one", () => {
    expect(orderAfterChoosing(DEFAULT_ORDER, "size")).toEqual({
      column: "size",
      direction: "ascending",
    });
    expect(orderAfterChoosing(DEFAULT_ORDER, "name")).toEqual({
      column: "name",
      direction: "descending",
    });
  });

  it("writes a size and a date, and no size for a folder", () => {
    expect(sizeText(fileEntry("a.jpg", 2_400_000))).toBe("2.3 MB");
    expect(sizeText(folderEntry("Photos"))).toBe("—");
    expect(detailText(folderEntry("Photos"))).not.toContain("·");
    expect(detailText(fileEntry("a.jpg", 2048))).toMatch(/^2 KB · /);
  });
});

describe("the actions on a selection", () => {
  const labels = (...entries: Parameters<typeof actionsFor>[0]): string[] =>
    actionsFor(entries).map((choice) => choice.label);

  it("offers everything for one file, no download for a folder or for several", () => {
    expect(labels(fileEntry("a.txt"))).toEqual([
      "Download",
      "Rename",
      "Move",
      "Copy",
      "Delete",
    ]);
    expect(labels(folderEntry("Photos"))).toEqual([
      "Rename",
      "Move",
      "Copy",
      "Pin to Quick access",
      "Delete",
    ]);
    expect(labels(fileEntry("a.txt"), fileEntry("b.txt"))).toEqual([
      "Move",
      "Copy",
      "Delete",
    ]);
    expect(labels()).toEqual([]);
  });

  it("offers to pin a folder, or to unpin it once it is pinned", () => {
    const photos = folderEntry("Photos");
    const offered = (pinned: readonly string[]): string[] =>
      actionsFor([photos], new Set(pinned)).map((choice) => choice.action);

    expect(offered([])).toEqual(["rename", "move", "copy", "pin", "delete"]);
    expect(offered(["Photos"])).toEqual([
      "rename",
      "move",
      "copy",
      "unpin",
      "delete",
    ]);
    expect(
      actionsFor([photos, folderEntry("Documents")]).map(
        (choice) => choice.action,
      ),
    ).toEqual(["move", "copy", "delete"]);
  });
});

describe("the upload queue", () => {
  const added = uploadsAfter([], {
    kind: "added",
    uploads: [
      { id: 1, name: "a.bin", folder: "", totalBytes: 100 },
      { id: 2, name: "b.bin", folder: "Photos", totalBytes: 50 },
    ],
  });
  const stateOf = (items: readonly UploadItem[], id: number): string =>
    items.find((item) => item.id === id)?.state ?? "missing";

  it("sends one file at a time, in the order they were added", () => {
    expect(nextToSend(added)?.id).toBe(1);
    const started = uploadsAfter(added, { kind: "started", id: 1 });
    expect(nextToSend(started)).toBeNull();
    const finished = uploadsAfter(started, { kind: "finished", id: 1 });
    expect(nextToSend(finished)?.id).toBe(2);
    expect(uploadsHeading(started)).toBe("Uploading 1 of 2");
    expect(uploadsHeading(finished)).toBe("Uploading 2 of 2");
  });

  it("follows the progress of the file being sent", () => {
    const started = uploadsAfter(added, { kind: "started", id: 1 });
    const half = uploadsAfter(started, {
      kind: "progressed",
      id: 1,
      sentBytes: 50,
      totalBytes: 100,
    });
    expect(half.map(fractionOf)).toEqual([0.5, 0]);
    const ignored = uploadsAfter(half, {
      kind: "progressed",
      id: 2,
      sentBytes: 10,
      totalBytes: 50,
    });
    expect(ignored[1]?.sentBytes).toBe(0);
  });

  it("ends an upload once: done, failed with its reason, or cancelled", () => {
    const started = uploadsAfter(added, { kind: "started", id: 1 });
    const failed = uploadsAfter(started, {
      kind: "failed",
      id: 1,
      error: "The drive is full",
    });
    expect(failed[0]).toMatchObject({
      state: "failed",
      error: "The drive is full",
    });
    expect(stateOf(uploadsAfter(failed, { kind: "cancelled", id: 1 }), 1)).toBe(
      "failed",
    );
    const cancelled = uploadsAfter(failed, { kind: "cancelled", id: 2 });
    expect(stateOf(cancelled, 2)).toBe("cancelled");
    expect(isUploading(cancelled)).toBe(false);
    expect(uploadsHeading(cancelled)).toBe("0 uploaded, 1 failed");
  });

  it("sums up finished uploads and clears them", () => {
    const done = uploadsAfter(
      uploadsAfter(added, { kind: "finished", id: 1 }),
      { kind: "finished", id: 2 },
    );
    expect(uploadsHeading(done)).toBe("2 files uploaded");
    expect(uploadsHeading(done.slice(0, 1))).toBe("1 file uploaded");
    expect(done.map(fractionOf)).toEqual([1, 1]);
    expect(uploadsAfter(done, { kind: "cleared" })).toEqual([]);
    const oneLeft = uploadsAfter(added, { kind: "finished", id: 1 });
    expect(uploadsAfter(oneLeft, { kind: "cleared" })).toHaveLength(1);
  });
});

describe("the view kept per browser", () => {
  const BOUNDS = viewBoundsOf(defaultScale.sizesPx);
  const INITIAL = defaultViewPreferences(BOUNDS);

  function memory(initial?: string): Pick<Storage, "getItem" | "setItem"> & {
    value: string | null;
  } {
    const storage = {
      value: initial ?? null,
      getItem: (): string | null => storage.value,
      setItem: (_: string, value: string): void => {
        storage.value = value;
      },
    };
    return storage;
  }

  it("starts as details, with the navigation pane and without the preview pane", () => {
    expect(INITIAL).toEqual({
      layout: "details",
      showHidden: false,
      navigation: { shown: true, width: 248 },
      preview: { shown: false, width: 360 },
      columns: { name: 420, modified: 176, kind: 128, size: 96, place: 260 },
    });
    expect(readViewPreferences(BOUNDS, memory())).toEqual(INITIAL);
    expect(readViewPreferences(BOUNDS, null)).toEqual(INITIAL);
    expect(VIEW_PREFERENCES_KEY).toBe("lifeos.files.view");
  });

  it("takes its sizes and their bounds from the scale of the theme", () => {
    expect(BOUNDS.navigation).toEqual({ initial: 248, min: 176, max: 480 });
    expect(BOUNDS.preview).toEqual({ initial: 360, min: 240, max: 720 });
    expect(BOUNDS.columns.size).toEqual({ initial: 96, min: 64, max: 1760 });
  });

  it("reads back what was written", () => {
    const storage = memory();
    const chosen = {
      layout: "icons" as const,
      showHidden: true,
      navigation: { shown: false, width: 300 },
      preview: { shown: true, width: 500 },
      columns: { ...INITIAL.columns, name: 600, size: 80 },
    };

    writeViewPreferences(chosen, storage);

    expect(readViewPreferences(BOUNDS, storage)).toEqual(chosen);
  });

  it("still reads what the first Files page stored", () => {
    expect(
      readViewPreferences(
        BOUNDS,
        memory('{"layout":"grid","showHidden":true}'),
      ),
    ).toEqual({ ...INITIAL, layout: "icons", showHidden: true });
    expect(
      readViewPreferences(BOUNDS, memory('{"layout":"list"}')).layout,
    ).toBe("details");
  });

  it("keeps a stored size inside its bounds and replaces what is not a size", () => {
    const stored = readViewPreferences(
      BOUNDS,
      memory(
        JSON.stringify({
          navigation: { shown: true, width: 9000 },
          preview: { shown: "yes", width: 10 },
          columns: { name: "wide", size: 12.6, kind: null },
        }),
      ),
    );

    expect(stored.navigation).toEqual({ shown: true, width: 480 });
    expect(stored.preview).toEqual({ shown: false, width: 240 });
    expect(stored.columns).toEqual({ ...INITIAL.columns, size: 64 });
  });

  it("falls back on unreadable content and survives a storage that throws", () => {
    expect(readViewPreferences(BOUNDS, memory("{oops"))).toEqual(INITIAL);
    expect(readViewPreferences(BOUNDS, memory('"grid"'))).toEqual(INITIAL);
    expect(
      readViewPreferences(BOUNDS, memory('{"layout":"mosaic"}')).layout,
    ).toBe("details");
    const broken = {
      getItem: (): string => {
        throw new Error("blocked");
      },
      setItem: (): void => {
        throw new Error("blocked");
      },
    };
    expect(readViewPreferences(BOUNDS, broken)).toEqual(INITIAL);
    expect(() => {
      writeViewPreferences(INITIAL, broken);
    }).not.toThrow();
  });
});

describe("what was dropped on the page", () => {
  const file = (name: string): File => new File(["x"], name);
  const item = (dropped: File, isDirectory: boolean) => ({
    kind: "file",
    getAsFile: () => dropped,
    webkitGetAsEntry: () => ({ isDirectory }),
  });

  it("takes the files and counts the folders it leaves out", () => {
    const photo = file("a.jpg");
    const dropped = droppedFilesOf({
      files: [photo, file("Holidays")],
      items: [item(photo, false), item(file("Holidays"), true)],
    });
    expect(dropped.files).toEqual([photo]);
    expect(dropped.skippedFolders).toBe(1);
  });

  it("takes the file list as it is when the browser gives no items", () => {
    const photo = file("a.jpg");
    expect(droppedFilesOf({ files: [photo] })).toEqual({
      files: [photo],
      skippedFolders: 0,
    });
  });
});

describe("the words for a refusal", () => {
  const refusal = (
    code: ConstructorParameters<typeof ApiError>[1],
    message = "",
    issue?: string,
  ): ApiError =>
    new ApiError(
      400,
      code,
      message,
      issue === undefined ? [] : [{ path: "name", message: issue }],
    );

  it("repeats the reason of a conflict and of a refused name", () => {
    expect(
      messageOfFilesError(refusal("conflict", "“a.txt” already exists here")),
    ).toBe("“a.txt” already exists here");
    expect(
      messageOfFilesError(
        refusal("validation_failed", "The request is invalid", "is reserved"),
      ),
    ).toBe("That can't be done: is reserved");
  });

  it("names the limit, the full drive and the unreachable drive", () => {
    expect(messageOfFilesError(refusal("too_large"))).toBe(
      "Too large: the limit is 10 GB per file",
    );
    expect(messageOfFilesError(refusal("no_space"))).toBe("The drive is full");
    expect(messageOfFilesError(refusal("files_unreachable"))).toBe(
      "The drive can't be reached",
    );
    expect(messageOfFilesError(new Error("boom"))).toBe(
      "Something went wrong. Try again.",
    );
  });

  it("says how long to wait after too many wrong passwords", () => {
    expect(tooManyAttemptsText(30)).toBe(
      "Too many wrong passwords. Try again in 30 s.",
    );
    expect(tooManyAttemptsText(null)).toBe(
      "Too many wrong passwords. Try again later.",
    );
  });
});
