import type { Server } from "node:http";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { apiErrorResponseSchema } from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { removeFolder } from "../../../test/files-folders.js";
import {
  FILES_NOW,
  type FilesTestApi,
  startFilesTestApi,
  unlocked,
} from "../../../test/files-test-api.js";
import { parseBody } from "../../../test/response-body.js";
import { FILES_VARIABLES_KEPT_EMPTY } from "../../../test/files-test-environment.js";
import { NO_REQUEST_TIMEOUT } from "../configure-app.js";

const OCTET_STREAM = "application/octet-stream";

let files: FilesTestApi | undefined;

afterEach(async () => {
  await files?.close();
  files = undefined;
});

async function startWith(root: string | null): Promise<{
  readonly server: Server;
  readonly cookie: string;
  readonly started: FilesTestApi;
}> {
  const started = await startFilesTestApi(root === "temporary" ? {} : { root });
  files = started;
  return {
    server: started.api.server,
    cookie: await unlocked(started),
    started,
  };
}

async function codesOf(
  server: Server,
  cookie: string,
): Promise<readonly (readonly [number, string])[]> {
  const asked = [
    request(server).get("/api/files/entries"),
    request(server).get("/api/files/search?q=a"),
    request(server).get("/api/files/content?path=a.txt"),
    request(server).get("/api/files/thumbnail?path=a.jpg"),
    request(server).get("/api/files/text?path=a.txt"),
    request(server).post("/api/files/folders").send({ path: "", name: "a" }),
    request(server)
      .put("/api/files/content?name=a.txt")
      .set("Content-Type", OCTET_STREAM)
      .send("x"),
    request(server).post("/api/files/rename").send({ path: "a", name: "b" }),
    request(server)
      .post("/api/files/move")
      .send({ paths: ["a"], destination: "" }),
    request(server)
      .post("/api/files/copy")
      .send({ paths: ["a"], destination: "" }),
    request(server)
      .post("/api/files/trash")
      .send({ paths: ["a"] }),
    request(server).get("/api/files/trash"),
    request(server)
      .post("/api/files/trash/restore")
      .send({ ids: ["20261119t190000-000000000001"] }),
    request(server).delete("/api/files/trash/20261119t190000-000000000001"),
    request(server).delete("/api/files/trash"),
  ];
  const answers: (readonly [number, string])[] = [];
  for (const one of asked) {
    const response = await one.set("Cookie", cookie);
    answers.push([
      response.status,
      parseBody(response, apiErrorResponseSchema).error.code,
    ]);
  }
  return answers;
}

describe("Files without a root", () => {
  it("answers 503 files_not_set_up on every route, with a session", async () => {
    const { server, cookie } = await startWith(null);

    const answers = await codesOf(server, cookie);

    expect(answers).toHaveLength(15);
    expect(new Set(answers.map((answer) => answer.join(" ")))).toEqual(
      new Set(["503 files_not_set_up"]),
    );
  });

  it("leaves the rest of the API working", async () => {
    const { server } = await startWith(null);

    await request(server).get("/api/health").expect(200);
    await request(server).get("/api/settings").expect(200);
    await request(server).get("/api/files-lock").expect(200);
  });
});

describe("Files when the drive cannot be reached", () => {
  it("answers 503 files_unreachable on every route and leaves the rest working", async () => {
    const { server, cookie, started } = await startWith("temporary");
    await started.close();
    files = undefined;
    const missing = join(started.root, "not-mounted");
    const { server: unreachable, cookie: session } = await startWith(missing);

    const answers = await codesOf(unreachable, session);

    expect(server).toBeDefined();
    expect(cookie).not.toBe("");
    expect(new Set(answers.map((answer) => answer.join(" ")))).toEqual(
      new Set(["503 files_unreachable"]),
    );
    await request(unreachable).get("/api/health").expect(200);
    await request(unreachable).get("/api/settings").expect(200);
  });

  it("tries again ten seconds after the failure", async () => {
    const { started } = await startWith("temporary");
    await started.close();
    files = undefined;
    const missing = join(started.root, "mounted-later");
    const later = await startWith(missing);
    const message = parseBody(
      await request(later.server)
        .get("/api/files/entries")
        .set("Cookie", later.cookie)
        .expect(503),
      apiErrorResponseSchema,
    ).error.message;

    mkdirSync(missing, { recursive: true });
    await request(later.server)
      .get("/api/files/entries")
      .set("Cookie", later.cookie)
      .expect(503);
    later.started.clock.moveTo(new Date(FILES_NOW.getTime() + 10_000));

    await request(later.server)
      .get("/api/files/entries")
      .set("Cookie", later.cookie)
      .expect(200);
    expect(message).toBe("The drive can't be reached");
    removeFolder(started.root);
  });
});

describe("the test run", () => {
  it("never sees the root of the real drive", () => {
    for (const name of Object.keys(FILES_VARIABLES_KEPT_EMPTY)) {
      expect(process.env[name] ?? "", name).toBe("");
    }
  });

  it("lets an upload last longer than five minutes", async () => {
    const { server } = await startWith(null);

    expect(server.requestTimeout).toBe(NO_REQUEST_TIMEOUT);
    expect(server.headersTimeout).toBeGreaterThan(0);
  });
});
