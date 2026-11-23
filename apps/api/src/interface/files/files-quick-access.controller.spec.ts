import {
  apiErrorResponseSchema,
  filesQuickAccessResponseSchema,
  filesSubfoldersResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { folderIn, writeIn } from "../../../test/files-folders.js";
import {
  type FilesTestApi,
  startFilesTestApi,
  unlocked,
} from "../../../test/files-test-api.js";
import { parseBody } from "../../../test/response-body.js";
import { MilestonesRunner } from "../../application/milestones/milestones-runner.js";

const QUICK_ACCESS = "/api/files/quick-access";

let files: FilesTestApi;
let cookie: string;

beforeEach(async () => {
  files = await startFilesTestApi();
  cookie = await unlocked(files);
  folderIn(files.root, "Photos/2026");
  folderIn(files.root, "Documents");
  writeIn(files.root, "notes.txt", "abc");
});

afterEach(async () => {
  vi.restoreAllMocks();
  await files.close();
});

function get(address: string): request.Test {
  return request(files.api.server).get(address).set("Cookie", cookie);
}

function send(
  method: "post" | "put" | "delete",
  address: string,
  body?: object,
): request.Test {
  const asked = request(files.api.server)
    [method](address)
    .set("Cookie", cookie);
  return body === undefined ? asked : asked.send(body);
}

function pinsOf(response: request.Response) {
  return parseBody(response, filesQuickAccessResponseSchema).pins;
}

function errorOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error;
}

async function pin(path: string): Promise<request.Response> {
  return send("post", QUICK_ACCESS, { path }).expect(200);
}

describe("GET /api/files/folders", () => {
  it("names the folders of the root, without the files", async () => {
    const answer = parseBody(
      await get("/api/files/folders").expect(200),
      filesSubfoldersResponseSchema,
    );

    expect(answer).toEqual({
      path: "",
      folders: [
        { name: "Documents", path: "Documents" },
        { name: "Photos", path: "Photos" },
      ],
    });
  });

  it("names the folders of a folder, and the hidden ones when asked", async () => {
    folderIn(files.root, "Photos/.cache");

    const shown = parseBody(
      await get("/api/files/folders?path=Photos").expect(200),
      filesSubfoldersResponseSchema,
    );
    const all = parseBody(
      await get("/api/files/folders?path=Photos&hidden=true").expect(200),
      filesSubfoldersResponseSchema,
    );

    expect(shown.folders.map((folder) => folder.path)).toEqual(["Photos/2026"]);
    expect(all.folders.map((folder) => folder.name)).toEqual([
      ".cache",
      "2026",
    ]);
  });

  it("answers 404 for a missing folder and 400 outside the drive or for a file", async () => {
    await get("/api/files/folders?path=missing").expect(404);
    await get("/api/files/folders?path=..").expect(400);
    await get("/api/files/folders?path=notes.txt").expect(400);
    await get("/api/files/folders?path=.lifeos-trash").expect(400);
    await get("/api/files/folders?depth=2").expect(400);
  });
});

describe("Quick access over HTTP", () => {
  it("is empty at first", async () => {
    expect(pinsOf(await get(QUICK_ACCESS).expect(200))).toEqual([]);
  });

  it("pins folders in the order they were added and answers the whole list", async () => {
    await pin("Photos/2026");

    expect(pinsOf(await pin("Documents"))).toEqual([
      { id: 1, name: "2026", path: "Photos/2026" },
      { id: 2, name: "Documents", path: "Documents" },
    ]);
    expect(pinsOf(await get(QUICK_ACCESS).expect(200))).toHaveLength(2);
  });

  it("keeps one pin for a folder pinned twice", async () => {
    await pin("Documents");

    expect(pinsOf(await pin("Documents"))).toHaveLength(1);
  });

  it.each([
    ["the root", "", 400],
    ["a file", "notes.txt", 400],
    ["a path outside the drive", "../outside", 400],
    ["the trash folder", ".lifeos-trash", 400],
    ["a missing folder", "missing", 404],
  ])("refuses to pin %s", async (_, path, status) => {
    await send("post", QUICK_ACCESS, { path }).expect(status);

    expect(files.quickAccess.pins).toEqual([]);
  });

  it("answers 409 with the reason when Quick access is full", async () => {
    for (let index = 0; index < 50; index++) {
      folderIn(files.root, `Folder ${String(index)}`);
      await pin(`Folder ${String(index)}`);
    }

    const response = await send("post", QUICK_ACCESS, {
      path: "Documents",
    }).expect(409);

    expect(errorOf(response)).toEqual({
      code: "conflict",
      message: "Quick access holds 50 folders at most",
      issues: [],
    });
  });

  it("unpins by identifier, and answers 404 for a pin that is not there", async () => {
    await pin("Photos");
    await pin("Documents");

    expect(
      pinsOf(await send("delete", `${QUICK_ACCESS}/1`).expect(200)).map(
        (kept) => kept.path,
      ),
    ).toEqual(["Documents"]);
    await send("delete", `${QUICK_ACCESS}/1`).expect(404);
    await send("delete", `${QUICK_ACCESS}/abc`).expect(400);
    await send("delete", `${QUICK_ACCESS}/0`).expect(400);
  });

  it("reorders the pins and refuses an order that is not complete", async () => {
    await pin("Photos");
    await pin("Documents");
    await pin("Photos/2026");

    const reordered = await send("put", `${QUICK_ACCESS}/order`, {
      pinIds: [3, 1, 2],
    }).expect(200);
    const refused = await send("put", `${QUICK_ACCESS}/order`, {
      pinIds: [3, 1],
    }).expect(400);

    expect(pinsOf(reordered).map((kept) => kept.path)).toEqual([
      "Photos/2026",
      "Photos",
      "Documents",
    ]);
    expect(errorOf(refused).issues).toEqual([
      { path: "pinIds", message: "must name every pinned folder once" },
    ]);
    await send("put", `${QUICK_ACCESS}/order`, { pinIds: ["3"] }).expect(400);
    await send("put", `${QUICK_ACCESS}/order`, {}).expect(400);
  });

  it("follows a folder renamed or moved through the API", async () => {
    await pin("Photos/2026");
    await pin("Documents");

    await send("post", "/api/files/rename", {
      path: "Photos",
      name: "Pictures",
    }).expect(200);
    await send("post", "/api/files/move", {
      paths: ["Documents"],
      destination: "Pictures",
    }).expect(200);

    expect(
      pinsOf(await get(QUICK_ACCESS).expect(200)).map((kept) => kept.path),
    ).toEqual(["Pictures/2026", "Pictures/Documents"]);
  });

  it("keeps the pin of a folder sent to the trash", async () => {
    await pin("Documents");

    await send("post", "/api/files/trash", { paths: ["Documents"] }).expect(
      200,
    );

    expect(
      pinsOf(await get(QUICK_ACCESS).expect(200)).map((kept) => kept.path),
    ).toEqual(["Documents"]);
    await get("/api/files/entries?path=Documents").expect(404);
  });

  it("still renames the folder when the pins cannot be written", async () => {
    await pin("Documents");
    files.quickAccess.relocate = () =>
      Promise.reject(new Error("the database is away"));

    await send("post", "/api/files/rename", {
      path: "Documents",
      name: "Papers",
    }).expect(200);

    await get("/api/files/entries?path=Papers").expect(200);
  });

  it("does not ask for a milestones run", async () => {
    const asked = vi.spyOn(files.api.app.get(MilestonesRunner), "request");

    await pin("Documents");
    await send("put", `${QUICK_ACCESS}/order`, { pinIds: [1] }).expect(200);
    await send("delete", `${QUICK_ACCESS}/1`).expect(200);

    expect(asked).not.toHaveBeenCalled();
  });
});
