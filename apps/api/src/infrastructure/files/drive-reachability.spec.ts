import { describe, expect, it } from "vitest";
import { FixedClock } from "../../../test/fixed-clock.js";
import { DriveReachability } from "./drive-reachability.js";
import {
  codeOf,
  isMissing,
  isTaken,
  isUnreachableCode,
  translated,
} from "./file-system-errors.js";
import {
  TimeLimitError,
  isTimeLimitError,
  withTimeLimit,
} from "./time-limit.js";

const NOW = new Date("2026-11-19T19:00:00.000Z");

function failure(code: string): Error {
  return Object.assign(new Error(code), { code });
}

describe("withTimeLimit", () => {
  it("answers what arrives in time", async () => {
    expect(await withTimeLimit(Promise.resolve("listed"), 50)).toBe("listed");
  });

  it("passes on a failure that arrives in time", async () => {
    await expect(
      withTimeLimit(Promise.reject(failure("ENOENT")), 50),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("gives up on a call that does not answer", async () => {
    const never = new Promise<string>(() => undefined);

    const outcome = await withTimeLimit(never, 20).catch(
      (error: unknown) => error,
    );

    expect(outcome).toBeInstanceOf(TimeLimitError);
    expect(isTimeLimitError(outcome)).toBe(true);
  });
});

describe("DriveReachability", () => {
  it("refuses at once during the window that follows a failure", () => {
    const clock = new FixedClock(NOW);
    const reachability = new DriveReachability(clock, 10_000);

    expect(() => {
      reachability.refuseWhileUnreachable();
    }).not.toThrow();
    expect(reachability.markUnreachable().refusal).toBe("unreachable");
    expect(() => {
      reachability.refuseWhileUnreachable();
    }).toThrow("The drive can't be reached");

    clock.moveTo(new Date(NOW.getTime() + 10_000));

    expect(() => {
      reachability.refuseWhileUnreachable();
    }).not.toThrow();
  });
});

describe("the errors of the file system", () => {
  it("reads the code of an error, and none from anything else", () => {
    expect(codeOf(failure("EIO"))).toBe("EIO");
    expect(codeOf(new Error("plain"))).toBe("");
    expect(codeOf("text")).toBe("");
    expect(codeOf({ code: 5 })).toBe("");
  });

  it.each(["ETIMEDOUT", "EHOSTUNREACH", "ENETUNREACH", "EIO", "UNKNOWN"])(
    "takes %s for a drive that cannot be reached",
    (code) => {
      expect(isUnreachableCode(failure(code))).toBe(true);
    },
  );

  it("does not take a missing file or a taken name for an unreachable drive", () => {
    expect(isUnreachableCode(failure("ENOENT"))).toBe(false);
    expect(isUnreachableCode(failure("EEXIST"))).toBe(false);
    expect(isMissing(failure("ENOENT"))).toBe(true);
    expect(isMissing(failure("ENOTDIR"))).toBe(true);
    expect(isTaken(failure("EEXIST"))).toBe(true);
  });

  it.each([
    ["ENOENT", "not_found"],
    ["ENOTDIR", "not_found"],
    ["ENOSPC", "no_space"],
    ["EDQUOT", "no_space"],
    ["EACCES", "conflict"],
    ["EPERM", "conflict"],
    ["EBUSY", "conflict"],
  ])("translates %s", (code, refusal) => {
    expect(translated(failure(code))).toMatchObject({ refusal });
  });

  it("leaves any other failure as it is", () => {
    const other = failure("EMFILE");

    expect(translated(other)).toBe(other);
    expect(translated("text")).toEqual(new Error("text"));
  });
});
