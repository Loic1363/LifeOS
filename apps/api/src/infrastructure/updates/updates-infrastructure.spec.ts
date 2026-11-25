import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RELEASES_TOKEN } from "../../../test/fake-updates.js";
import {
  ReleasesUnavailableError,
  UpdaterRefusedError,
  UpdaterUnavailableError,
} from "../../application/updates/updates-ports.js";
import {
  FileReleasesTokenStore,
  FileUpdatePreferencesStore,
  TOKEN_FILE,
} from "./file-update-stores.js";
import {
  GithubReleasesSource,
  expiryDateOf,
} from "./github-releases-source.js";
import { HttpUpdaterClient } from "./http-updater-client.js";

let folder = "";

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "lifeos-updates-"));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

interface Seen {
  url: string;
  headers: Record<string, string>;
}

function fakeFetch(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
  seen: Seen[] = [],
): typeof fetch {
  return (input, init) => {
    seen.push({
      url:
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url,
      headers: { ...(init?.headers as Record<string, string>) },
    });
    return Promise.resolve(
      new Response(JSON.stringify(body), { status, headers }),
    );
  };
}

const RELEASES = [
  {
    tag_name: "v0.2.1",
    name: "LifeOS 0.2.1",
    body: "- 0034 — Something",
    prerelease: false,
    draft: false,
    published_at: "2026-11-25T10:00:00Z",
  },
  {
    tag_name: "v0.3.0",
    name: "Draft",
    body: "",
    prerelease: false,
    draft: true,
    published_at: null,
  },
  {
    tag_name: "nightly",
    name: "Not a version",
    body: "",
    prerelease: true,
    published_at: "2026-11-25T10:00:00Z",
  },
];

describe("GithubReleasesSource", () => {
  it("reads the releases of the repository with the token and the expiry GitHub gives", async () => {
    const seen: Seen[] = [];
    const source = new GithubReleasesSource(
      "owner/lifeos",
      "https://api.example",
      fakeFetch(
        200,
        RELEASES,
        { "github-authentication-token-expiration": "2027-11-25 10:00:00 UTC" },
        seen,
      ),
    );
    const reading = await source.read(RELEASES_TOKEN);
    expect(reading).toEqual({
      releases: [
        {
          version: "0.2.1",
          tag: "v0.2.1",
          title: "LifeOS 0.2.1",
          publishedAt: new Date("2026-11-25T10:00:00Z"),
          notes: "- 0034 — Something",
          prerelease: false,
          sourceUrl: "https://github.com/owner/lifeos/blob/v0.2.1/",
        },
      ],
      tokenExpiresOn: "2027-11-25",
    });
    expect(seen[0]).toEqual({
      url: "https://api.example/repos/owner/lifeos/releases?per_page=50",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${RELEASES_TOKEN}`,
        "User-Agent": "LifeOS",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
  });

  it.each([
    [401, "refused"],
    [403, "refused"],
    [404, "refused"],
    [500, "unreachable"],
  ])("tells a status %d apart as %s", async (status, failure) => {
    const source = new GithubReleasesSource(
      "owner/lifeos",
      "https://api.example",
      fakeFetch(status, {}),
    );
    await expect(source.read(RELEASES_TOKEN)).rejects.toMatchObject({
      failure,
    });
  });

  it("says GitHub cannot be reached without network", async () => {
    const source = new GithubReleasesSource(
      "owner/lifeos",
      "https://api.example",
      () => Promise.reject(new TypeError("fetch failed")),
    );
    await expect(source.read(RELEASES_TOKEN)).rejects.toBeInstanceOf(
      ReleasesUnavailableError,
    );
  });

  it("reads the date of an expiry header", () => {
    expect(expiryDateOf("2027-11-25 10:00:00 UTC")).toBe("2027-11-25");
    expect(expiryDateOf(null)).toBeNull();
  });
});

describe("the files of the updates", () => {
  it("keep the token readable by its owner only, and no backup holds this folder", async () => {
    const tokens = new FileReleasesTokenStore(folder);
    expect(await tokens.read()).toBeNull();
    await tokens.write({ token: RELEASES_TOKEN, expiresOn: "2027-11-25" });
    expect(await tokens.read()).toEqual({
      token: RELEASES_TOKEN,
      expiresOn: "2027-11-25",
    });
    if (process.platform !== "win32") {
      expect((await stat(join(folder, TOKEN_FILE))).mode & 0o777).toBe(0o600);
    }
    await tokens.remove();
    expect(await tokens.read()).toBeNull();
  });

  it("read the preferences, off by default, and ignore anything unexpected", async () => {
    const preferences = new FileUpdatePreferencesStore(folder);
    expect((await preferences.read()).automatic).toBe(false);
    await writeFile(
      join(folder, "preferences.json"),
      JSON.stringify({ automatic: "yes", skippedVersion: 3 }),
    );
    expect(await preferences.read()).toEqual({
      automatic: false,
      skippedVersion: null,
      remindAfter: null,
      registryTokenExpiresOn: null,
      noticeSeenOperationId: null,
    });
    expect(await readFile(join(folder, "preferences.json"), "utf8")).toContain(
      "yes",
    );
  });
});

describe("HttpUpdaterClient", () => {
  it("sends the secret of the file and reads the state", async () => {
    await writeFile(join(folder, "secret"), `${"f".repeat(64)}\n`);
    const seen: Seen[] = [];
    const client = new HttpUpdaterClient(
      "http://updater:8080",
      join(folder, "secret"),
      fakeFetch(
        200,
        {
          installedVersion: "0.2.0",
          updaterVersion: "0.2.0",
          operation: null,
          lastOperation: null,
          services: [],
          dataDisk: null,
        },
        {},
        seen,
      ),
    );
    expect((await client.state()).installedVersion).toBe("0.2.0");
    expect(seen[0]?.headers["authorization"]).toBe(`Bearer ${"f".repeat(64)}`);
  });

  it("tells a refusal from an updater that does not answer", async () => {
    await writeFile(join(folder, "secret"), "f".repeat(64));
    const busy = new HttpUpdaterClient(
      "http://updater:8080",
      join(folder, "secret"),
      fakeFetch(409, {
        error: {
          code: "refused",
          message: "busy",
          refusal: { code: "busy", message: "busy" },
        },
      }),
    );
    await expect(busy.install("0.2.1", "user", null)).rejects.toEqual(
      new UpdaterRefusedError("busy", "busy"),
    );
    const refusingTheApi = new HttpUpdaterClient(
      "http://updater:8080",
      join(folder, "secret"),
      fakeFetch(401, {}),
    );
    await expect(refusingTheApi.state()).rejects.toBeInstanceOf(
      UpdaterUnavailableError,
    );
    const withoutSecret = new HttpUpdaterClient(
      "http://updater:8080",
      join(folder, "missing"),
    );
    await expect(withoutSecret.state()).rejects.toBeInstanceOf(
      UpdaterUnavailableError,
    );
    expect(new HttpUpdaterClient(null, null).configured).toBe(false);
  });
});
