import { describe, expect, it } from "vitest";
import {
  type ObservedService,
  leftoversOf,
  onlyStartedAgain,
  startedAgain,
  withoutContainer,
} from "./leftovers.ts";

function observed(
  service: string,
  containerId: string | null,
  state: string,
  exitCode: number | null = null,
): ObservedService {
  return { service, containerId, state, health: "none", exitCode };
}

const FAILED_MIGRATE = observed("migrate", "aaa", "exited", 1);
const STOPPING_API = observed("api", "bbb", "restarting");
const BEFORE = leftoversOf([FAILED_MIGRATE, STOPPING_API]);

describe("the containers left by an earlier start", () => {
  it("are not started again while they are as they were", () => {
    const started = startedAgain(
      BEFORE,
      [FAILED_MIGRATE, STOPPING_API],
      new Set(),
    );
    expect([...started]).toEqual([]);
    expect(onlyStartedAgain([FAILED_MIGRATE, STOPPING_API], started)).toEqual(
      [],
    );
  });

  it("count as started again once Compose replaced the container", () => {
    const replaced = observed("migrate", "ccc", "exited", 1);
    const started = startedAgain(BEFORE, [replaced, STOPPING_API], new Set());
    expect([...started]).toEqual(["migrate"]);
    expect(onlyStartedAgain([replaced, STOPPING_API], started)).toEqual([
      replaced,
    ]);
  });

  it("count as started again once the same container changed its state or its exit code", () => {
    expect([
      ...startedAgain(
        BEFORE,
        [observed("migrate", "aaa", "running"), STOPPING_API],
        new Set(),
      ),
    ]).toEqual(["migrate"]);
    expect([
      ...startedAgain(
        BEFORE,
        [observed("migrate", "aaa", "exited", 0), STOPPING_API],
        new Set(),
      ),
    ]).toEqual(["migrate"]);
  });

  it("stay started again, also when they look as before later on", () => {
    const once = startedAgain(
      BEFORE,
      [observed("api", "bbb", "running"), FAILED_MIGRATE],
      new Set(),
    );
    const later = startedAgain(BEFORE, [STOPPING_API, FAILED_MIGRATE], once);
    expect([...later]).toEqual(["api"]);
  });

  it("do not include a service that did not exist before", () => {
    const proxy = observed("proxy", "ddd", "created");
    expect([...startedAgain(BEFORE, [proxy], new Set())]).toEqual(["proxy"]);
  });

  it("are told apart by their container, which the protocol of the updater does not carry", () => {
    expect(withoutContainer(FAILED_MIGRATE)).toEqual({
      service: "migrate",
      state: "exited",
      health: "none",
      exitCode: 1,
    });
  });
});
