import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { folderIn, writeIn } from "../../../test/files-folders.js";
import {
  type FilesTestApi,
  startFilesTestApi,
  unlocked,
} from "../../../test/files-test-api.js";
import { contentDispositionOf, entityTagOf } from "./content-headers.js";
import {
  SESSION_COOKIE_NAME,
  endedSessionCookie,
  sessionCookie,
  sessionTokenOf,
} from "./session-cookie.js";

const DIGITS = "0123456789".repeat(100);
const SANDBOX = "default-src 'none'; style-src 'unsafe-inline'; sandbox";

let files: FilesTestApi;
let cookie: string;

beforeEach(async () => {
  files = await startFilesTestApi();
  cookie = await unlocked(files);
  writeIn(files.root, "film.mp4", DIGITS);
});

afterEach(async () => {
  await files.close();
});

function content(path: string, query = ""): request.Test {
  return request(files.api.server)
    .get(`/api/files/content?path=${encodeURIComponent(path)}${query}`)
    .set("Cookie", cookie)
    .buffer(true)
    .parse((response, done) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => {
        done(null, Buffer.concat(chunks));
      });
    });
}

function textOf(response: request.Response): string {
  return (response.body as Buffer).toString("utf8");
}

describe("GET /api/files/content", () => {
  it("sends the whole file and says that ranges are accepted", async () => {
    const response = await content("film.mp4")
      .expect(200)
      .expect("Content-Type", "video/mp4")
      .expect("Content-Length", "1000")
      .expect("Accept-Ranges", "bytes")
      .expect("X-Content-Type-Options", "nosniff")
      .expect("Cache-Control", "private, no-cache");

    expect(textOf(response)).toBe(DIGITS);
    expect(response.headers["etag"]).toMatch(/^"1000-\d+"$/);
    expect(Date.parse(String(response.headers["last-modified"]))).not.toBeNaN();
    expect(response.headers["content-range"]).toBeUndefined();
  });

  it.each([
    ["bytes=0-9", "bytes 0-9/1000", "0123456789"],
    ["bytes=995-", "bytes 995-999/1000", "56789"],
    ["bytes=-3", "bytes 997-999/1000", "789"],
    ["bytes=990-5000", "bytes 990-999/1000", "0123456789"],
    ["bytes=1-1", "bytes 1-1/1000", "1"],
  ])("answers 206 for the range %s", async (range, contentRange, body) => {
    const response = await content("film.mp4")
      .set("Range", range)
      .expect(206)
      .expect("Content-Range", contentRange)
      .expect("Content-Length", String(body.length));

    expect(textOf(response)).toBe(body);
  });

  it("answers 416 for a range past the end", async () => {
    const response = await content("film.mp4")
      .set("Range", "bytes=1000-")
      .expect(416)
      .expect("Content-Range", "bytes */1000");

    expect(textOf(response)).toBe("");
  });

  it("sends the whole file for several ranges or another unit", async () => {
    await content("film.mp4").set("Range", "bytes=0-1,5-6").expect(200);
    await content("film.mp4").set("Range", "items=0-1").expect(200);
  });

  it("honours a range only while the file is the one the browser knows", async () => {
    const known = await content("film.mp4").expect(200);
    const tag = String(known.headers["etag"]);
    const date = String(known.headers["last-modified"]);

    await content("film.mp4")
      .set("Range", "bytes=0-9")
      .set("If-Range", tag)
      .expect(206);
    await content("film.mp4")
      .set("Range", "bytes=0-9")
      .set("If-Range", date)
      .expect(206);
    const changed = await content("film.mp4")
      .set("Range", "bytes=0-9")
      .set("If-Range", '"999-1"')
      .expect(200);

    expect(textOf(changed)).toBe(DIGITS);
  });

  it.each([
    ["beach.jpg", "image/jpeg", SANDBOX],
    ["logo.svg", "image/svg+xml", SANDBOX],
    ["song.mp3", "audio/mpeg", SANDBOX],
    ["bill.pdf", "application/pdf", undefined],
  ])("shows %s in the page", async (name, mediaType, policy) => {
    writeIn(files.root, name, "content");

    const response = await content(name)
      .expect(200)
      .expect("Content-Type", mediaType)
      .expect("X-Content-Type-Options", "nosniff");

    expect(response.headers["content-disposition"]).toBe(
      `inline; filename="${name}"; filename*=UTF-8''${name}`,
    );
    expect(response.headers["content-security-policy"]).toBe(policy);
  });

  it.each([
    "page.html",
    "script.js",
    "notes.txt",
    "backup.zip",
    "program.exe",
    "README",
  ])("only ever offers %s as a download", async (name) => {
    writeIn(files.root, name, "<script>alert(1)</script>");

    const response = await content(name)
      .expect(200)
      .expect("Content-Type", "application/octet-stream")
      .expect("X-Content-Type-Options", "nosniff");

    expect(response.headers["content-disposition"]).toMatch(/^attachment; /);
  });

  it("offers a picture as a download when asked", async () => {
    writeIn(files.root, "beach.jpg", "content");

    const response = await content("beach.jpg", "&download=true")
      .expect(200)
      .expect("Content-Type", "application/octet-stream");

    expect(response.headers["content-disposition"]).toMatch(/^attachment; /);
    expect(response.headers["content-security-policy"]).toBeUndefined();
  });

  it("names a file with accents and quotes safely", async () => {
    writeIn(files.root, "Été à la mer (1).jpg", "content");

    const response = await content("Été à la mer (1).jpg").expect(200);

    expect(response.headers["content-disposition"]).toBe(
      "inline; filename=\"_t_ _ la mer (1).jpg\"; filename*=UTF-8''%C3%89t%C3%A9%20%C3%A0%20la%20mer%20%281%29.jpg",
    );
  });

  it("sends an empty file", async () => {
    writeIn(files.root, "empty.mp4", "");

    const response = await content("empty.mp4")
      .expect(200)
      .expect("Content-Length", "0");

    expect(textOf(response)).toBe("");
    await content("empty.mp4").set("Range", "bytes=0-").expect(416);
  });

  it("answers the headers alone to HEAD", async () => {
    await request(files.api.server)
      .head("/api/files/content?path=film.mp4")
      .set("Cookie", cookie)
      .expect(200)
      .expect("Content-Length", "1000")
      .expect("Accept-Ranges", "bytes");
  });

  it("answers 400 for a folder or a path outside the drive, and 404 for a missing file", async () => {
    folderIn(files.root, "Photos");

    await content("Photos").expect(400);
    await content("../film.mp4").expect(400);
    await content("C:/Windows/win.ini").expect(400);
    await content(".lifeos-trash/items/x/content/a.txt").expect(400);
    await content("missing.mp4").expect(404);
    await request(files.api.server)
      .get("/api/files/content")
      .set("Cookie", cookie)
      .expect(400);
  });
});

describe("the headers of a file", () => {
  it("change with its size and its date", () => {
    const file = {
      name: "a.txt",
      path: "a.txt",
      kind: "text" as const,
      size: 5,
      modifiedAt: new Date(1000),
      mediaType: "text/plain",
      thumbnail: false,
    };

    expect(entityTagOf(file)).toBe('"5-1000"');
    expect(entityTagOf({ ...file, size: 6 })).toBe('"6-1000"');
    expect(entityTagOf({ ...file, modifiedAt: new Date(2000) })).toBe(
      '"5-2000"',
    );
  });

  it("never let a name break out of the header", () => {
    expect(contentDispositionOf('a"b\\c\r\nd.txt', false)).toBe(
      "attachment; filename=\"a_b_c__d.txt\"; filename*=UTF-8''a%22b%5Cc%0D%0Ad.txt",
    );
    expect(contentDispositionOf("it's (1)*.txt", true)).toBe(
      "inline; filename=\"it's (1)*.txt\"; filename*=UTF-8''it%27s%20%281%29%2A.txt",
    );
  });
});

describe("the session cookie", () => {
  it("is a session cookie for the API, out of reach of scripts and of other sites", () => {
    expect(sessionCookie("token")).toBe(
      "lifeos_files_session=token; Path=/api; HttpOnly; SameSite=Strict",
    );
    expect(endedSessionCookie()).toBe(
      "lifeos_files_session=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0",
    );
  });

  it.each([
    [`${SESSION_COOKIE_NAME}=abc`, "abc"],
    [`theme=dark; ${SESSION_COOKIE_NAME}=abc; other=1`, "abc"],
    [`theme=dark;${SESSION_COOKIE_NAME}=a=b`, "a=b"],
    [`  ${SESSION_COOKIE_NAME} = abc `, "abc"],
    [`${SESSION_COOKIE_NAME}=`, null],
    [`x${SESSION_COOKIE_NAME}=abc`, null],
    [`${SESSION_COOKIE_NAME}x=abc`, null],
    ["theme=dark", null],
    ["", null],
    [undefined, null],
  ])("reads the token from %j", (header, token) => {
    expect(sessionTokenOf(header)).toBe(token);
  });
});
