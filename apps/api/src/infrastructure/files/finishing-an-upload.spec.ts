import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FixedClock } from "../../../test/fixed-clock.js";
import { removeFolder, temporaryFolder } from "../../../test/files-folders.js";
import { refusalOf } from "../../../test/refusal.js";
import { SequenceIds } from "../../../test/sequence-ids.js";
import { ChangeFiles } from "../../application/files/change-files.js";
import { DEFAULT_FILES_LIMITS } from "../../application/files/files-limits.js";
import { NodeFileStore, type NodeFileStoreOptions } from "./node-file-store.js";

const renaming = vi.hoisted(() => ({
  delayMs: 0,
  held: false,
  release: (): void => undefined,
}));

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...actual,
    rename: async (from: string, to: string): Promise<void> => {
      if (renaming.held) {
        await new Promise<void>((resolve) => {
          renaming.release = resolve;
        });
      }
      await actual.rename(from, to);
      await new Promise((resolve) => setTimeout(resolve, renaming.delayMs));
    },
  };
});

const SHORT_LIMIT_MS = 100;
const SLOWER_THAN_THE_SHORT_LIMIT_MS = 300;
const NOW = new Date("2026-11-24T15:00:00.000Z");
const CONTENT = new Uint8Array([1, 2, 3, 4]);

let root: string;
let slowFinishes: [string, number][];

beforeEach(() => {
  root = temporaryFolder("finishing");
  slowFinishes = [];
  renaming.delayMs = 0;
  renaming.held = false;
});

afterEach(() => {
  renaming.release();
  removeFolder(root);
});

function changing(options: NodeFileStoreOptions = {}): ChangeFiles {
  const store = new NodeFileStore(root, new FixedClock(NOW), {
    callLimitMs: SHORT_LIMIT_MS,
    onSlowFinish: (name, durationMs) => {
      slowFinishes.push([name, durationMs]);
    },
    ...options,
  });
  return new ChangeFiles(
    store,
    new FixedClock(NOW),
    new SequenceIds(),
    DEFAULT_FILES_LIMITS,
    { entryMoved: () => Promise.resolve() },
  );
}

async function* body(): AsyncGenerator<Uint8Array> {
  await Promise.resolve();
  yield CONTENT;
}

function upload(change: ChangeFiles, name = "large.bin") {
  return change.upload({
    folder: "",
    name,
    declaredBytes: CONTENT.length,
    source: body(),
  });
}

function parts(): string[] {
  return readdirSync(join(root, ".lifeos-trash", "uploads"));
}

function pause(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

describe("the final step of an upload", () => {
  it("places the file even when it is slower than the limit of ordinary calls", async () => {
    renaming.delayMs = SLOWER_THAN_THE_SHORT_LIMIT_MS;

    const entry = await upload(changing());

    expect(entry).toMatchObject({
      name: "large.bin",
      path: "large.bin",
      size: 4,
    });
    expect(readFileSync(join(root, "large.bin"))).toEqual(Buffer.from(CONTENT));
    expect(parts()).toEqual([]);
  });

  it("tells how long a slow final step took, naming the file only", async () => {
    renaming.delayMs = SLOWER_THAN_THE_SHORT_LIMIT_MS;

    await upload(changing());

    expect(slowFinishes).toHaveLength(1);
    const [name, durationMs] = slowFinishes[0] ?? ["", 0];
    expect(name).toBe("large.bin");
    expect(durationMs).toBeGreaterThanOrEqual(SLOWER_THAN_THE_SHORT_LIMIT_MS);
  });

  it("says nothing of a final step that is quick", async () => {
    await upload(changing());

    expect(slowFinishes).toEqual([]);
  });

  it("still gives up after the limit of the final step, and deletes nothing", async () => {
    renaming.held = true;
    const started = Date.now();

    expect(await refusalOf(upload(changing({ finishingLimitMs: 400 })))).toBe(
      "unreachable",
    );
    expect(Date.now() - started).toBeLessThan(2000);
    renaming.held = false;
    renaming.release();
    await pause(200);
    expect(readFileSync(join(root, "large.bin"))).toEqual(Buffer.from(CONTENT));
  });
});

describe("an ordinary request on a drive that stops answering", () => {
  it("is still refused within the short limit", async () => {
    writeFileSync(join(root, "notes.txt"), "kept");
    renaming.held = true;
    const started = Date.now();

    expect(await refusalOf(changing().rename("notes.txt", "todo.txt"))).toBe(
      "unreachable",
    );
    expect(Date.now() - started).toBeLessThan(SHORT_LIMIT_MS + 900);
  });

  it("never deletes an item whose rename finished after the limit", async () => {
    writeFileSync(join(root, "notes.txt"), "kept");
    renaming.delayMs = SLOWER_THAN_THE_SHORT_LIMIT_MS;

    expect(await refusalOf(changing().rename("notes.txt", "todo.txt"))).toBe(
      "unreachable",
    );
    await pause(SLOWER_THAN_THE_SHORT_LIMIT_MS + 200);

    expect(existsSync(join(root, "notes.txt"))).toBe(false);
    expect(readFileSync(join(root, "todo.txt"), "utf8")).toBe("kept");
  });
});
