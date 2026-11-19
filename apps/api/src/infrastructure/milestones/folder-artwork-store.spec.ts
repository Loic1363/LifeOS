import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { FolderArtworkStore } from "./folder-artwork-store.js";

const root = mkdtempSync(join(tmpdir(), "lifeos-artwork-"));
const PNG_BYTES = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const SVG_TEXT =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"/>';

function put(folder: string, name: string, content: Uint8Array | string): void {
  mkdirSync(join(root, folder), { recursive: true });
  writeFileSync(join(root, folder, name), content);
}

put("character", "stage-4.png", PNG_BYTES);
put("character", "stage-4-sleep-heavy.png", PNG_BYTES);
put("character", "Notes.txt", "not artwork");
put("character", "stage 5.png", PNG_BYTES);
put("scenes", "stage-1.svg", SVG_TEXT);
put("badges/frames", "running-gold.png", PNG_BYTES);
put("badges/pictograms", "longest-run.svg", SVG_TEXT);
put("chest", "chest.png", PNG_BYTES);
put("chest", "coin.svg", SVG_TEXT);
put("badges", "loose.png", PNG_BYTES);
put("elsewhere", "stage-1.png", PNG_BYTES);
writeFileSync(join(root, "secret.png"), PNG_BYTES);

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("FolderArtworkStore", () => {
  const store = new FolderArtworkStore(root);

  it("lists the PNG and SVG files of the five folders of the contract", async () => {
    const entries = await store.list();

    expect(entries.map((entry) => entry.path)).toEqual([
      "scenes/stage-1.svg",
      "character/stage-4-sleep-heavy.png",
      "character/stage-4.png",
      "badges/frames/running-gold.png",
      "badges/pictograms/longest-run.svg",
      "chest/chest.png",
      "chest/coin.svg",
    ]);
    expect(entries.every((entry) => /^\d+-\d+$/.test(entry.version))).toBe(
      true,
    );
  });

  it("reads a listed file with its media type", async () => {
    const png = await store.read("character/stage-4.png");
    const svg = await store.read("scenes/stage-1.svg");

    expect(png?.mediaType).toBe("image/png");
    expect([...(png?.bytes ?? [])]).toEqual([...PNG_BYTES]);
    expect(svg?.mediaType).toBe("image/svg+xml");
    expect(Buffer.from(svg?.bytes ?? []).toString()).toBe(SVG_TEXT);
  });

  it("reads nothing outside the listed files", async () => {
    expect(await store.read("secret.png")).toBeNull();
    expect(await store.read("character/../secret.png")).toBeNull();
    expect(await store.read("elsewhere/stage-1.png")).toBeNull();
    expect(await store.read("character/Notes.txt")).toBeNull();
    expect(await store.read("character/stage-9.png")).toBeNull();
  });

  it("picks up a file added later without a restart", async () => {
    put("scenes", "stage-2.png", PNG_BYTES);

    expect((await store.list()).map((entry) => entry.path)).toContain(
      "scenes/stage-2.png",
    );
  });

  it("is empty when the folder does not exist", async () => {
    const missing = new FolderArtworkStore(join(root, "nowhere"));

    expect(await missing.list()).toEqual([]);
    expect(await missing.read("character/stage-4.png")).toBeNull();
  });
});

describe("FolderArtworkStore with theme folders", () => {
  const themedRoot = mkdtempSync(join(tmpdir(), "lifeos-artwork-themes-"));
  const store = new FolderArtworkStore(themedRoot);
  const LONGEST_THEME = "a".repeat(40);
  const DARK_PNG_BYTES = new Uint8Array([...PNG_BYTES, 7, 7, 7]);

  function putThemed(
    folder: string,
    name: string,
    content: Uint8Array | string = PNG_BYTES,
  ): void {
    mkdirSync(join(themedRoot, folder), { recursive: true });
    writeFileSync(join(themedRoot, folder, name), content);
  }

  putThemed("character", "stage-4.png");
  putThemed("chest", "chest.png");
  putThemed("pixel-art/scenes", "stage-1.svg", SVG_TEXT);
  putThemed("pixel-art/chest", "coin.png");
  putThemed("default-dark/character", "stage-4.png", DARK_PNG_BYTES);
  putThemed("default-dark/badges/frames", "running-gold.png");
  putThemed("default-dark/badges/pictograms", "longest-run.svg", SVG_TEXT);
  putThemed("default-dark/badges", "loose.png");
  putThemed("default-dark", "stage-1.png");
  putThemed("default-dark/elsewhere", "stage-1.png");
  putThemed("default-dark/character", "Notes.txt", "not artwork");
  putThemed("default-dark/pixel-art/character", "stage-4.png");
  putThemed(`${LONGEST_THEME}/character`, "stage-1.png");
  putThemed(`${LONGEST_THEME}a/character`, "stage-1.png");
  putThemed("Neon-Glow/character", "stage-2.png");
  putThemed("dark_theme/character", "stage-4.png");
  putThemed("dark--theme/character", "stage-4.png");
  putThemed("badges/character", "stage-4.png");
  putThemed("scenes/chest", "chest.png");
  putThemed("character/scenes", "stage-1.png");
  putThemed("chest/character", "stage-4.png");

  afterAll(() => {
    rmSync(themedRoot, { recursive: true, force: true });
  });

  it("lists the shared files first, then each theme folder in name order with its prefix", async () => {
    expect((await store.list()).map((entry) => entry.path)).toEqual([
      "character/stage-4.png",
      "chest/chest.png",
      `${LONGEST_THEME}/character/stage-1.png`,
      "default-dark/character/stage-4.png",
      "default-dark/badges/frames/running-gold.png",
      "default-dark/badges/pictograms/longest-run.svg",
      "pixel-art/scenes/stage-1.svg",
      "pixel-art/chest/coin.png",
    ]);
  });

  it("does not take a folder of the contract, or a name that is not a theme slug, for a theme", async () => {
    const paths = (await store.list()).map((entry) => entry.path);

    expect(
      paths.filter((path) =>
        /^(badges|scenes|character|chest)\/(character|chest|scenes)\//.test(
          path,
        ),
      ),
    ).toEqual([]);
    expect(paths.some((path) => path.startsWith("dark"))).toBe(false);
    expect(paths.some((path) => path.startsWith("Neon-Glow"))).toBe(false);
    expect(paths.some((path) => path.startsWith(`${LONGEST_THEME}a/`))).toBe(
      false,
    );
  });

  it("reads the file of a theme apart from the shared file of the same name", async () => {
    const shared = await store.read("character/stage-4.png");
    const themed = await store.read("default-dark/character/stage-4.png");

    expect([...(shared?.bytes ?? [])]).toEqual([...PNG_BYTES]);
    expect(themed?.mediaType).toBe("image/png");
    expect([...(themed?.bytes ?? [])]).toEqual([...DARK_PNG_BYTES]);
  });

  it("reads nothing of a theme outside its listed files", async () => {
    expect(await store.read("default-dark/stage-1.png")).toBeNull();
    expect(await store.read("default-dark/elsewhere/stage-1.png")).toBeNull();
    expect(await store.read("default-dark/badges/loose.png")).toBeNull();
    expect(await store.read("default-dark/character/Notes.txt")).toBeNull();
    expect(
      await store.read("default-dark/pixel-art/character/stage-4.png"),
    ).toBeNull();
    expect(
      await store.read("default-dark/../character/stage-4.png"),
    ).toBeNull();
    expect(await store.read("dark_theme/character/stage-4.png")).toBeNull();
    expect(await store.read("badges/character/stage-4.png")).toBeNull();
  });

  it("picks up a theme folder added later without a restart", async () => {
    putThemed("sepia/character", "stage-1.png");

    expect((await store.list()).map((entry) => entry.path)).toContain(
      "sepia/character/stage-1.png",
    );
  });
});
