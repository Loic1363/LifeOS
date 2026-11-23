import request from "supertest";
import type { FilesConfiguration } from "../src/interface/configuration/files-configuration.js";
import { FakeDayLogRepository } from "./fake-day-log-repository.js";
import { FakeFilesLockRepository } from "./fake-files-lock-repository.js";
import { FakeGoalsRepository } from "./fake-goals-repository.js";
import { FakeQuickAccessRepository } from "./fake-quick-access-repository.js";
import { removeFolder, temporaryFolder } from "./files-folders.js";
import { FixedClock } from "./fixed-clock.js";
import { type TestApi, startTestApi } from "./start-test-api.js";

export const FILES_NOW = new Date("2026-11-19T19:00:00.000Z");
export const FILES_PASSWORD = "correct horse";
export const SESSION_COOKIE = "lifeos_files_session";

export interface FilesTestApi {
  readonly api: TestApi;
  readonly root: string;
  readonly cache: string;
  readonly lock: FakeFilesLockRepository;
  readonly quickAccess: FakeQuickAccessRepository;
  readonly clock: FixedClock;
  readonly pauses: number[];
  close(): Promise<void>;
}

export interface RegisteredRoute {
  readonly method: string;
  readonly path: string;
}

interface RouterLayer {
  readonly route?: {
    readonly path: string;
    readonly methods: Readonly<Record<string, boolean>>;
  };
}

interface ExpressApplication {
  readonly router: { readonly stack: readonly RouterLayer[] };
}

export async function startFilesTestApi(
  files: Partial<FilesConfiguration> = {},
): Promise<FilesTestApi> {
  const root = temporaryFolder("http-root");
  const cache = temporaryFolder("http-cache");
  const lock = new FakeFilesLockRepository();
  const quickAccess = new FakeQuickAccessRepository();
  const clock = new FixedClock(FILES_NOW);
  const pauses: number[] = [];
  const api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock,
    files: { root, cachePath: cache, ...files },
    filesLock: lock,
    quickAccess,
    pauses,
  });
  return {
    api,
    root,
    cache,
    lock,
    quickAccess,
    clock,
    pauses,
    close: async () => {
      await api.app.close();
      removeFolder(root);
      removeFolder(cache);
    },
  };
}

export function cookieOf(response: request.Response): string {
  const header: unknown = response.headers["set-cookie"];
  const first = Array.isArray(header) ? String(header[0]) : String(header);
  return first.split(";")[0] ?? "";
}

export async function setPassword(
  files: FilesTestApi,
  password = FILES_PASSWORD,
): Promise<void> {
  await request(files.api.server)
    .put("/api/files-lock/password")
    .send({ currentPassword: null, newPassword: password })
    .expect(200);
}

export async function openSession(
  files: FilesTestApi,
  password = FILES_PASSWORD,
): Promise<string> {
  const response = await request(files.api.server)
    .post("/api/files-lock/session")
    .send({ password })
    .expect(200);
  return cookieOf(response);
}

export async function unlocked(files: FilesTestApi): Promise<string> {
  await setPassword(files);
  return openSession(files);
}

export function registeredRoutes(api: TestApi): readonly RegisteredRoute[] {
  const application = api.app
    .getHttpAdapter()
    .getInstance() as ExpressApplication;
  return application.router.stack.flatMap((layer) =>
    layer.route === undefined
      ? []
      : Object.keys(layer.route.methods).map((method) => ({
          method: method.toUpperCase(),
          path: layer.route?.path ?? "",
        })),
  );
}
