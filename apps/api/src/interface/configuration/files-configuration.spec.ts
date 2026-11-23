import { posix, win32 } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_FILES_LIMITS } from "../../application/files/files-limits.js";
import {
  CACHE_INSIDE_ROOT_FAULT,
  RELATIVE_ROOT_FAULT,
  loadFilesConfiguration,
} from "./files-configuration.js";

const POSIX_REPOSITORY = "/home/lifeos/app";
const WINDOWS_REPOSITORY = "C:\\lifeos\\app";

describe("loadFilesConfiguration", () => {
  it("leaves Files not set up without a root", () => {
    for (const environment of [{}, { FILES_ROOT: "" }, { FILES_ROOT: "   " }]) {
      expect(
        loadFilesConfiguration(environment, POSIX_REPOSITORY, posix),
      ).toMatchObject({ root: null, fault: null });
    }
  });

  it("takes a share of Windows as the root", () => {
    const configuration = loadFilesConfiguration(
      { FILES_ROOT: " \\\\host\\share " },
      WINDOWS_REPOSITORY,
      win32,
    );

    expect(configuration).toMatchObject({
      root: "\\\\host\\share",
      fault: null,
      cachePath: "C:\\lifeos\\app\\.cache\\files-thumbnails",
      cacheMaxBytes: 500 * 1024 ** 2,
      callLimitMs: 5000,
      unreachableWindowMs: 10_000,
      limits: DEFAULT_FILES_LIMITS,
    });
  });

  it("takes a folder of the Raspberry Pi as the root", () => {
    expect(
      loadFilesConfiguration(
        { FILES_ROOT: "/mnt/ssd/files" },
        POSIX_REPOSITORY,
        posix,
      ),
    ).toMatchObject({
      root: "/mnt/ssd/files",
      fault: null,
      cachePath: "/home/lifeos/app/.cache/files-thumbnails",
    });
  });

  it("reads the cache folder and its size limit", () => {
    expect(
      loadFilesConfiguration(
        {
          FILES_ROOT: "/mnt/ssd/files",
          FILES_CACHE_PATH: "/var/cache/lifeos",
          FILES_CACHE_MAX_MB: "64",
        },
        POSIX_REPOSITORY,
        posix,
      ),
    ).toMatchObject({
      cachePath: "/var/cache/lifeos",
      cacheMaxBytes: 64 * 1024 ** 2,
    });
    expect(
      loadFilesConfiguration(
        { FILES_CACHE_PATH: "var/thumbnails" },
        POSIX_REPOSITORY,
        posix,
      ).cachePath,
    ).toBe("/home/lifeos/app/var/thumbnails");
  });

  it.each(["0", "-5", "many", ""])(
    "keeps 500 MB when the limit is %j",
    (limit) => {
      expect(
        loadFilesConfiguration(
          { FILES_CACHE_MAX_MB: limit },
          POSIX_REPOSITORY,
          posix,
        ).cacheMaxBytes,
      ).toBe(500 * 1024 ** 2);
    },
  );

  it("refuses a root that is not absolute, without repeating it", () => {
    const configuration = loadFilesConfiguration(
      { FILES_ROOT: "files" },
      POSIX_REPOSITORY,
      posix,
    );

    expect(configuration).toMatchObject({
      root: null,
      fault: RELATIVE_ROOT_FAULT,
    });
    expect(configuration.fault).not.toContain("files ");
  });

  it.each([
    ["the root itself", "/mnt/ssd/files"],
    ["a folder of the root", "/mnt/ssd/files/.cache"],
    ["a folder deep in the root", "/mnt/ssd/files/a/b/c"],
  ])("refuses a cache folder that is %s", (_, cachePath) => {
    expect(
      loadFilesConfiguration(
        { FILES_ROOT: "/mnt/ssd/files", FILES_CACHE_PATH: cachePath },
        POSIX_REPOSITORY,
        posix,
      ),
    ).toMatchObject({ root: null, fault: CACHE_INSIDE_ROOT_FAULT });
  });

  it("refuses a repository cache folder that the root contains", () => {
    expect(
      loadFilesConfiguration(
        { FILES_ROOT: "c:\\LIFEOS" },
        WINDOWS_REPOSITORY,
        win32,
      ),
    ).toMatchObject({ root: null, fault: CACHE_INSIDE_ROOT_FAULT });
  });

  it("accepts a cache folder beside the root", () => {
    expect(
      loadFilesConfiguration(
        {
          FILES_ROOT: "/mnt/ssd/files",
          FILES_CACHE_PATH: "/mnt/ssd/files-cache",
        },
        POSIX_REPOSITORY,
        posix,
      ),
    ).toMatchObject({ root: "/mnt/ssd/files", fault: null });
  });

  it("trusts the machine itself as the proxy without TRUSTED_PROXY", () => {
    expect(
      loadFilesConfiguration({}, POSIX_REPOSITORY, posix).trustedProxies,
    ).toEqual({ kind: "loopback" });
  });

  it("reads the addresses of TRUSTED_PROXY", () => {
    expect(
      loadFilesConfiguration(
        { TRUSTED_PROXY: "172.30.232.10" },
        POSIX_REPOSITORY,
        posix,
      ).trustedProxies,
    ).toEqual({ kind: "addresses", addresses: ["172.30.232.10"] });
  });

  it("stops the start-up on a TRUSTED_PROXY that is not a list of addresses", () => {
    expect(() =>
      loadFilesConfiguration(
        { TRUSTED_PROXY: "proxy" },
        POSIX_REPOSITORY,
        posix,
      ),
    ).toThrow(
      'TRUSTED_PROXY must list IP addresses separated by commas; "proxy" is not one',
    );
  });
});
