import {
  existsSync,
  readFileSync,
  readdirSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import {
  apiErrorResponseSchema,
  filesEntriesResponseSchema,
  filesEntrySchema,
  filesListResponseSchema,
  filesSearchResponseSchema,
  filesTextResponseSchema,
  filesTrashResponseSchema,
  filesTrashedResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { folderIn, writeIn } from "../../../test/files-folders.js";
import {
  FILES_NOW,
  type FilesTestApi,
  startFilesTestApi,
  unlocked,
} from "../../../test/files-test-api.js";
import { pngPicture, sizeOf } from "../../../test/pictures.js";
import { parseBody } from "../../../test/response-body.js";
import { DEFAULT_FILES_LIMITS } from "../../application/files/files-limits.js";
import { MilestonesRunner } from "../../application/milestones/milestones-runner.js";

const OCTET_STREAM = "application/octet-stream";

let files: FilesTestApi;
let cookie: string;

async function start(
  limits: Partial<typeof DEFAULT_FILES_LIMITS> = {},
): Promise<void> {
  files = await startFilesTestApi({
    limits: { ...DEFAULT_FILES_LIMITS, ...limits },
  });
  cookie = await unlocked(files);
}

beforeEach(async () => {
  await start();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await files.close();
});

function get(address: string): request.Test {
  return request(files.api.server).get(address).set("Cookie", cookie);
}

function post(address: string, body: object): request.Test {
  return request(files.api.server)
    .post(address)
    .set("Cookie", cookie)
    .send(body);
}

function upload(query: string, content: string | Buffer): request.Test {
  return request(files.api.server)
    .put(`/api/files/content?${query}`)
    .set("Cookie", cookie)
    .set("Content-Type", OCTET_STREAM)
    .send(content);
}

function binary(address: string): request.Test {
  return get(address)
    .buffer(true)
    .parse((response, done) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => {
        done(null, Buffer.concat(chunks));
      });
    });
}

function errorOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error;
}

function read(path: string): string {
  return readFileSync(join(files.root, ...path.split("/")), "utf8");
}

function listed(path = ""): string[] {
  const folder = join(files.root, ...path.split("/").filter(Boolean));
  return existsSync(folder) ? readdirSync(folder).toSorted() : [];
}

describe("GET /api/files/entries", () => {
  it("lists the root with the space of the drive", async () => {
    writeIn(files.root, "Photos/beach.jpg", "12345");
    writeIn(files.root, "notes.txt", "abc");
    writeIn(files.root, ".env", "x");

    const listing = parseBody(
      await get("/api/files/entries").expect(200),
      filesListResponseSchema,
    );

    expect(listing.path).toBe("");
    expect(listing.entries).toMatchObject([
      { name: "notes.txt", path: "notes.txt", kind: "text", size: 3 },
      { name: "Photos", path: "Photos", kind: "folder", size: null },
    ]);
    expect(listing.space?.totalBytes).toBeGreaterThan(0);
  });

  it("lists a folder, and the hidden entries when asked", async () => {
    writeIn(files.root, "Photos/beach.jpg", "12345");
    writeIn(files.root, "Photos/.thumbnails", "x");

    const shown = parseBody(
      await get("/api/files/entries?path=Photos").expect(200),
      filesListResponseSchema,
    );
    const all = parseBody(
      await get("/api/files/entries?path=Photos&hidden=true").expect(200),
      filesListResponseSchema,
    );

    expect(shown.entries.map((entry) => entry.path)).toEqual([
      "Photos/beach.jpg",
    ]);
    expect(shown.entries[0]).toMatchObject({
      kind: "image",
      mediaType: "image/jpeg",
      thumbnail: true,
    });
    expect(all.entries.map((entry) => entry.name)).toEqual([
      ".thumbnails",
      "beach.jpg",
    ]);
  });

  it.each([
    "..",
    "../..",
    "Photos/../..",
    "/etc",
    "C:/Windows",
    "C:\\Windows",
    "\\\\host\\share",
    "//host/share",
    "notes.txt:stream",
    "NUL",
    "a/",
    ".lifeos-trash",
    ".lifeos-trash/items",
  ])("refuses the path %j", async (path) => {
    const response = await get(
      `/api/files/entries?path=${encodeURIComponent(path)}`,
    ).expect(400);

    expect(errorOf(response).code).toBe("validation_failed");
    expect(errorOf(response).issues.map((issue) => issue.path)).toEqual([
      "path",
    ]);
  });

  it("answers 404 for a missing folder and 400 for an unknown parameter", async () => {
    expect(
      errorOf(await get("/api/files/entries?path=missing").expect(404)).code,
    ).toBe("not_found");
    await get("/api/files/entries?hidden=yes").expect(400);
    await get("/api/files/entries?sort=name").expect(400);
  });
});

describe("GET /api/files/search", () => {
  it("finds names under the folder and says how long it took", async () => {
    writeIn(files.root, "Photos/2026/Été à la mer.jpg");
    writeIn(files.root, "Documents/Mercedes.pdf");

    const outcome = parseBody(
      await get("/api/files/search?q=mer").expect(200),
      filesSearchResponseSchema,
    );
    const inPhotos = parseBody(
      await get("/api/files/search?path=Photos&q=%20MER%20").expect(200),
      filesSearchResponseSchema,
    );

    expect(outcome.results.map((entry) => entry.path).toSorted()).toEqual([
      "Documents/Mercedes.pdf",
      "Photos/2026/Été à la mer.jpg",
    ]);
    expect(outcome).toMatchObject({ path: "", query: "mer", cut: null });
    expect(inPhotos.results).toHaveLength(1);
    expect(inPhotos.query).toBe("MER");
  });

  it("is cut at the largest number of results", async () => {
    await files.close();
    await start({ searchMaxResults: 2 });
    for (const name of ["mer 1.txt", "mer 2.txt", "mer 3.txt"]) {
      writeIn(files.root, name);
    }

    const outcome = parseBody(
      await get("/api/files/search?q=mer").expect(200),
      filesSearchResponseSchema,
    );

    expect(outcome.results).toHaveLength(2);
    expect(outcome.cut).toBe("count");
  });

  it("refuses an empty text and a path outside the drive", async () => {
    await get("/api/files/search?q=%20").expect(400);
    await get("/api/files/search").expect(400);
    await get("/api/files/search?q=a&path=..").expect(400);
  });
});

describe("POST /api/files/folders", () => {
  it("creates a folder and answers 201 with its entry", async () => {
    const response = await post("/api/files/folders", {
      path: "",
      name: "Photos",
    }).expect(201);

    expect(parseBody(response, filesEntrySchema)).toMatchObject({
      name: "Photos",
      path: "Photos",
      kind: "folder",
    });
    expect(listed()).toEqual(["Photos"]);
  });

  it("answers 409 when the name is taken", async () => {
    folderIn(files.root, "Photos");

    const response = await post("/api/files/folders", {
      path: "",
      name: "Photos",
    }).expect(409);

    expect(errorOf(response)).toEqual({
      code: "conflict",
      message: "A file or folder named “Photos” already exists here",
      issues: [],
    });
  });

  it.each(["..", "a/b", "CON", "x:y", "trailing."])(
    "refuses the name %j",
    async (name) => {
      const response = await post("/api/files/folders", {
        path: "",
        name,
      }).expect(400);

      expect(errorOf(response).issues.map((issue) => issue.path)).toEqual([
        "name",
      ]);
      expect(listed()).toEqual([]);
    },
  );
});

describe("PUT /api/files/content", () => {
  it("stores the body as it arrives and answers 201", async () => {
    folderIn(files.root, "Documents");

    const response = await upload(
      "path=Documents&name=notes.txt",
      "hello",
    ).expect(201);

    expect(parseBody(response, filesEntrySchema)).toMatchObject({
      name: "notes.txt",
      path: "Documents/notes.txt",
      size: 5,
    });
    expect(read("Documents/notes.txt")).toBe("hello");
    expect(listed(".lifeos-trash/uploads")).toEqual([]);
  });

  it("stores a body sent in chunks without a length", async () => {
    const sent = request(files.api.server)
      .put("/api/files/content?name=chunks.bin")
      .set("Cookie", cookie)
      .set("Content-Type", OCTET_STREAM)
      .set("Transfer-Encoding", "chunked");
    sent.write(Buffer.alloc(70_000, 1));
    sent.write(Buffer.alloc(70_000, 2));

    const response = await sent.expect(201);

    expect(parseBody(response, filesEntrySchema).size).toBe(140_000);
    expect(readFileSync(join(files.root, "chunks.bin"))).toHaveLength(140_000);
  });

  it("stores a picture sent as a plain stream, not through the cover parser", async () => {
    const picture = Buffer.from(await pngPicture({ width: 64, height: 64 }));

    await upload("name=beach.png", picture).expect(201);

    expect(
      Buffer.compare(readFileSync(join(files.root, "beach.png")), picture),
    ).toBe(0);
  });

  it("keeps both with a suffix when the name is taken", async () => {
    writeIn(files.root, "notes.txt", "first");

    const response = await upload("name=notes.txt", "second").expect(201);

    expect(parseBody(response, filesEntrySchema).path).toBe("notes (2).txt");
    expect(read("notes.txt")).toBe("first");
    expect(read("notes (2).txt")).toBe("second");
  });

  it.each([
    "image/png",
    "application/json",
    "text/plain",
    "multipart/form-data",
  ])("refuses a body sent as %s", async (mediaType) => {
    const response = await request(files.api.server)
      .put("/api/files/content?name=notes.txt")
      .set("Cookie", cookie)
      .set("Content-Type", mediaType)
      .send("{}")
      .expect(400);

    expect(errorOf(response).issues).toEqual([
      { path: "", message: "must be sent as application/octet-stream" },
    ]);
    expect(listed()).toEqual([]);
  });

  it("answers 413 for a body larger than the limit and stores nothing", async () => {
    await files.close();
    await start({ uploadMaxBytes: 1000 });

    const response = await upload("name=big.bin", Buffer.alloc(1001)).expect(
      413,
    );

    expect(errorOf(response)).toEqual({
      code: "too_large",
      message: "The file is larger than the upload limit",
      issues: [],
    });
    await upload("name=fits.bin", Buffer.alloc(1000)).expect(201);
    expect(listed().filter((name) => !name.startsWith("."))).toEqual([
      "fits.bin",
    ]);
    expect(listed(".lifeos-trash/uploads")).toEqual([]);
  });

  it("answers 413 for a chunked body that passes the limit, and leaves no part", async () => {
    await files.close();
    await start({ uploadMaxBytes: 1000 });
    const sent = request(files.api.server)
      .put("/api/files/content?name=big.bin")
      .set("Cookie", cookie)
      .set("Content-Type", OCTET_STREAM)
      .set("Transfer-Encoding", "chunked");
    sent.write(Buffer.alloc(600));
    sent.write(Buffer.alloc(600));

    await sent.expect(413);

    expect(listed().filter((name) => !name.startsWith("."))).toEqual([]);
    expect(listed(".lifeos-trash/uploads")).toEqual([]);
  });

  it.each(["..", "a/b", "NUL.txt", "x:y", ""])(
    "refuses the name %j",
    async (name) => {
      await upload(`name=${encodeURIComponent(name)}`, "x").expect(400);

      expect(listed()).toEqual([]);
    },
  );

  it("answers 404 in a folder that does not exist and 400 outside the drive", async () => {
    await upload("path=missing&name=a.txt", "x").expect(404);
    await upload("path=..&name=a.txt", "x").expect(400);
    await upload("path=.lifeos-trash&name=a.txt", "x").expect(400);
  });
});

describe("renaming, moving and copying", () => {
  beforeEach(() => {
    writeIn(files.root, "a.txt", "first");
    writeIn(files.root, "Photos/beach.jpg", "12345");
    folderIn(files.root, "Archive");
  });

  it("renames an entry", async () => {
    const response = await post("/api/files/rename", {
      path: "a.txt",
      name: "b.txt",
    }).expect(200);

    expect(parseBody(response, filesEntrySchema).path).toBe("b.txt");
    expect(read("b.txt")).toBe("first");
  });

  it("answers 409 for a name that is taken and 404 for a missing entry", async () => {
    writeIn(files.root, "b.txt", "second");

    await post("/api/files/rename", { path: "a.txt", name: "b.txt" }).expect(
      409,
    );
    await post("/api/files/rename", { path: "missing", name: "c.txt" }).expect(
      404,
    );
    await post("/api/files/rename", { path: "", name: "c.txt" }).expect(400);
    expect([read("a.txt"), read("b.txt")]).toEqual(["first", "second"]);
  });

  it("moves entries and keeps both on a conflict", async () => {
    writeIn(files.root, "Archive/a.txt", "already there");

    const response = await post("/api/files/move", {
      paths: ["a.txt", "Photos"],
      destination: "Archive",
    }).expect(200);

    expect(
      parseBody(response, filesEntriesResponseSchema).entries.map(
        (entry) => entry.path,
      ),
    ).toEqual(["Archive/a (2).txt", "Archive/Photos"]);
    expect(read("Archive/a.txt")).toBe("already there");
    expect(read("Archive/a (2).txt")).toBe("first");
    expect(listed()).toEqual(["Archive"]);
  });

  it("copies entries and keeps the originals", async () => {
    const response = await post("/api/files/copy", {
      paths: ["a.txt", "Photos"],
      destination: "",
    }).expect(200);

    expect(
      parseBody(response, filesEntriesResponseSchema).entries.map(
        (entry) => entry.path,
      ),
    ).toEqual(["a (2).txt", "Photos (2)"]);
    expect(read("Photos (2)/beach.jpg")).toBe("12345");
    expect(read("a.txt")).toBe("first");
  });

  it("refuses a folder moved or copied into itself, with the entry that is at fault", async () => {
    for (const action of ["move", "copy"]) {
      const response = await post(`/api/files/${action}`, {
        paths: ["a.txt", "Photos"],
        destination: "Photos",
      }).expect(400);

      expect(errorOf(response).issues).toEqual([
        {
          path: "paths.1",
          message: "is a folder that cannot go into itself",
        },
      ]);
    }
    expect(listed()).toEqual(["Archive", "Photos", "a.txt"]);
  });

  it("refuses an empty selection and a destination outside the drive", async () => {
    await post("/api/files/move", { paths: [], destination: "Archive" }).expect(
      400,
    );
    await post("/api/files/move", {
      paths: ["a.txt"],
      destination: "..",
    }).expect(400);
    await post("/api/files/copy", {
      paths: ["../a.txt"],
      destination: "Archive",
    }).expect(400);
    await post("/api/files/move", {
      paths: ["a.txt"],
      destination: "missing",
    }).expect(404);
  });
});

describe("GET /api/files/text", () => {
  it("answers the text of a file", async () => {
    writeIn(files.root, "notes.md", "# Été\n<script>alert(1)</script>");

    const response = await get("/api/files/text?path=notes.md")
      .expect(200)
      .expect("Content-Type", /json/);

    expect(parseBody(response, filesTextResponseSchema)).toEqual({
      path: "notes.md",
      text: "# Été\n<script>alert(1)</script>",
    });
  });

  it("answers 413 above the size limit and 400 for a file that is not text", async () => {
    await files.close();
    await start({ textPreviewMaxBytes: 16 });
    writeIn(files.root, "large.txt", "a".repeat(17));
    writeIn(files.root, "program.bin", Buffer.from([0, 1, 2]));

    expect(
      errorOf(await get("/api/files/text?path=large.txt").expect(413)).code,
    ).toBe("too_large");
    await get("/api/files/text?path=program.bin").expect(400);
    await get("/api/files/text?path=missing.txt").expect(404);
  });
});

describe("GET /api/files/thumbnail", () => {
  it("answers a WebP thumbnail the browser may keep", async () => {
    writeIn(
      files.root,
      "Photos/beach.png",
      await pngPicture({ width: 1280, height: 640 }),
    );

    const response = await binary(
      "/api/files/thumbnail?path=Photos/beach.png&v=1",
    )
      .expect(200)
      .expect("Content-Type", "image/webp")
      .expect("Cache-Control", "private, max-age=31536000, immutable")
      .expect("X-Content-Type-Options", "nosniff");

    expect(await sizeOf(response.body as Buffer)).toEqual({
      format: "webp",
      width: 320,
      height: 160,
    });
  });

  it("keeps the thumbnail in the cache folder, outside the drive", async () => {
    writeIn(
      files.root,
      "beach.png",
      await pngPicture({ width: 640, height: 640 }),
    );

    await binary("/api/files/thumbnail?path=beach.png").expect(200);

    expect(
      readdirSync(files.cache, { recursive: true, encoding: "utf8" }).filter(
        (name) => name.endsWith(".webp"),
      ),
    ).toHaveLength(1);
    expect(listed()).toEqual(["beach.png"]);
  });

  it("answers the new picture once the file changed", async () => {
    const file = writeIn(
      files.root,
      "beach.png",
      await pngPicture({ width: 640, height: 640 }),
    );
    const before = await binary("/api/files/thumbnail?path=beach.png").expect(
      200,
    );

    writeFileSync(file, await pngPicture({ width: 640, height: 320 }));
    utimesSync(file, FILES_NOW, new Date(FILES_NOW.getTime() + 60_000));
    const after = await binary("/api/files/thumbnail?path=beach.png").expect(
      200,
    );

    expect(await sizeOf(before.body as Buffer)).toMatchObject({ height: 320 });
    expect(await sizeOf(after.body as Buffer)).toMatchObject({ height: 160 });
  });

  it("answers 404 for what has no thumbnail", async () => {
    writeIn(files.root, "notes.txt", "abc");
    writeIn(files.root, "broken.jpg", "not a picture");

    await get("/api/files/thumbnail?path=notes.txt").expect(404);
    await get("/api/files/thumbnail?path=broken.jpg").expect(404);
    await get("/api/files/thumbnail?path=missing.jpg").expect(404);
    await get("/api/files/thumbnail?path=../beach.jpg").expect(400);
  });
});

describe("the trash", () => {
  beforeEach(() => {
    writeIn(files.root, "a.txt", "first");
    writeIn(files.root, "Photos/beach.jpg", "12345");
  });

  async function trashItems() {
    return parseBody(
      await get("/api/files/trash").expect(200),
      filesTrashResponseSchema,
    ).items;
  }

  it("takes what is deleted and lists it with its original place and date", async () => {
    const response = await post("/api/files/trash", {
      paths: ["a.txt", "Photos"],
    }).expect(200);

    expect(parseBody(response, filesTrashedResponseSchema)).toEqual({
      count: 2,
    });
    expect(listed().filter((name) => name !== ".lifeos-trash")).toEqual([]);
    expect(await trashItems()).toMatchObject([
      { name: "a.txt", originalPath: "a.txt", kind: "text", size: 5 },
      {
        name: "Photos",
        originalPath: "Photos",
        kind: "folder",
        size: null,
        deletedAt: FILES_NOW.toISOString(),
      },
    ]);
  });

  it("is never listed with the folder, even with the hidden entries", async () => {
    await post("/api/files/trash", { paths: ["a.txt"] }).expect(200);

    const listing = parseBody(
      await get("/api/files/entries?hidden=true").expect(200),
      filesListResponseSchema,
    );

    expect(listing.entries.map((entry) => entry.name)).toEqual(["Photos"]);
  });

  it("restores an item to its original place", async () => {
    await post("/api/files/trash", { paths: ["Photos/beach.jpg"] }).expect(200);
    const [item] = await trashItems();

    const response = await post("/api/files/trash/restore", {
      ids: [item?.id],
    }).expect(200);

    expect(
      parseBody(response, filesEntriesResponseSchema).entries.map(
        (entry) => entry.path,
      ),
    ).toEqual(["Photos/beach.jpg"]);
    expect(read("Photos/beach.jpg")).toBe("12345");
    expect(await trashItems()).toEqual([]);
  });

  it("deletes one item for good", async () => {
    await post("/api/files/trash", { paths: ["a.txt", "Photos"] }).expect(200);
    const items = await trashItems();

    await request(files.api.server)
      .delete(`/api/files/trash/${items[0]?.id ?? ""}`)
      .set("Cookie", cookie)
      .expect(204);

    expect((await trashItems()).map((item) => item.name)).toEqual(["Photos"]);
  });

  it("is emptied at once", async () => {
    await post("/api/files/trash", { paths: ["a.txt", "Photos"] }).expect(200);

    await request(files.api.server)
      .delete("/api/files/trash")
      .set("Cookie", cookie)
      .expect(204);

    expect(await trashItems()).toEqual([]);
    expect(listed(".lifeos-trash/items")).toEqual([]);
  });

  it("answers 404 for an unknown item and 400 for what is not an identifier", async () => {
    await request(files.api.server)
      .delete("/api/files/trash/20261119t190000-000000000009")
      .set("Cookie", cookie)
      .expect(404);
    await request(files.api.server)
      .delete("/api/files/trash/..%2F..%2Fa.txt")
      .set("Cookie", cookie)
      .expect(400);
    await post("/api/files/trash/restore", { ids: ["unknown"] }).expect(404);
    await post("/api/files/trash/restore", { ids: ["../x"] }).expect(400);
    await post("/api/files/trash", { paths: ["missing.txt"] }).expect(404);
    await post("/api/files/trash", { paths: [".lifeos-trash"] }).expect(400);
    await post("/api/files/trash", { paths: [""] }).expect(400);
    expect(read("a.txt")).toBe("first");
  });
});

describe("the milestones engine", () => {
  it("is not asked to run after a change of the files, and still is after another change", async () => {
    const asked = vi.spyOn(files.api.app.get(MilestonesRunner), "request");

    await post("/api/files/folders", { path: "", name: "Photos" }).expect(201);
    await upload("name=a.txt", "x").expect(201);
    await post("/api/files/trash", { paths: ["a.txt"] }).expect(200);
    await request(files.api.server)
      .delete("/api/files-lock/session")
      .set("Cookie", cookie)
      .expect(204);
    expect(asked).not.toHaveBeenCalled();

    await request(files.api.server)
      .put("/api/settings")
      .send({ themeId: "default-dark" })
      .expect(200);

    expect(asked).toHaveBeenCalledTimes(1);
  });
});
