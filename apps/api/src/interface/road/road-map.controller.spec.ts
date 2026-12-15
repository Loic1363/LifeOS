import { join } from "node:path";
import { Logger } from "@nestjs/common";
import {
  apiErrorResponseSchema,
  roadMapResponseSchema,
} from "@lifeos/contracts";
import request, { type Response } from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { type MapFolder, createMapFolder } from "../../../test/map-folder.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import {
  SYNTHETIC_BOUNDS,
  syntheticMapArchive,
} from "../../../test/synthetic-map-archive.js";
import { EMPTY_GOALS } from "../../domain/goals/goals.js";
import { NO_ROAD_MAP } from "../../infrastructure/road-map/file-road-map-archive.js";
import { roadMapNoticeOf } from "./road-map-access.js";

const TILE = "a piece of the map";

let api: TestApi | null = null;
let folder: MapFolder;

beforeEach(async () => {
  folder = await createMapFolder();
});

afterEach(async () => {
  await api?.app.close();
  api = null;
  await folder.remove();
  vi.restoreAllMocks();
});

async function start(roadMapFile?: string): Promise<TestApi> {
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(EMPTY_GOALS),
    clock: new FixedClock(new Date("2026-12-12T12:00:00Z")),
    ...(roadMapFile === undefined ? {} : { roadMapFile }),
  });
  return api;
}

async function startWithMap(compressed = true): Promise<TestApi> {
  await folder.write(
    syntheticMapArchive({
      tiles: [{ z: 2, x: 3, y: 2, content: TILE }],
      minZoom: 1,
      maxZoom: 2,
      compressed,
    }),
  );
  return start(folder.file);
}

async function versionOf({ server }: TestApi): Promise<string> {
  const map = parseBody(
    await request(server).get("/api/road/map"),
    roadMapResponseSchema,
  );
  return map.state === "installed" ? map.version : "";
}

async function tileOf({ server }: TestApi, address: string): Promise<Response> {
  return request(server)
    .get(`/api/road/map/tiles/${address}`)
    .buffer(true)
    .parse((response, done) => {
      const parts: Buffer[] = [];
      response.on("data", (part: Buffer) => parts.push(part));
      response.on("end", () => {
        done(null, Buffer.concat(parts));
      });
    });
}

describe("GET /api/road/map", () => {
  it("describes the installed map, never its path", async () => {
    const { server } = await startWithMap();

    const response = await request(server).get("/api/road/map");

    expect(response.status).toBe(200);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(parseBody(response, roadMapResponseSchema)).toMatchObject({
      state: "installed",
      minZoom: 1,
      maxZoom: 2,
      bounds: SYNTHETIC_BOUNDS,
    });
    expect(response.text).not.toContain("region");
  });

  it("answers missing without the setting, the file or the folder, and starts all the same", async () => {
    for (const file of [
      undefined,
      folder.file,
      join(folder.path, "no-folder", "region.pmtiles"),
    ]) {
      const { server, app } = await start(file);
      const response = await request(server).get("/api/road/map");
      expect(parseBody(response, roadMapResponseSchema)).toEqual({
        state: "missing",
      });
      await app.close();
    }
    api = null;
  });
});

describe("GET /api/road/map/tiles/:z/:x/:y", () => {
  it.each([true, false])(
    "sends a tile (compressed: %s), kept for long under the version of the map",
    async (compressed) => {
      const running = await startWithMap(compressed);

      const response = await tileOf(
        running,
        `2/3/2?version=${await versionOf(running)}`,
      );

      expect(response.status).toBe(200);
      expect(String(response.body)).toBe(TILE);
      expect(response.headers["content-type"]).toBe(
        "application/vnd.mapbox-vector-tile",
      );
      expect(response.headers["content-encoding"]).toBe(
        compressed ? "gzip" : undefined,
      );
      expect(response.headers["cache-control"]).toBe(
        "private, max-age=31536000, immutable",
      );
    },
  );

  it("never keeps a tile asked under no version or another one", async () => {
    const running = await startWithMap();

    for (const address of ["2/3/2", "2/3/2?version=older"]) {
      const response = await tileOf(running, address);
      expect(response.status).toBe(200);
      expect(response.headers["cache-control"]).toBe("private, no-cache");
    }
  });

  it("answers 204 outside the region, never kept, and 404 without a map", async () => {
    const running = await startWithMap();
    const outside = await tileOf(
      running,
      `2/0/0?version=${await versionOf(running)}`,
    );
    expect(outside.status).toBe(204);
    expect(outside.headers["cache-control"]).toBe("private, no-cache");
    await api?.app.close();

    const response = await tileOf(await start(), "2/3/2");
    expect(response.status).toBe(404);
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it.each([
    "0/0/0",
    "3/0/0",
    "2/4/0",
    "2/0/4",
    "2/-1/0",
    "2/1.5/0",
    "two/0/0",
    "2/0/0?file=secret",
    "2/..%2F..%2Fregion/0",
  ])("refuses %s", async (address) => {
    const { server } = await startWithMap();

    const response = await request(server).get(
      `/api/road/map/tiles/${address}`,
    );

    expect(response.status).toBe(400);
    expect(parseBody(response, apiErrorResponseSchema).error.code).toBe(
      "validation_failed",
    );
  });

  it("writes no tile address to the logs, whatever the answer", async () => {
    const lines: string[] = [];
    for (const level of ["log", "warn", "error", "debug", "verbose"] as const) {
      const keep = (...parts: unknown[]): void => {
        lines.push(parts.map(String).join(" "));
      };
      vi.spyOn(Logger, level).mockImplementation(keep);
      vi.spyOn(Logger.prototype, level).mockImplementation(keep);
      if (level !== "verbose") {
        vi.spyOn(console, level).mockImplementation(keep);
      }
    }
    for (const stream of [process.stdout, process.stderr]) {
      vi.spyOn(stream, "write").mockImplementation((part) => {
        lines.push(String(part));
        return true;
      });
    }
    const whole = syntheticMapArchive({
      tiles: [
        { z: 12, x: 4010, y: 2577, content: TILE },
        { z: 12, x: 4011, y: 2577, content: TILE },
      ],
      maxZoom: 12,
    });
    await folder.write(whole.subarray(0, whole.length - 1));
    const running = await start(folder.file);
    lines.length = 0;

    const statuses = [];
    for (const address of [
      "12/4010/2577",
      "12/4011/2577",
      "12/4012/2577",
      "13/4010/2577",
      "12/9999/2577",
    ]) {
      statuses.push((await tileOf(running, address)).status);
    }
    vi.restoreAllMocks();

    expect(statuses.sort()).toEqual([200, 204, 204, 400, 400]);
    expect(lines.join("\n")).toContain("Map file: it is cut short");
    expect(lines.join("\n")).not.toMatch(/401[0-2]|2577|9999|tiles\//);
  });
});

describe("the line written at start", () => {
  it("says when the map has no background, and nothing when it is installed", async () => {
    expect(await roadMapNoticeOf({ file: null }, NO_ROAD_MAP)).toBe(
      "ROAD_MAP_FILE is not set: the road map has no background",
    );
    expect(
      await roadMapNoticeOf({ file: "/map/region.pmtiles" }, NO_ROAD_MAP),
    ).toBe(
      "No map file could be read at ROAD_MAP_FILE: the road map has no background",
    );
    expect(
      await roadMapNoticeOf(
        { file: "/map/region.pmtiles" },
        {
          ...NO_ROAD_MAP,
          describe: () =>
            Promise.resolve({
              version: "v1",
              minZoom: 0,
              maxZoom: 1,
              bounds: SYNTHETIC_BOUNDS,
            }),
        },
      ),
    ).toBeNull();
  });
});
