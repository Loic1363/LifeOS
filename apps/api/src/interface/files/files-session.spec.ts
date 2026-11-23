import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { apiErrorResponseSchema } from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  FILES_NOW,
  type FilesTestApi,
  type RegisteredRoute,
  SESSION_COOKIE,
  registeredRoutes,
  startFilesTestApi,
  unlocked,
} from "../../../test/files-test-api.js";
import { writeIn } from "../../../test/files-folders.js";
import { parseBody } from "../../../test/response-body.js";
import { FilesQuickAccessController } from "./files-quick-access.controller.js";
import { FilesSessionGuard } from "./files-session.guard.js";
import { FilesTrashController } from "./files-trash.controller.js";
import { FilesController } from "./files.controller.js";

const FILES_ROUTES_PREFIX = "/api/files/";
const SEVEN_DAYS_MS = 7 * 86_400_000;
const TRASH_ID = "20261119t190000-000000000001";

const EXPECTED_ROUTES: readonly RegisteredRoute[] = [
  { method: "GET", path: "/api/files/entries" },
  { method: "GET", path: "/api/files/folders" },
  { method: "GET", path: "/api/files/quick-access" },
  { method: "POST", path: "/api/files/quick-access" },
  { method: "PUT", path: "/api/files/quick-access/order" },
  { method: "DELETE", path: "/api/files/quick-access/:id" },
  { method: "GET", path: "/api/files/search" },
  { method: "GET", path: "/api/files/text" },
  { method: "GET", path: "/api/files/thumbnail" },
  { method: "GET", path: "/api/files/content" },
  { method: "POST", path: "/api/files/folders" },
  { method: "PUT", path: "/api/files/content" },
  { method: "POST", path: "/api/files/rename" },
  { method: "POST", path: "/api/files/move" },
  { method: "POST", path: "/api/files/copy" },
  { method: "GET", path: "/api/files/trash" },
  { method: "POST", path: "/api/files/trash" },
  { method: "POST", path: "/api/files/trash/restore" },
  { method: "DELETE", path: "/api/files/trash/:id" },
  { method: "DELETE", path: "/api/files/trash" },
];

let files: FilesTestApi;

beforeEach(async () => {
  files = await startFilesTestApi();
  writeIn(files.root, "notes.txt", "kept");
});

afterEach(async () => {
  await files.close();
});

function filesRoutes(): readonly RegisteredRoute[] {
  return registeredRoutes(files.api).filter((route) =>
    route.path.startsWith(FILES_ROUTES_PREFIX),
  );
}

function label(route: RegisteredRoute): string {
  return `${route.method} ${route.path}`;
}

function ask(route: RegisteredRoute, cookie: string | null): request.Test {
  const address = `${route.path.replace(":id", TRASH_ID)}?path=notes.txt&name=new.txt&q=notes`;
  const asked = request(files.api.server)[
    route.method.toLowerCase() as "get" | "post" | "put" | "delete"
  ](address);
  return cookie === null ? asked : asked.set("Cookie", cookie);
}

async function expectLocked(cookie: string | null): Promise<void> {
  for (const route of filesRoutes()) {
    const response = await ask(route, cookie);

    expect(response.status, label(route)).toBe(401);
    expect(parseBody(response, apiErrorResponseSchema).error).toEqual({
      code: "files_locked",
      message: "Files are locked",
      issues: [],
    });
  }
}

describe("the Files routes", () => {
  it("are the twenty routes of the specifications, and no other", () => {
    expect(filesRoutes().map(label).toSorted()).toEqual(
      EXPECTED_ROUTES.map(label).toSorted(),
    );
  });

  it("are all served by controllers behind the session guard", () => {
    for (const controller of [
      FilesController,
      FilesTrashController,
      FilesQuickAccessController,
    ]) {
      expect(Reflect.getMetadata("__guards__", controller)).toEqual([
        FilesSessionGuard,
      ]);
    }
  });

  it("answer 401 without a session cookie", async () => {
    await unlocked(files);

    await expectLocked(null);
  });

  it("answer 401 with a cookie that names no session", async () => {
    await unlocked(files);

    await expectLocked(`${SESSION_COOKIE}=${"a".repeat(43)}`);
    await expectLocked(`${SESSION_COOKIE}=`);
    await expectLocked("another=cookie");
  });

  it("answer 401 with the digest of a session instead of its token", async () => {
    await unlocked(files);
    const [digest = ""] = [...files.lock.sessions.keys()];

    await expectLocked(`${SESSION_COOKIE}=${digest}`);
  });

  it("answer 401 once the session is seven days old", async () => {
    const cookie = await unlocked(files);
    files.clock.moveTo(new Date(FILES_NOW.getTime() + SEVEN_DAYS_MS));

    await expectLocked(cookie);
  });

  it("answer 401 after Lock now", async () => {
    const cookie = await unlocked(files);
    await request(files.api.server)
      .delete("/api/files-lock/session")
      .set("Cookie", cookie)
      .expect(204);

    await expectLocked(cookie);
  });

  it("answer 401 before any password was set", async () => {
    await expectLocked(null);
  });

  it("change nothing on the drive while they refuse", async () => {
    await unlocked(files);

    await expectLocked(null);

    expect(readdirSync(files.root)).toEqual(["notes.txt"]);
    expect(existsSync(join(files.root, ".lifeos-trash"))).toBe(false);
  });

  it("do not answer 401 with the cookie of an open session", async () => {
    const cookie = await unlocked(files);

    for (const route of filesRoutes()) {
      expect((await ask(route, cookie)).status, label(route)).not.toBe(401);
    }
  });

  it("answer 401 six days later too, when the cookie is not sent", async () => {
    const cookie = await unlocked(files);
    files.clock.moveTo(new Date(FILES_NOW.getTime() + SEVEN_DAYS_MS - 1));

    await request(files.api.server)
      .get("/api/files/entries")
      .set("Cookie", cookie)
      .expect(200);
    await request(files.api.server).get("/api/files/entries").expect(401);
  });
});

describe("the Files routes when the drive is not set up", () => {
  it("still answer 401 first", async () => {
    await files.close();
    files = await startFilesTestApi({ root: null });

    await expectLocked(null);
  });
});
