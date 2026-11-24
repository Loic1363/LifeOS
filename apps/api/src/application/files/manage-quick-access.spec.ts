import { describe, expect, it } from "vitest";
import { FakeQuickAccessRepository } from "../../../test/fake-quick-access-repository.js";
import {
  type NameCase,
  type RelativePath,
  isSamePath,
  nameOf,
  parseRelativePath,
} from "../../domain/files/relative-path.js";
import type { FileStore, StoredEntry } from "./file-store.js";
import { ManageQuickAccess } from "./manage-quick-access.js";

const MODIFIED = new Date("2026-11-23T20:00:00.000Z");

function relative(text: string): RelativePath {
  const parsed = parseRelativePath(text);
  if (!parsed.ok) {
    throw new Error(`${text} should be a relative path`);
  }
  return parsed.value;
}

function unused(): Promise<never> {
  return Promise.reject(new Error("not used by Quick access"));
}

function driveOf(nameCase: NameCase, folders: readonly string[]): FileStore {
  const known = folders.map(relative);
  return {
    entry: (path): Promise<StoredEntry | null> => {
      const found = known.find((folder) => isSamePath(folder, path, nameCase));
      return Promise.resolve(
        found === undefined
          ? null
          : {
              name: nameOf(found),
              path: found,
              folder: true,
              size: null,
              modifiedAt: MODIFIED,
            },
      );
    },
    nameCase: () => Promise.resolve(nameCase),
    list: unused,
    names: unused,
    space: unused,
    createFolder: unused,
    ensureFolder: unused,
    rename: unused,
    copy: unused,
    read: () => ({ [Symbol.asyncIterator]: () => ({ next: unused }) }),
    readWhole: unused,
    write: unused,
    receive: unused,
    discard: unused,
    placeUpload: unused,
  };
}

function pinnedPaths(pins: readonly { readonly path: string }[]): string[] {
  return pins.map((pin) => pin.path);
}

describe("Quick access on a drive that ignores case", () => {
  it("keeps one pin for a folder pinned twice, whatever the case", async () => {
    const quickAccess = new ManageQuickAccess(
      driveOf("ignored", ["Documents"]),
      new FakeQuickAccessRepository(),
    );

    await quickAccess.pin("Documents");

    expect(pinnedPaths(await quickAccess.pin("DOCUMENTS"))).toEqual([
      "Documents",
    ]);
  });

  it("follows a folder renamed by its case only", async () => {
    const quickAccess = new ManageQuickAccess(
      driveOf("ignored", ["photos/2026"]),
      new FakeQuickAccessRepository(),
    );
    await quickAccess.pin("photos/2026");

    await quickAccess.entryMoved(relative("photos"), relative("Photos"));

    expect(pinnedPaths(await quickAccess.list())).toEqual(["Photos/2026"]);
  });
});

describe("Quick access on a drive where case matters", () => {
  it("pins two folders whose names differ by their case only", async () => {
    const quickAccess = new ManageQuickAccess(
      driveOf("significant", ["Documents", "documents"]),
      new FakeQuickAccessRepository(),
    );

    await quickAccess.pin("Documents");
    await quickAccess.pin("Documents");

    expect(pinnedPaths(await quickAccess.pin("documents"))).toEqual([
      "Documents",
      "documents",
    ]);
  });

  it("refuses a case that names no folder", async () => {
    const quickAccess = new ManageQuickAccess(
      driveOf("significant", ["Documents"]),
      new FakeQuickAccessRepository(),
    );

    await expect(quickAccess.pin("DOCUMENTS")).rejects.toMatchObject({
      refusal: "not_found",
    });
  });

  it("moves only the pins of the folder that moved", async () => {
    const quickAccess = new ManageQuickAccess(
      driveOf("significant", ["Photos/2026", "photos/2026"]),
      new FakeQuickAccessRepository(),
    );
    await quickAccess.pin("Photos/2026");
    await quickAccess.pin("photos/2026");

    await quickAccess.entryMoved(relative("photos"), relative("Pictures"));

    expect(pinnedPaths(await quickAccess.list())).toEqual([
      "Photos/2026",
      "Pictures/2026",
    ]);
  });
});
