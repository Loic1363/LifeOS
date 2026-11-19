import { artworkManifestResponseSchema } from "@lifeos/contracts";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { loadMilestonesConfiguration } from "../configuration/milestones-configuration.js";

const root = mkdtempSync(join(tmpdir(), "lifeos-artwork-route-"));
const PNG_BYTES = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
const SVG_TEXT =
  '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"/>';

mkdirSync(join(root, "character"), { recursive: true });
mkdirSync(join(root, "badges", "pictograms"), { recursive: true });
writeFileSync(join(root, "character", "stage-4.png"), PNG_BYTES);
writeFileSync(join(root, "badges", "pictograms", "longest-run.svg"), SVG_TEXT);
writeFileSync(join(root, "secret.png"), PNG_BYTES);

let api: TestApi | undefined;

afterEach(async () => {
  await api?.app.close();
  api = undefined;
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

async function start(artworkPath = root): Promise<TestApi> {
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(new Date("2026-11-17T11:00:00Z")),
    milestonesConfiguration: {
      ...loadMilestonesConfiguration({}),
      artworkPath,
    },
  });
  return api;
}

describe("GET /api/artwork", () => {
  it("lists the drawn files with the address that serves each", async () => {
    const response = await request((await start()).server)
      .get("/api/artwork")
      .expect(200)
      .expect("Cache-Control", "no-store");
    const { files } = parseBody(response, artworkManifestResponseSchema);

    expect(files.map((file) => file.path)).toEqual([
      "character/stage-4.png",
      "badges/pictograms/longest-run.svg",
    ]);
    expect(files[0]?.url).toMatch(
      /^\/api\/artwork\/files\/character\/stage-4\.png\?v=\d+-11$/,
    );
  });

  it("is empty without an artwork folder", async () => {
    const response = await request((await start(join(root, "nowhere"))).server)
      .get("/api/artwork")
      .expect(200);

    expect(parseBody(response, artworkManifestResponseSchema)).toEqual({
      files: [],
    });
  });

  it("lists a file added while the API runs", async () => {
    const testApi = await start();
    mkdirSync(join(root, "scenes"), { recursive: true });
    writeFileSync(join(root, "scenes", "stage-1.png"), PNG_BYTES);

    const response = await request(testApi.server).get("/api/artwork");

    expect(
      parseBody(response, artworkManifestResponseSchema).files.map(
        (file) => file.path,
      ),
    ).toContain("scenes/stage-1.png");
  });
});

describe("the artwork of a theme", () => {
  const themedRoot = mkdtempSync(join(tmpdir(), "lifeos-artwork-themes-"));
  const DARK_PNG_BYTES = Buffer.from([...PNG_BYTES, 7, 7, 7]);

  mkdirSync(join(themedRoot, "character"), { recursive: true });
  mkdirSync(join(themedRoot, "default-dark", "character"), { recursive: true });
  mkdirSync(join(themedRoot, "default-dark", "elsewhere"), { recursive: true });
  writeFileSync(join(themedRoot, "character", "stage-4.png"), PNG_BYTES);
  writeFileSync(
    join(themedRoot, "default-dark", "character", "stage-4.png"),
    DARK_PNG_BYTES,
  );
  writeFileSync(
    join(themedRoot, "default-dark", "elsewhere", "stage-4.png"),
    DARK_PNG_BYTES,
  );

  afterAll(() => {
    rmSync(themedRoot, { recursive: true, force: true });
  });

  it("is listed after the shared files, under the folder of the theme", async () => {
    const response = await request((await start(themedRoot)).server)
      .get("/api/artwork")
      .expect(200);
    const { files } = parseBody(response, artworkManifestResponseSchema);

    expect(files.map((file) => file.path)).toEqual([
      "character/stage-4.png",
      "default-dark/character/stage-4.png",
    ]);
    expect(files[1]?.url).toMatch(
      /^\/api\/artwork\/files\/default-dark\/character\/stage-4\.png\?v=\d+-14$/,
    );
  });

  it("is served through the address of the manifest, apart from the shared file", async () => {
    const testApi = await start(themedRoot);
    const { files } = parseBody(
      await request(testApi.server).get("/api/artwork"),
      artworkManifestResponseSchema,
    );

    const shared = await request(testApi.server)
      .get(files[0]?.url ?? "")
      .expect(200);
    const themed = await request(testApi.server)
      .get(files[1]?.url ?? "")
      .expect(200)
      .expect("Content-Type", "image/png")
      .expect("Cache-Control", "public, max-age=31536000, immutable");

    expect(Buffer.compare(shared.body as Buffer, PNG_BYTES)).toBe(0);
    expect(Buffer.compare(themed.body as Buffer, DARK_PNG_BYTES)).toBe(0);
  });

  it("answers 404 for a file of a theme that is not listed", async () => {
    const testApi = await start(themedRoot);

    for (const path of [
      "default-dark/character/stage-9.png",
      "default-dark/elsewhere/stage-4.png",
      "default-dark/..%2Fcharacter%2Fstage-4.png",
      "pixel-art/character/stage-4.png",
    ]) {
      await request(testApi.server)
        .get(`/api/artwork/files/${path}`)
        .expect(404);
    }
  });
});

describe("GET /api/artwork/files/:path", () => {
  it("serves a PNG file through the address of the manifest", async () => {
    const testApi = await start();
    const manifest = parseBody(
      await request(testApi.server).get("/api/artwork"),
      artworkManifestResponseSchema,
    );

    const response = await request(testApi.server)
      .get(manifest.files[0]?.url ?? "")
      .expect(200)
      .expect("Content-Type", "image/png")
      .expect("Cache-Control", "public, max-age=31536000, immutable")
      .expect("X-Content-Type-Options", "nosniff");

    expect(Buffer.compare(response.body as Buffer, PNG_BYTES)).toBe(0);
  });

  it("serves an SVG file as an image that cannot run anything", async () => {
    const response = await request((await start()).server)
      .get("/api/artwork/files/badges/pictograms/longest-run.svg")
      .expect(200)
      .expect("Content-Type", /^image\/svg\+xml/)
      .expect(
        "Content-Security-Policy",
        "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      );

    expect(Buffer.from(response.body as Buffer).toString()).toBe(SVG_TEXT);
  });

  it("answers 404 for a file that is not listed, also outside the folder", async () => {
    const testApi = await start();

    for (const path of [
      "character/stage-9.png",
      "secret.png",
      "character/..%2Fsecret.png",
      "..%2F..%2Fpackage.json",
    ]) {
      await request(testApi.server)
        .get(`/api/artwork/files/${path}`)
        .expect(404);
    }
  });
});
