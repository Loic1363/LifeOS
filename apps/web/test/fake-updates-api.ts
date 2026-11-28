import type {
  ApiErrorCode,
  FreshStartResponse,
  Operation,
  OperationDetail,
  OperationProgress,
  PlanResponse,
  SystemStatusResponse,
  UpdatesResponse,
} from "@lifeos/contracts";
import {
  AFTER_RESET_STATE,
  NEVER_RESET_STATE,
} from "../src/features/settings/fresh-start-samples";
import { STATUS_WITH_PROBLEMS } from "../src/features/updates/update-samples";

export const FILES_PASSWORD = "correct horse battery";

export const NO_UPDATER: UpdatesResponse = {
  installedVersion: "0.2.0",
  updaterStatus: "not-configured",
  releases: [],
  releasesState: { status: "not-configured", detail: null, checkedAt: null },
  automatic: false,
  offer: null,
  releasesToken: { set: false, expiresOn: null },
  registryTokenExpiresOn: null,
  operation: null,
  lastOperation: null,
  notice: null,
};

export interface FakeAnswer {
  readonly status: number;
  readonly body: unknown;
}

function refused(
  status: number,
  code: ApiErrorCode,
  message: string,
): FakeAnswer {
  return { status, body: { error: { code, message, issues: [] } } };
}

interface Body {
  readonly password?: unknown;
  readonly version?: unknown;
  readonly acceptedRestore?: unknown;
  readonly operationId?: unknown;
  readonly automatic?: unknown;
  readonly confirmation?: unknown;
}

export class FakeUpdatesApi {
  updates: UpdatesResponse = NO_UPDATER;
  progress: OperationProgress[] = [];
  history: Operation[] = [];
  details = new Map<string, OperationDetail>();
  plans = new Map<string, PlanResponse>();
  status: SystemStatusResponse = STATUS_WITH_PROBLEMS;
  started: Operation | null = null;
  freshStart: FreshStartResponse = NEVER_RESET_STATE;
  freshStartAfterReset: FreshStartResponse = AFTER_RESET_STATE;
  resetRefusal: FakeAnswer | null = null;
  readonly requests: { method: string; path: string; body: unknown }[] = [];
  private lastProgress: OperationProgress = {
    operation: null,
    lastOperation: null,
  };

  route(method: string, path: string, body: unknown): FakeAnswer | null {
    if (
      !path.startsWith("/updates") &&
      !path.startsWith("/fresh-start") &&
      path !== "/system-status"
    ) {
      return null;
    }
    this.requests.push({ method, path, body });
    const fields = (body ?? {}) as Body;
    const passwordGiven = (): FakeAnswer | null =>
      fields.password === FILES_PASSWORD
        ? null
        : refused(401, "wrong_password", "The password is not correct");
    if (method === "GET" && path === "/system-status") {
      return { status: 200, body: this.status };
    }
    if (method === "GET" && path === "/fresh-start") {
      return { status: 200, body: this.freshStart };
    }
    if (method === "POST" && path === "/fresh-start/reset") {
      const wrong = passwordGiven();
      if (wrong !== null) {
        return wrong;
      }
      if (fields.confirmation !== "RESET") {
        return refused(400, "validation_failed", "The request is invalid");
      }
      if (this.resetRefusal !== null) {
        return this.resetRefusal;
      }
      this.freshStart = this.freshStartAfterReset;
      return { status: 200, body: this.freshStart };
    }
    if (method === "POST" && path === "/fresh-start/undo") {
      const wrong = passwordGiven();
      if (wrong !== null) {
        return wrong;
      }
      return this.started === null
        ? refused(409, "reset_refused", "There is no fresh start to undo.")
        : { status: 202, body: this.started };
    }
    if (method === "GET" && path === "/updates") {
      return { status: 200, body: this.updates };
    }
    if (method === "POST" && path === "/updates/check") {
      return { status: 200, body: this.updates };
    }
    if (method === "GET" && path === "/updates/operation") {
      this.lastProgress = this.progress.shift() ?? this.lastProgress;
      return { status: 200, body: this.lastProgress };
    }
    if (method === "GET" && path === "/updates/history") {
      return { status: 200, body: { operations: this.history } };
    }
    if (method === "GET" && path.startsWith("/updates/history/")) {
      const detail = this.details.get(path.slice("/updates/history/".length));
      return detail === undefined
        ? refused(404, "not_found", "The requested resource does not exist")
        : { status: 200, body: detail };
    }
    if (method === "GET" && path.startsWith("/updates/plan/")) {
      const version = decodeURIComponent(path.slice("/updates/plan/".length));
      const plan = this.plans.get(version) ?? {
        version,
        installedVersion: this.updates.installedVersion,
        direction: "update",
        restore: null,
        refusal: null,
      };
      return { status: 200, body: plan };
    }
    if (method === "POST" && path === "/updates/install") {
      const wrong = passwordGiven();
      if (wrong !== null) {
        return wrong;
      }
      return this.started === null
        ? refused(
            409,
            "update_in_progress",
            "Another update or rollback is in progress.",
          )
        : { status: 202, body: this.started };
    }
    if (method === "PUT" && path === "/updates/preferences") {
      const wrong = passwordGiven();
      if (wrong !== null) {
        return wrong;
      }
      this.updates = { ...this.updates, automatic: fields.automatic === true };
      return { status: 200, body: this.updates };
    }
    if (method === "POST" && path === "/updates/remind-later") {
      this.updates = { ...this.updates, offer: null };
      return { status: 200, body: this.updates };
    }
    if (method === "POST" && path === "/updates/skip") {
      this.updates = { ...this.updates, offer: null };
      return { status: 200, body: this.updates };
    }
    if (method === "POST" && path === "/updates/notice-seen") {
      this.updates = { ...this.updates, notice: null };
      return { status: 200, body: this.updates };
    }
    return null;
  }

  callsTo(path: string): number {
    return this.requests.filter((request) => request.path === path).length;
  }
}
