import { timingSafeEqual } from "node:crypto";
import {
  type IncomingMessage,
  type Server,
  type ServerResponse,
  createServer,
} from "node:http";
import {
  installRequestSchema,
  noParametersSchema,
  operationIdSchema,
  semanticVersionSchema,
} from "@lifeos/contracts";
import {
  BackupRefused,
  PlanChanged,
  PlanRefused,
  ResetUndoRefused,
  type UpdaterService,
} from "../application/updater-service.ts";

export const MAX_BODY_BYTES = 4096;
export const MINIMUM_SECRET_LENGTH = 32;

export interface ServerOptions {
  readonly service: UpdaterService;
  readonly secret: () => Promise<string | null>;
  readonly peerAllowed: (address: string) => Promise<boolean>;
  readonly log: (message: string) => void;
}

type ErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "method_not_allowed"
  | "invalid"
  | "refused"
  | "plan_changed"
  | "internal";

const STATUS_OF: Readonly<Record<ErrorCode, number>> = {
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  method_not_allowed: 405,
  invalid: 400,
  refused: 409,
  plan_changed: 409,
  internal: 500,
};

export function normalisedAddress(address: string | undefined): string {
  const text = address ?? "";
  return text.startsWith("::ffff:") ? text.slice(7) : text;
}

export function isLoopback(address: string | undefined): boolean {
  const normalised = normalisedAddress(address);
  return normalised === "::1" || normalised.startsWith("127.");
}

export function secretMatches(
  header: string | undefined,
  secret: string | null,
): boolean {
  if (
    secret === null ||
    secret.length < MINIMUM_SECRET_LENGTH ||
    header === undefined
  ) {
    return false;
  }
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function send(response: ServerResponse, status: number, body: unknown): void {
  const text = body === undefined ? "" : JSON.stringify(body);
  response.writeHead(status, {
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  response.end(text);
}

function refuse(
  response: ServerResponse,
  code: ErrorCode,
  message: string,
  extra: Record<string, unknown> = {},
): void {
  send(response, STATUS_OF[code], { error: { code, message, ...extra } });
}

class BodyTooLarge extends Error {}

function readBody(request: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new BodyTooLarge());
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown);
      } catch {
        resolve(undefined);
      }
    });
    request.on("error", reject);
  });
}

const NO_PARAMETER_MESSAGE =
  "This action takes no parameter: the updater chooses the backup and the database itself.";

async function takesNoParameter(request: IncomingMessage): Promise<boolean> {
  return noParametersSchema.safeParse(await readBody(request)).success;
}

async function route(
  request: IncomingMessage,
  response: ServerResponse,
  service: UpdaterService,
): Promise<void> {
  const url = new URL(request.url ?? "/", "http://updater");
  const method = request.method ?? "GET";
  const path = url.pathname;
  if (path === "/state") {
    if (method !== "GET") {
      refuse(response, "method_not_allowed", "GET only");
      return;
    }
    send(response, 200, await service.state());
    return;
  }
  if (path === "/plan") {
    if (method !== "GET") {
      refuse(response, "method_not_allowed", "GET only");
      return;
    }
    const version = semanticVersionSchema.safeParse(
      url.searchParams.get("version"),
    );
    if (!version.success) {
      refuse(response, "invalid", "version must be a semantic version");
      return;
    }
    send(response, 200, await service.plan(version.data));
    return;
  }
  if (path === "/operations") {
    if (method === "GET") {
      send(response, 200, { operations: await service.history() });
      return;
    }
    if (method !== "POST") {
      refuse(response, "method_not_allowed", "GET or POST only");
      return;
    }
    const parsed = installRequestSchema.safeParse(await readBody(request));
    if (!parsed.success) {
      refuse(
        response,
        "invalid",
        "The request is not an install request of a version.",
      );
      return;
    }
    try {
      send(response, 202, await service.install(parsed.data));
    } catch (error) {
      if (error instanceof PlanRefused) {
        refuse(response, "refused", error.message, { refusal: error.refusal });
        return;
      }
      if (error instanceof PlanChanged) {
        refuse(response, "plan_changed", error.message, { plan: error.plan });
        return;
      }
      throw error;
    }
    return;
  }
  if (path === "/pre-reset-backups") {
    if (method !== "POST") {
      refuse(response, "method_not_allowed", "POST only");
      return;
    }
    if (!(await takesNoParameter(request))) {
      refuse(response, "invalid", NO_PARAMETER_MESSAGE);
      return;
    }
    try {
      send(response, 201, { backup: await service.takePreResetBackup() });
    } catch (error) {
      if (error instanceof BackupRefused) {
        refuse(response, "refused", error.message, {
          refusal: { code: error.code, message: error.message },
        });
        return;
      }
      throw error;
    }
    return;
  }
  if (path === "/reset-undo") {
    if (method === "GET") {
      send(response, 200, await service.resetUndoPlan());
      return;
    }
    if (method !== "POST") {
      refuse(response, "method_not_allowed", "GET or POST only");
      return;
    }
    if (!(await takesNoParameter(request))) {
      refuse(response, "invalid", NO_PARAMETER_MESSAGE);
      return;
    }
    try {
      send(response, 202, await service.undoReset());
    } catch (error) {
      if (error instanceof ResetUndoRefused) {
        refuse(response, "refused", error.message, { refusal: error.refusal });
        return;
      }
      throw error;
    }
    return;
  }
  const match = /^\/operations\/([^/]+)$/.exec(path);
  if (match !== null) {
    if (method !== "GET") {
      refuse(response, "method_not_allowed", "GET only");
      return;
    }
    const id = operationIdSchema.safeParse(match[1]);
    const detail = id.success ? await service.detail(id.data) : null;
    if (detail === null) {
      refuse(response, "not_found", "There is no such operation.");
      return;
    }
    send(response, 200, detail);
    return;
  }
  refuse(response, "not_found", "The updater has no such action.");
}

export function createUpdaterServer(options: ServerOptions): Server {
  return createServer((request, response) => {
    void (async () => {
      const peer = request.socket.remoteAddress;
      const url = new URL(request.url ?? "/", "http://updater");
      if (url.pathname === "/health") {
        if (isLoopback(peer) && request.method === "GET") {
          response.writeHead(204).end();
        } else {
          refuse(response, "not_found", "The updater has no such action.");
        }
        return;
      }
      if (!(await options.peerAllowed(normalisedAddress(peer)))) {
        options.log(
          `Refused a request from ${normalisedAddress(peer)}: not the API.`,
        );
        refuse(response, "forbidden", "The updater only answers the API.");
        return;
      }
      if (
        !secretMatches(request.headers.authorization, await options.secret())
      ) {
        options.log(
          `Refused a request from ${normalisedAddress(peer)}: no valid secret.`,
        );
        refuse(response, "unauthorized", "The updater needs its secret.");
        return;
      }
      await route(request, response, options.service);
    })().catch((error: unknown) => {
      if (error instanceof BodyTooLarge) {
        refuse(response, "invalid", "The request is too large.");
        return;
      }
      options.log(
        `The request failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      if (!response.headersSent) {
        refuse(response, "internal", "The updater could not answer.");
      }
    });
  });
}
