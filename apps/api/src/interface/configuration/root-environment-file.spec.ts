import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  type WritableEnvironment,
  fillMissingVariables,
  loadRootEnvironmentFile,
} from "./root-environment-file.js";

const GIVEN_URL = "postgresql://lifeos:given@127.0.0.1:5433/scratch_test";
const FILE_URL = "postgresql://lifeos:file@127.0.0.1:5432/lifeos";

describe("the root environment file", () => {
  let folder: string;
  let file: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "lifeos-environment-file-"));
    file = join(folder, "scratch.env");
    writeFileSync(
      file,
      [`DATABASE_URL=${FILE_URL}`, "API_PORT=4000", 'QUOTED="two words"'].join(
        "\n",
      ),
    );
  });

  afterEach(() => {
    rmSync(folder, { recursive: true, force: true });
  });

  it("keeps a DATABASE_URL that is already set, whatever the file says", () => {
    const environment: WritableEnvironment = { DATABASE_URL: GIVEN_URL };

    loadRootEnvironmentFile(environment, file);

    expect(environment["DATABASE_URL"]).toBe(GIVEN_URL);
  });

  it("takes a missing DATABASE_URL from the file", () => {
    const environment: WritableEnvironment = {};

    loadRootEnvironmentFile(environment, file);

    expect(environment["DATABASE_URL"]).toBe(FILE_URL);
  });

  it("fills every other missing variable next to the one that was kept", () => {
    const environment: WritableEnvironment = { DATABASE_URL: GIVEN_URL };

    loadRootEnvironmentFile(environment, file);

    expect(environment).toEqual({
      DATABASE_URL: GIVEN_URL,
      API_PORT: "4000",
      QUOTED: "two words",
    });
  });

  it("keeps a variable that is set to an empty text", () => {
    const environment: WritableEnvironment = { DATABASE_URL: "", API_PORT: "" };

    loadRootEnvironmentFile(environment, file);

    expect(environment["DATABASE_URL"]).toBe("");
    expect(environment["API_PORT"]).toBe("");
  });

  it("keeps the given value when the file is loaded a second time", () => {
    const environment: WritableEnvironment = { DATABASE_URL: GIVEN_URL };

    loadRootEnvironmentFile(environment, file);
    writeFileSync(file, "DATABASE_URL=postgresql://other@db.example/other");
    loadRootEnvironmentFile(environment, file);

    expect(environment["DATABASE_URL"]).toBe(GIVEN_URL);
  });

  it("changes nothing when the file does not exist", () => {
    const environment: WritableEnvironment = { DATABASE_URL: GIVEN_URL };

    loadRootEnvironmentFile(environment, join(folder, "absent.env"));

    expect(environment).toEqual({ DATABASE_URL: GIVEN_URL });
  });

  it("keeps the variables of the running process as well", () => {
    const name = "LIFEOS_ENVIRONMENT_FILE_SPEC_URL";
    writeFileSync(file, `${name}=${FILE_URL}\n${name}_ABSENT=from-file`);
    process.env[name] = GIVEN_URL;
    try {
      loadRootEnvironmentFile(process.env, file);

      expect(process.env[name]).toBe(GIVEN_URL);
      expect(process.env[`${name}_ABSENT`]).toBe("from-file");
    } finally {
      Reflect.deleteProperty(process.env, name);
      Reflect.deleteProperty(process.env, `${name}_ABSENT`);
    }
  });
});

describe("filling missing variables", () => {
  it("never replaces a value and skips a variable the file leaves undefined", () => {
    const environment: WritableEnvironment = { KEPT: "environment" };

    fillMissingVariables(environment, {
      KEPT: "file",
      ADDED: "file",
      SKIPPED: undefined,
    });

    expect(environment).toEqual({ KEPT: "environment", ADDED: "file" });
  });
});
