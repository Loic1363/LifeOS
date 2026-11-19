import { readdirSync, statSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { removeFolder, temporaryFolder } from "../../../test/files-folders.js";
import { jpegPicture, pngPicture, sizeOf } from "../../../test/pictures.js";
import type { ThumbnailSource } from "../../application/files/thumbnails.js";
import {
  FolderThumbnailCache,
  thumbnailKeyOf,
} from "./folder-thumbnail-cache.js";
import { SharpThumbnailer, THUMBNAIL_SIDE_PX } from "./sharp-thumbnailer.js";

const SOURCE: ThumbnailSource = {
  path: "Photos/beach.jpg",
  size: 2_400_000,
  modifiedAt: new Date("2026-11-19T18:00:00.000Z"),
};

function cachedFilesIn(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: "utf8" }).filter(
    (name) => name.endsWith(".webp"),
  );
}

describe("SharpThumbnailer", () => {
  const sharpThumbnailer = new SharpThumbnailer();
  const thumbnailer = {
    render: (picture: Uint8Array) =>
      sharpThumbnailer.render(() => Promise.resolve(picture)),
  };

  it("shrinks a picture to fit 320 pixels, as WebP", async () => {
    const thumbnail = await thumbnailer.render(
      await pngPicture({ width: 1600, height: 800 }),
    );

    expect(await sizeOf(thumbnail ?? new Uint8Array())).toEqual({
      format: "webp",
      width: THUMBNAIL_SIDE_PX,
      height: 160,
    });
  });

  it("fits a tall picture by its height", async () => {
    const thumbnail = await thumbnailer.render(
      await jpegPicture({ width: 500, height: 1000 }),
    );

    expect(await sizeOf(thumbnail ?? new Uint8Array())).toMatchObject({
      width: 160,
      height: THUMBNAIL_SIDE_PX,
    });
  });

  it("never enlarges a small picture", async () => {
    const thumbnail = await thumbnailer.render(
      await pngPicture({ width: 40, height: 30 }),
    );

    expect(await sizeOf(thumbnail ?? new Uint8Array())).toMatchObject({
      width: 40,
      height: 30,
    });
  });

  it("turns a picture the way its camera held it", async () => {
    const thumbnail = await thumbnailer.render(
      await jpegPicture({ width: 800, height: 400, orientation: 6 }),
    );

    expect(await sizeOf(thumbnail ?? new Uint8Array())).toMatchObject({
      width: 160,
      height: THUMBNAIL_SIDE_PX,
    });
  });

  it("answers nothing for a file that is not a picture", async () => {
    expect(await thumbnailer.render(Buffer.from("not a picture"))).toBeNull();
    expect(await thumbnailer.render(new Uint8Array())).toBeNull();
  });

  it("reads and draws two pictures at a time, however many are asked for", async () => {
    const picture = await pngPicture({ width: 640, height: 640 });
    let reading = 0;
    let mostAtOnce = 0;
    const read = async (): Promise<Uint8Array> => {
      reading += 1;
      mostAtOnce = Math.max(mostAtOnce, reading);
      await new Promise((resolve) => setTimeout(resolve, 20));
      reading -= 1;
      return picture;
    };

    const thumbnails = await Promise.all(
      Array.from({ length: 6 }, () => sharpThumbnailer.render(read)),
    );

    expect(thumbnails.every((thumbnail) => thumbnail !== null)).toBe(true);
    expect(mostAtOnce).toBe(2);
  });

  it("gives its turn back when a file cannot be read", async () => {
    await expect(
      sharpThumbnailer.render(() => Promise.reject(new Error("unreadable"))),
    ).rejects.toThrow("unreadable");
    await expect(
      sharpThumbnailer.render(() => Promise.reject(new Error("unreadable"))),
    ).rejects.toThrow("unreadable");

    expect(
      await thumbnailer.render(await pngPicture({ width: 40, height: 30 })),
    ).not.toBeNull();
  });
});

describe("FolderThumbnailCache", () => {
  let folder: string;

  beforeEach(() => {
    folder = temporaryFolder("cache");
  });

  afterEach(() => {
    removeFolder(folder);
  });

  it("answers nothing for a picture it has not kept", async () => {
    expect(
      await new FolderThumbnailCache(folder, 1000).find(SOURCE),
    ).toBeNull();
  });

  it("gives back the picture it kept, under a name made of its key", async () => {
    const cache = new FolderThumbnailCache(folder, 1000);

    await cache.keep(SOURCE, Buffer.from("thumbnail"));

    expect(Buffer.from((await cache.find(SOURCE)) ?? []).toString()).toBe(
      "thumbnail",
    );
    const key = thumbnailKeyOf(SOURCE);
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(cachedFilesIn(folder)).toEqual([
      join(key.slice(0, 2), `${key}.webp`),
    ]);
  });

  it("has another key once the file changed its size, its date or its place", async () => {
    const cache = new FolderThumbnailCache(folder, 1000);
    await cache.keep(SOURCE, Buffer.from("thumbnail"));

    const changes: readonly ThumbnailSource[] = [
      { ...SOURCE, size: SOURCE.size + 1 },
      { ...SOURCE, modifiedAt: new Date(SOURCE.modifiedAt.getTime() + 1) },
      { ...SOURCE, path: "Photos/dune.jpg" },
    ];

    for (const changed of changes) {
      expect(thumbnailKeyOf(changed)).not.toBe(thumbnailKeyOf(SOURCE));
      expect(await cache.find(changed)).toBeNull();
    }
  });

  it("removes the pictures used longest ago once it is over its limit", async () => {
    const cache = new FolderThumbnailCache(folder, 3000);
    const sources = Array.from({ length: 4 }, (_, index) => ({
      ...SOURCE,
      path: `Photos/${String(index)}.jpg`,
    }));
    for (const [index, source] of sources.slice(0, 3).entries()) {
      await cache.keep(source, new Uint8Array(1000));
      const key = thumbnailKeyOf(source);
      const used = new Date(Date.UTC(2026, 0, 1 + index));
      utimesSync(join(folder, key.slice(0, 2), `${key}.webp`), used, used);
    }

    await cache.keep(sources[3] ?? SOURCE, new Uint8Array(1000));

    expect(await cache.find(sources[0] ?? SOURCE)).toBeNull();
    expect(await cache.find(sources[1] ?? SOURCE)).toBeNull();
    expect(await cache.find(sources[2] ?? SOURCE)).not.toBeNull();
    expect(await cache.find(sources[3] ?? SOURCE)).not.toBeNull();
    expect(
      cachedFilesIn(folder).reduce(
        (total, name) => total + statSync(join(folder, name)).size,
        0,
      ),
    ).toBeLessThanOrEqual(2700);
  });

  it("counts what an earlier run left in the folder", async () => {
    const earlier = new FolderThumbnailCache(folder, 3000);
    await earlier.keep({ ...SOURCE, path: "a.jpg" }, new Uint8Array(1500));
    await earlier.keep({ ...SOURCE, path: "b.jpg" }, new Uint8Array(1400));

    await new FolderThumbnailCache(folder, 3000).keep(
      { ...SOURCE, path: "c.jpg" },
      new Uint8Array(1000),
    );

    expect(cachedFilesIn(folder).length).toBeLessThan(3);
  });
});
