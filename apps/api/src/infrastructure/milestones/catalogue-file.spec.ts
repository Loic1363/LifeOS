import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadCatalogueFile } from "./catalogue-file.js";

const folder = mkdtempSync(join(tmpdir(), "lifeos-catalogue-"));

afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

function fileWith(name: string, content: string): string {
  const path = join(folder, name);
  writeFileSync(path, content);
  return path;
}

const DISTANCE = {
  id: "running-distance",
  family: "running-distance",
  category: "running",
  name: "Distance run",
  description: "Kilometres run in total.",
  tiers: [25, 100, 300, 1000, 2500],
};

describe("loadCatalogueFile", () => {
  it("reads the achievements of a file", () => {
    const path = fileWith("valid.json", JSON.stringify([DISTANCE]));

    expect(loadCatalogueFile(path)).toHaveLength(1);
  });

  it("applies a threshold edited in the file the next time it is read", () => {
    const path = fileWith("edited.json", JSON.stringify([DISTANCE]));
    const before = loadCatalogueFile(path)[0]?.tiers[0]?.threshold;
    writeFileSync(
      path,
      JSON.stringify([{ ...DISTANCE, tiers: [10, 100, 300, 1000, 2500] }]),
    );

    expect(before).toBe(25);
    expect(loadCatalogueFile(path)[0]?.tiers[0]?.threshold).toBe(10);
  });

  it("fails with a message that names the malformed entry", () => {
    const path = fileWith(
      "malformed.json",
      JSON.stringify([
        DISTANCE,
        { ...DISTANCE, id: "longest-run", tiers: [5, 10, 10, 21.1, 42.2] },
        { ...DISTANCE, id: "steps", family: "steps", tiers: [1] },
      ]),
    );

    expect(() => loadCatalogueFile(path)).toThrow(
      'achievements catalogue, entry 2 "longest-run": tiers must be five increasing numbers, or one number\nachievements catalogue, entry 3 "steps": family must be one of',
    );
  });

  it("fails clearly on a file that is missing or not JSON", () => {
    const missing = join(folder, "missing.json");
    const broken = fileWith("broken.json", "[{");

    expect(() => loadCatalogueFile(missing)).toThrow(
      `achievements catalogue: the file ${missing} cannot be read`,
    );
    expect(() => loadCatalogueFile(broken)).toThrow(
      `achievements catalogue: the file ${broken} is not valid JSON`,
    );
  });
});
