import { describe, expect, it } from "vitest";
import type { ServiceState } from "@lifeos/contracts";
import {
  healthVerdict,
  notHealthyReason,
  pullFailureOf,
  timeoutReason,
} from "./health-verdict.ts";
import { MANIFEST_OF_VERSIONS_WITHOUT_ONE } from "./stack-manifest.ts";

const MANIFEST = MANIFEST_OF_VERSIONS_WITHOUT_ONE;

function service(
  name: string,
  state: string,
  health: ServiceState["health"] = "none",
  exitCode: number | null = null,
): ServiceState {
  return { service: name, state, health, exitCode };
}

const MIGRATED = service("migrate", "exited", "none", 0);

const HEALTHY = [
  MIGRATED,
  service("api", "running", "healthy"),
  service("proxy", "running", "healthy"),
];

describe("healthVerdict", () => {
  it("is healthy when the migrations ended well, api and proxy are healthy and the API answers the version", () => {
    expect(
      healthVerdict(
        MANIFEST,
        "0.2.1",
        { services: HEALTHY, apiVersion: "0.2.1" },
        {},
      ),
    ).toEqual({ kind: "healthy" });
  });

  it("waits while the API answers another version", () => {
    expect(
      healthVerdict(
        MANIFEST,
        "0.2.1",
        { services: HEALTHY, apiVersion: "0.2.0" },
        {},
      ).kind,
    ).toBe("waiting");
  });

  it("fails at once when the migrations end with an error", () => {
    expect(
      healthVerdict(
        MANIFEST,
        "0.2.1",
        {
          services: [service("migrate", "exited", "none", 1)],
          apiVersion: null,
        },
        {},
      ),
    ).toEqual({
      kind: "failed",
      failure: "migration-failed",
      reason: "The service migrate ended with the exit code 1.",
    });
  });

  it("keeps waiting for an API that is only unhealthy, since a long start is not a failure", () => {
    const verdict = healthVerdict(
      MANIFEST,
      "0.2.1",
      {
        services: [MIGRATED, service("api", "running", "unhealthy")],
        apiVersion: null,
      },
      {},
    );
    expect(verdict.kind).toBe("waiting");
  });

  it("fails when a service keeps stopping for three polls in a row", () => {
    const observation = {
      services: [MIGRATED, service("api", "restarting")],
      apiVersion: null,
    };
    const first = healthVerdict(MANIFEST, "0.2.1", observation, {});
    expect(first).toEqual({
      kind: "waiting",
      stoppedPolls: { api: 1, proxy: 0 },
    });
    const second = healthVerdict(MANIFEST, "0.2.1", observation, { api: 1 });
    expect(second.kind).toBe("waiting");
    expect(healthVerdict(MANIFEST, "0.2.1", observation, { api: 2 })).toEqual({
      kind: "failed",
      failure: "unhealthy",
      reason: "The service api keeps stopping (restarting).",
    });
    expect(
      healthVerdict(
        MANIFEST,
        "0.2.1",
        { services: HEALTHY, apiVersion: null },
        { api: 2 },
      ),
    ).toEqual({ kind: "waiting", stoppedPolls: { api: 0, proxy: 0 } });
  });

  it("says what was still waiting when the time is up", () => {
    expect(
      timeoutReason(MANIFEST, "0.2.1", {
        services: [MIGRATED, service("api", "running", "starting")],
        apiVersion: null,
      }),
    ).toBe(
      "Version 0.2.1 was not healthy within 10 minutes: migrate exited; api running, starting; proxy not found. The API answered version nothing instead of 0.2.1.",
    );
  });
});

describe("notHealthyReason", () => {
  it("names the services that are not healthy when Compose gives up first", () => {
    expect(
      notHealthyReason(MANIFEST, {
        services: [
          MIGRATED,
          service("api", "restarting"),
          service("proxy", "created"),
        ],
        apiVersion: null,
      }),
    ).toBe(
      "The services api (restarting), proxy (created) did not become healthy.",
    );
    expect(
      notHealthyReason(MANIFEST, {
        services: [
          MIGRATED,
          service("api", "running", "unhealthy"),
          service("proxy", "running", "healthy"),
        ],
        apiVersion: null,
      }),
    ).toBe("The service api (running, unhealthy) did not become healthy.");
    expect(
      notHealthyReason(MANIFEST, { services: HEALTHY, apiVersion: "0.2.1" }),
    ).toBeNull();
  });
});

describe("pullFailureOf", () => {
  it.each([
    'Error response from daemon: Head "https://ghcr.io/v2/owner/lifeos-api/manifests/0.2.1": unauthorized',
    "denied: requested access to the resource is denied",
    "no basic auth credentials",
  ])("tells a refused registry token from %j", (text) => {
    expect(pullFailureOf(text)).toBe("pull-unauthorized");
  });

  it("calls anything else a failed download", () => {
    expect(pullFailureOf("dial tcp: lookup ghcr.io: no such host")).toBe(
      "pull-failed",
    );
  });
});
