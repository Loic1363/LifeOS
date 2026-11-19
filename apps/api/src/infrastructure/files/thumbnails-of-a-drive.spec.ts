import { readdirSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  folderIn,
  removeFolder,
  temporaryFolder,
  writeIn,
} from "../../../test/files-folders.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { pngPicture, sizeOf } from "../../../test/pictures.js";
import { refusalOf } from "../../../test/refusal.js";
import { FolderThumbnailCache } from "./folder-thumbnail-cache.js";
import { NodeFileStore } from "./node-file-store.js";
import { SharpThumbnailer } from "./sharp-thumbnailer.js";
import {
  DEFAULT_FILES_LIMITS,
  type FilesLimits,
} from "../../application/files/files-limits.js";
import { GetThumbnail } from "../../application/files/get-thumbnail.js";
import type { Thumbnailer } from "../../application/files/thumbnails.js";

const NOW = new Date("2026-11-19T19:00:00.000Z");

class CountingThumbnailer implements Thumbnailer {
  rendered = 0;
  private readonly inner = new SharpThumbnailer();

  render(read: () => Promise<Uint8Array>): Promise<Uint8Array | null> {
    this.rendered += 1;
    return this.inner.render(read);
  }
}

let root: string;
let cache: string;
let thumbnailer: CountingThumbnailer;

beforeEach(() => {
  root = temporaryFolder("thumbnail-root");
  cache = temporaryFolder("thumbnail-cache");
  thumbnailer = new CountingThumbnailer();
});

afterEach(() => {
  removeFolder(root);
  removeFolder(cache);
});

function thumbnails(limits: Partial<FilesLimits> = {}): GetThumbnail {
  return new GetThumbnail(
    new NodeFileStore(root, new FixedClock(NOW)),
    thumbnailer,
    new FolderThumbnailCache(cache, 1_000_000),
    { ...DEFAULT_FILES_LIMITS, ...limits },
  );
}

function cachedFiles(): string[] {
  return readdirSync(cache, { recursive: true, encoding: "utf8" }).filter(
    (name) => name.endsWith(".webp"),
  );
}

describe("GetThumbnail", () => {
  it("renders the thumbnail of a picture on first view", async () => {
    writeIn(
      root,
      "Photos/beach.png",
      await pngPicture({ width: 1280, height: 640 }),
    );

    const thumbnail = await thumbnails().execute("Photos/beach.png");

    expect(await sizeOf(thumbnail)).toEqual({
      format: "webp",
      width: 320,
      height: 160,
    });
  });

  it("keeps it outside the drive and renders it once", async () => {
    writeIn(root, "beach.png", await pngPicture({ width: 640, height: 640 }));

    const first = await thumbnails().execute("beach.png");
    const second = await thumbnails().execute("beach.png");

    expect(thumbnailer.rendered).toBe(1);
    expect(Buffer.compare(first, second)).toBe(0);
    expect(cachedFiles()).toHaveLength(1);
    expect(readdirSync(root)).toEqual(["beach.png"]);
  });

  it("renders it again once the file changed", async () => {
    const file = writeIn(
      root,
      "beach.png",
      await pngPicture({ width: 640, height: 640 }),
    );
    await thumbnails().execute("beach.png");

    writeFileSync(file, await pngPicture({ width: 640, height: 320 }));
    utimesSync(file, NOW, new Date(NOW.getTime() + 60_000));
    const changed = await thumbnails().execute("beach.png");

    expect(thumbnailer.rendered).toBe(2);
    expect(await sizeOf(changed)).toMatchObject({ width: 320, height: 160 });
    expect(cachedFiles()).toHaveLength(2);
  });

  it("answers not found for a file that is not a picture it can draw", async () => {
    writeIn(root, "notes.txt", "abc");
    writeIn(root, "film.mp4", "abc");
    writeIn(root, "logo.svg", "<svg xmlns='http://www.w3.org/2000/svg'/>");
    writeIn(root, "broken.jpg", "not a picture");

    for (const path of ["notes.txt", "film.mp4", "logo.svg", "broken.jpg"]) {
      expect(await refusalOf(thumbnails().execute(path))).toBe("not_found");
    }
    expect(thumbnailer.rendered).toBe(1);
    expect(cachedFiles()).toEqual([]);
  });

  it("answers not found for a picture too large to be drawn, a folder and a missing file", async () => {
    const picture = await pngPicture({ width: 640, height: 640 });
    writeIn(root, "beach.png", picture);
    folderIn(root, "Photos.png");

    expect(
      await refusalOf(
        thumbnails({ thumbnailSourceMaxBytes: picture.length - 1 }).execute(
          "beach.png",
        ),
      ),
    ).toBe("not_found");
    expect(await refusalOf(thumbnails().execute("Photos.png"))).toBe(
      "invalid path: is a folder, not a file",
    );
    expect(await refusalOf(thumbnails().execute("missing.png"))).toBe(
      "not_found",
    );
    expect(await refusalOf(thumbnails().execute("../beach.png"))).toMatch(
      /^invalid path: /,
    );
    expect(thumbnailer.rendered).toBe(0);
  });

  it("never writes the cache inside the drive", async () => {
    writeIn(root, "a/beach.png", await pngPicture({ width: 400, height: 400 }));

    await thumbnails().execute("a/beach.png");

    expect(
      readdirSync(root, { recursive: true, encoding: "utf8" }).toSorted(),
    ).toEqual(["a", join("a", "beach.png")]);
  });
});
