import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  CHANGELOG_HEADER,
  FALLBACK_REPOSITORY,
  highestListedReport,
  isReportFile,
  releaseRepository,
  releasedSection,
  reportOf,
  reportsSince,
  sectionOf,
  withAbsoluteReportLinks,
  withSection,
} from "./changelog.ts";
import {
  commandsAfterTheMerge,
  commandsOnTheReleaseBranch,
  releaseInstructions,
} from "./git-commands.ts";
import {
  PACKAGE_FILES,
  versionedLock,
  versionedManifest,
} from "./package-versions.ts";
import { planRelease, writeRelease } from "./release.ts";
import {
  compareVersions,
  formatVersion,
  isPreRelease,
  parseVersion,
} from "./semantic-version.ts";

function version(text: string) {
  const parsed = parseVersion(text);
  if (parsed === null) {
    throw new Error(`${text} should parse`);
  }
  return parsed;
}

describe("semantic versions", () => {
  it("read and write versions with a pre-release part", () => {
    expect(formatVersion(version("0.1.0"))).toBe("0.1.0");
    expect(formatVersion(version("1.0.0-rc.1"))).toBe("1.0.0-rc.1");
    expect(isPreRelease(version("1.0.0-rc.1"))).toBe(true);
    expect(isPreRelease(version("1.0.0"))).toBe(false);
  });

  it.each(["v0.1.0", "0.1", "01.0.0", "1.0.0-", "1.0.0-01", "latest", ""])(
    "refuse %j",
    (text) => {
      expect(parseVersion(text)).toBeNull();
    },
  );

  it("order versions by semantic precedence", () => {
    const ordered = [
      "0.0.0",
      "0.1.0-alpha",
      "0.1.0-alpha.1",
      "0.1.0-alpha.beta",
      "0.1.0-beta.2",
      "0.1.0-beta.11",
      "0.1.0-rc.1",
      "0.1.0",
      "0.2.0",
      "1.0.0",
    ];
    const shuffled = [...ordered].reverse();
    expect(
      shuffled.map(version).sort(compareVersions).map(formatVersion),
    ).toEqual(ordered);
  });
});

describe("the changelog", () => {
  const REPORTS = [
    reportOf(
      "0031-files-explorer.md",
      "# Report 0031 — Files: explorer layout\n",
    ),
    reportOf(
      "0032-production-release.md",
      "# Report 0032 — Production release\n",
    ),
    reportOf("0030-files.md", "# Report 0030 — Files\n"),
  ];

  it("knows a report by its file and its first heading", () => {
    expect(REPORTS[0]).toEqual({
      number: 31,
      file: "0031-files-explorer.md",
      title: "Files: explorer layout",
    });
    expect(isReportFile("0032-production-release.md")).toBe(true);
    expect(isReportFile("0032-progress.md")).toBe(false);
    expect(isReportFile("0031-files-explorer")).toBe(false);
  });

  it("lists every report in the first release, in order", () => {
    const section = sectionOf("0.1.0", "2026-11-24", reportsSince(REPORTS, ""));
    expect(section).toBe(
      [
        "## [0.1.0] — 2026-11-24",
        "",
        "- 0030 — Files ([report](docs/reports/0030-files.md))",
        "- 0031 — Files: explorer layout ([report](docs/reports/0031-files-explorer.md))",
        "- 0032 — Production release ([report](docs/reports/0032-production-release.md))",
        "",
      ].join("\n"),
    );
  });

  it("lists only the reports merged since the last release, the newest section first", () => {
    const first = withSection(
      "",
      sectionOf("0.1.0", "2026-11-24", reportsSince(REPORTS.slice(0, 1), "")),
    );
    expect(highestListedReport(first)).toBe(31);
    const second = withSection(
      first,
      sectionOf("0.2.0", "2026-12-01", reportsSince(REPORTS, first)),
    );

    expect(second.startsWith(CHANGELOG_HEADER)).toBe(true);
    expect(second.indexOf("## [0.2.0]")).toBeLessThan(
      second.indexOf("## [0.1.0]"),
    );
    expect(releasedSection(second, "0.2.0")).toEqual({
      date: "2026-12-01",
      body: "- 0032 — Production release ([report](docs/reports/0032-production-release.md))",
    });
    expect(releasedSection(second, "0.1.0")?.body).toContain("0031");
    expect(releasedSection(second, "0.3.0")).toBeNull();
  });

  it("says when no report was merged", () => {
    expect(sectionOf("0.1.1", "2026-11-25", [])).toContain(
      "- No task report since the version before.",
    );
  });

  it("links the reports of the release notes to their file at the tag", () => {
    const body = [
      "- 0042 — Local preview ([report](docs/reports/0042-local-preview.md))",
      "- 0043 — Alcohol figure ([report](docs/reports/0043-alcohol-figure-two-lines.md))",
    ].join("\n");
    expect(withAbsoluteReportLinks(body, "someone/LifeOS", "0.4.2")).toBe(
      [
        "- 0042 — Local preview ([report](https://github.com/someone/LifeOS/blob/v0.4.2/docs/reports/0042-local-preview.md))",
        "- 0043 — Alcohol figure ([report](https://github.com/someone/LifeOS/blob/v0.4.2/docs/reports/0043-alcohol-figure-two-lines.md))",
      ].join("\n"),
    );
  });

  it("leaves the release notes without report links unchanged", () => {
    const body = "- No task report since the version before.";
    expect(withAbsoluteReportLinks(body, "someone/LifeOS", "0.1.1")).toBe(body);
  });

  it("keeps the relative report links in the changelog itself", () => {
    const changelog = withSection(
      "",
      sectionOf("0.2.0", "2026-12-01", [
        { number: 32, file: "0032-production-release.md", title: "Release" },
      ]),
    );
    expect(changelog).toContain(
      "([report](docs/reports/0032-production-release.md))",
    );
    expect(changelog).not.toContain("https://github.com/");
  });

  it("takes the repository of the release from the workflow environment", () => {
    expect(releaseRepository({ GITHUB_REPOSITORY: "someone/LifeOS" })).toBe(
      "someone/LifeOS",
    );
  });

  it("falls back to the public repository when the environment names none", () => {
    expect(FALLBACK_REPOSITORY).toBe("Loic1363/LifeOS");
    expect(releaseRepository({})).toBe(FALLBACK_REPOSITORY);
    expect(releaseRepository({ GITHUB_REPOSITORY: " " })).toBe(
      FALLBACK_REPOSITORY,
    );
  });
});

describe("the versions in the package files", () => {
  it("change the version and the internal dependencies of a package.json", () => {
    const manifest = JSON.stringify(
      {
        name: "@lifeos/api",
        version: "0.0.0",
        dependencies: { "@lifeos/contracts": "0.0.0", pg: "8.23.1" },
      },
      null,
      2,
    );
    expect(JSON.parse(versionedManifest(manifest, "0.1.0"))).toEqual({
      name: "@lifeos/api",
      version: "0.1.0",
      dependencies: { "@lifeos/contracts": "0.1.0", pg: "8.23.1" },
    });
  });

  it("change the workspaces of the lock file and nothing else", () => {
    const lock = {
      name: "lifeos",
      version: "0.0.0",
      lockfileVersion: 3,
      packages: {
        "": { name: "lifeos", version: "0.0.0" },
        "apps/api": {
          name: "@lifeos/api",
          version: "0.0.0",
          dependencies: { "@lifeos/contracts": "0.0.0", pg: "8.23.1" },
        },
        "node_modules/@lifeos/api": { resolved: "apps/api", link: true },
        "node_modules/pg": { version: "8.23.1" },
      },
    };
    const changed: unknown = JSON.parse(
      versionedLock(JSON.stringify(lock), "0.1.0"),
    );
    expect(changed).toEqual({
      ...lock,
      version: "0.1.0",
      packages: {
        "": { name: "lifeos", version: "0.1.0" },
        "apps/api": {
          name: "@lifeos/api",
          version: "0.1.0",
          dependencies: { "@lifeos/contracts": "0.1.0", pg: "8.23.1" },
        },
        "node_modules/@lifeos/api": { resolved: "apps/api", link: true },
        "node_modules/pg": { version: "8.23.1" },
      },
    });
  });
});

describe("the release", () => {
  it("takes a version above the current one, with or without a v", () => {
    expect(planRelease("0.0.0", "0.1.0")).toEqual({
      current: "0.0.0",
      next: "0.1.0",
    });
    expect(planRelease("0.1.0", "v0.2.0-rc.1").next).toBe("0.2.0-rc.1");
    expect(() => planRelease("0.1.0", "0.1.0")).toThrow("must be above");
    expect(() => planRelease("0.2.0", "0.2.0-rc.1")).toThrow("must be above");
    expect(() => planRelease("0.1.0", "next")).toThrow(
      "is not a semantic version",
    );
  });

  it("prints the branch, pull request and tag commands, and runs none", () => {
    expect(commandsOnTheReleaseBranch("0.1.0")).toEqual([
      "git switch -c release/v0.1.0",
      "git add CHANGELOG.md package-lock.json package.json packages/contracts/package.json apps/api/package.json apps/web/package.json apps/updater/package.json tools/release/package.json",
      'git commit -m "Release v0.1.0"',
      "git push -u origin release/v0.1.0",
    ]);
    expect(commandsAfterTheMerge("0.1.0")).toEqual([
      "git switch main",
      "git pull --ff-only",
      'git tag -a v0.1.0 -m "LifeOS 0.1.0"',
      "git push origin v0.1.0",
    ]);
    expect(releaseInstructions("0.1.0")).toContain(
      "Open a pull request from release/v0.1.0 to main",
    );
    for (const file of readdirSync(import.meta.dirname)) {
      if (file.endsWith(".ts") && !file.endsWith(".spec.ts")) {
        expect(
          readFileSync(join(import.meta.dirname, file), "utf8"),
        ).not.toMatch(/child_process|execSync|spawn\(/);
      }
    }
  });

  describe("in a repository", () => {
    let root: string;

    beforeEach(() => {
      root = mkdtempSync(join(tmpdir(), "lifeos-release-"));
      for (const file of PACKAGE_FILES) {
        mkdirSync(join(root, file, ".."), { recursive: true });
        writeFileSync(
          join(root, file),
          `${JSON.stringify({ name: file, version: "0.0.0", dependencies: { "@lifeos/contracts": "0.0.0" } }, null, 2)}\n`,
        );
      }
      writeFileSync(
        join(root, "package-lock.json"),
        JSON.stringify({
          version: "0.0.0",
          packages: { "": { version: "0.0.0" } },
        }),
      );
      mkdirSync(join(root, "docs", "reports"), { recursive: true });
      writeFileSync(
        join(root, "docs", "reports", "0001-bootstrap.md"),
        "# Report 0001 — Bootstrap\n",
      );
      writeFileSync(
        join(root, "docs", "reports", "0002-progress.md"),
        "# Progress\n",
      );
    });

    afterEach(() => {
      rmSync(root, { recursive: true, force: true });
    });

    it("writes the version everywhere and a dated section into a new changelog", () => {
      const section = writeRelease(root, "0.1.0", new Date(2026, 10, 24, 9));

      for (const file of PACKAGE_FILES) {
        expect(
          JSON.parse(readFileSync(join(root, file), "utf8")),
        ).toMatchObject({
          version: "0.1.0",
          dependencies: { "@lifeos/contracts": "0.1.0" },
        });
      }
      const lock: unknown = JSON.parse(
        readFileSync(join(root, "package-lock.json"), "utf8"),
      );
      expect(lock).toMatchObject({ version: "0.1.0" });
      expect(section).toBe(
        "## [0.1.0] — 2026-11-24\n\n- 0001 — Bootstrap ([report](docs/reports/0001-bootstrap.md))\n",
      );
      expect(readFileSync(join(root, "CHANGELOG.md"), "utf8")).toBe(
        `${CHANGELOG_HEADER}\n${section}`,
      );
    });
  });
});
