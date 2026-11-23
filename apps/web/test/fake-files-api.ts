import {
  filesFolderInputSchema,
  filesPasswordInputSchema,
  filesPinInputSchema,
  filesPinOrderInputSchema,
  filesRenameInputSchema,
  filesRestoreInputSchema,
  filesTransferInputSchema,
  filesTrashInputSchema,
  filesUnlockInputSchema,
  type ApiErrorCode,
  type ApiErrorResponse,
  type FileKind,
  type FilesEntry,
  type FilesLockStatus,
  type FilesPin,
  type FilesSearchCut,
  type FilesSpace,
  type FilesTrashItem,
} from "@lifeos/contracts";

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

export interface UploadedFile {
  readonly folder: string;
  readonly name: string;
  readonly size: number;
}

const GIGABYTE = 1024 ** 3;
const NO_CONTENT: Answer = { status: 204, body: undefined };

export const FILES_PASSWORD = "open sesame";
export const MODIFIED_AT = "2026-11-19T17:02:00.000Z";

function refusal(
  status: number,
  code: ApiErrorCode,
  message: string,
  issue?: { path: string; message: string },
): Answer {
  const body: ApiErrorResponse = {
    error: { code, message, issues: issue === undefined ? [] : [issue] },
  };
  return { status, body };
}

const LOCKED = refusal(401, "files_locked", "Files are locked");
const NOT_FOUND = refusal(
  404,
  "not_found",
  "The requested resource does not exist",
);
const UNREACHABLE = refusal(
  503,
  "files_unreachable",
  "The drive cannot be reached right now",
);
const NOT_SET_UP = refusal(503, "files_not_set_up", "Files are not set up");
const INVALID = refusal(400, "validation_failed", "The request is invalid", {
  path: "",
  message: "is not valid",
});

const KINDS: Readonly<Record<string, { kind: FileKind; mediaType: string }>> = {
  jpg: { kind: "image", mediaType: "image/jpeg" },
  png: { kind: "image", mediaType: "image/png" },
  heic: { kind: "image", mediaType: "image/heic" },
  pdf: { kind: "pdf", mediaType: "application/pdf" },
  mp4: { kind: "video", mediaType: "video/mp4" },
  mp3: { kind: "audio", mediaType: "audio/mpeg" },
  txt: { kind: "text", mediaType: "text/plain" },
  ts: { kind: "text", mediaType: "text/plain" },
  zip: { kind: "archive", mediaType: "application/zip" },
  docx: { kind: "document", mediaType: "application/msword" },
  xlsx: { kind: "spreadsheet", mediaType: "application/vnd.ms-excel" },
  pptx: { kind: "presentation", mediaType: "application/vnd.ms-powerpoint" },
};

const THUMBNAIL_EXTENSIONS = ["jpg", "png"];

function parentOf(path: string): string {
  return path.split("/").slice(0, -1).join("/");
}

function nameOf(path: string): string {
  return path.split("/").at(-1) ?? "";
}

function joined(folder: string, name: string): string {
  return folder === "" ? name : `${folder}/${name}`;
}

function extensionOf(name: string): string {
  return name.includes(".") ? (name.split(".").at(-1) ?? "").toLowerCase() : "";
}

export function fileEntry(
  path: string,
  size = 1024,
  modifiedAt = MODIFIED_AT,
): FilesEntry {
  const extension = extensionOf(nameOf(path));
  const known = KINDS[extension] ?? {
    kind: "other" as const,
    mediaType: "application/octet-stream",
  };
  return {
    name: nameOf(path),
    path,
    kind: known.kind,
    size,
    modifiedAt,
    mediaType: known.mediaType,
    thumbnail: THUMBNAIL_EXTENSIONS.includes(extension),
  };
}

export function folderEntry(
  path: string,
  modifiedAt = MODIFIED_AT,
): FilesEntry {
  return {
    name: nameOf(path),
    path,
    kind: "folder",
    size: null,
    modifiedAt,
    mediaType: null,
    thumbnail: false,
  };
}

function withSuffix(name: string, attempt: number): string {
  const dot = name.lastIndexOf(".");
  return dot <= 0
    ? `${name} (${String(attempt)})`
    : `${name.slice(0, dot)} (${String(attempt)})${name.slice(dot)}`;
}

export class FakeFilesApi {
  configured = true;
  password: string | null = FILES_PASSWORD;
  unlocked = false;
  local = true;
  failures = 0;
  retryAfterSeconds: number | null = null;
  unreachable = false;
  space: FilesSpace | null = {
    freeBytes: 407 * GIGABYTE,
    totalBytes: 468 * GIGABYTE,
  };
  searchCut: FilesSearchCut | null = null;
  searchElapsedMs = 120;
  uploadRefusal: ApiErrorCode | null = null;
  readonly texts = new Map<string, string>();
  readonly uploaded: UploadedFile[] = [];
  trash: FilesTrashItem[] = [];
  pins: readonly FilesPin[] = [];
  private nextPinId = 1;
  private entries = new Map<string, FilesEntry>();
  private trashedEntries = new Map<string, readonly FilesEntry[]>();
  private nextTrashId = 1;

  add(...entries: readonly FilesEntry[]): void {
    for (const entry of entries) {
      this.entries.set(entry.path, entry);
    }
  }

  has(path: string): boolean {
    return this.entries.has(path);
  }

  pathsIn(folder: string): readonly string[] {
    return this.children(folder, true).map((entry) => entry.path);
  }

  status(): FilesLockStatus {
    return {
      configured: this.configured,
      passwordSet: this.password !== null,
      unlocked: this.unlocked,
      firstPasswordAllowed: this.password === null && this.local,
      retryAfterSeconds: this.retryAfterSeconds,
    };
  }

  route(
    method: string,
    path: string,
    query: URLSearchParams,
    body: unknown,
  ): Answer | null {
    if (path === "/files-lock" && method === "GET") {
      return { status: 200, body: this.status() };
    }
    if (path === "/files-lock/session" && method === "POST") {
      return this.unlock(body);
    }
    if (path === "/files-lock/session" && method === "DELETE") {
      this.unlocked = false;
      return NO_CONTENT;
    }
    if (path === "/files-lock/password" && method === "PUT") {
      return this.changePassword(body);
    }
    if (path !== "/files" && !path.startsWith("/files/")) {
      return null;
    }
    if (!this.unlocked) {
      return LOCKED;
    }
    if (!this.configured) {
      return NOT_SET_UP;
    }
    if (this.unreachable) {
      return UNREACHABLE;
    }
    return this.behindTheLock(method, path.slice("/files".length), query, body);
  }

  private checked(password: string): Answer | null {
    if (this.retryAfterSeconds !== null) {
      return refusal(429, "too_many_attempts", "Too many wrong passwords");
    }
    if (password !== this.password) {
      this.failures += 1;
      return refusal(401, "wrong_password", "Wrong password");
    }
    this.failures = 0;
    return null;
  }

  private unlock(body: unknown): Answer {
    const parsed = filesUnlockInputSchema.safeParse(body);
    if (!parsed.success) {
      return INVALID;
    }
    const refused = this.checked(parsed.data.password);
    if (refused !== null) {
      return refused;
    }
    this.unlocked = true;
    return { status: 200, body: this.status() };
  }

  private changePassword(body: unknown): Answer {
    const parsed = filesPasswordInputSchema.safeParse(body);
    if (!parsed.success) {
      return INVALID;
    }
    if (this.password === null && !this.local) {
      return refusal(403, "local_only", "Only on the computer running LifeOS");
    }
    if (this.password !== null) {
      const refused = this.checked(parsed.data.currentPassword ?? "");
      if (refused !== null) {
        return refused;
      }
    }
    this.password = parsed.data.newPassword;
    this.unlocked = false;
    return { status: 200, body: this.status() };
  }

  private children(folder: string, showHidden: boolean): readonly FilesEntry[] {
    return [...this.entries.values()].filter(
      (entry) =>
        parentOf(entry.path) === folder &&
        (showHidden || !entry.name.startsWith(".")),
    );
  }

  private below(folder: string): readonly FilesEntry[] {
    return [...this.entries.values()].filter(
      (entry) => folder === "" || entry.path.startsWith(`${folder}/`),
    );
  }

  private isFolder(path: string): boolean {
    return path === "" || this.entries.get(path)?.kind === "folder";
  }

  private freeName(folder: string, name: string): string {
    let candidate = name;
    for (let attempt = 2; this.entries.has(joined(folder, candidate));) {
      candidate = withSuffix(name, attempt);
      attempt += 1;
    }
    return candidate;
  }

  private place(entry: FilesEntry, path: string): readonly FilesEntry[] {
    const inside = this.below(entry.path);
    const moved = [
      { ...entry, name: nameOf(path), path },
      ...inside.map((child) => ({
        ...child,
        path: `${path}${child.path.slice(entry.path.length)}`,
      })),
    ];
    this.add(...moved);
    return moved;
  }

  private remove(entry: FilesEntry): readonly FilesEntry[] {
    const removed = [entry, ...this.below(entry.path)];
    for (const each of removed) {
      this.entries.delete(each.path);
    }
    return removed;
  }

  private behindTheLock(
    method: string,
    route: string,
    query: URLSearchParams,
    body: unknown,
  ): Answer {
    const folder = query.get("path") ?? "";
    const showHidden = query.get("hidden") === "true";
    if (method === "GET" && route === "/entries") {
      if (this.entries.has(folder) && !this.isFolder(folder)) {
        return refusal(400, "validation_failed", "The request is invalid", {
          path: "path",
          message: "is not a folder",
        });
      }
      return this.isFolder(folder)
        ? {
            status: 200,
            body: {
              path: folder,
              entries: this.children(folder, showHidden),
              space: this.space,
            },
          }
        : NOT_FOUND;
    }
    if (method === "GET" && route === "/folders") {
      return this.isFolder(folder)
        ? {
            status: 200,
            body: {
              path: folder,
              folders: this.children(folder, showHidden)
                .filter((entry) => entry.kind === "folder")
                .map((entry) => ({ name: entry.name, path: entry.path }))
                .sort((first, second) => first.name.localeCompare(second.name)),
            },
          }
        : NOT_FOUND;
    }
    if (route === "/quick-access" || route.startsWith("/quick-access/")) {
      return this.quickAccess(
        method,
        route.slice("/quick-access".length),
        body,
      );
    }
    if (method === "GET" && route === "/search") {
      const wanted = (query.get("q") ?? "").toLowerCase();
      return {
        status: 200,
        body: {
          path: folder,
          query: query.get("q") ?? "",
          results: this.below(folder).filter(
            (entry) =>
              entry.name.toLowerCase().includes(wanted) &&
              (showHidden || !entry.name.startsWith(".")),
          ),
          cut: this.searchCut,
          elapsedMs: this.searchElapsedMs,
        },
      };
    }
    if (method === "GET" && route === "/text") {
      const text = this.texts.get(folder);
      return text === undefined
        ? NOT_FOUND
        : { status: 200, body: { path: folder, text } };
    }
    if (method === "PUT" && route === "/content") {
      return this.upload(folder, query.get("name") ?? "", body);
    }
    if (method === "POST" && route === "/folders") {
      const input = filesFolderInputSchema.parse(body);
      const path = joined(input.path, input.name);
      if (this.entries.has(path)) {
        return refusal(409, "conflict", `“${input.name}” already exists here`);
      }
      this.add(folderEntry(path));
      return { status: 201, body: this.entries.get(path) };
    }
    if (method === "POST" && route === "/rename") {
      const input = filesRenameInputSchema.parse(body);
      const entry = this.entries.get(input.path);
      const path = joined(parentOf(input.path), input.name);
      if (entry === undefined) {
        return NOT_FOUND;
      }
      if (this.entries.has(path)) {
        return refusal(409, "conflict", `“${input.name}” already exists here`);
      }
      this.remove(entry);
      this.repin(input.path, path);
      return { status: 200, body: this.place(entry, path)[0] };
    }
    if (method === "POST" && (route === "/move" || route === "/copy")) {
      return this.transfer(route === "/move", body);
    }
    if (method === "POST" && route === "/trash") {
      const input = filesTrashInputSchema.parse(body);
      for (const path of input.paths) {
        this.toTrash(path);
      }
      return { status: 200, body: { count: input.paths.length } };
    }
    if (method === "GET" && route === "/trash") {
      return { status: 200, body: { items: this.trash } };
    }
    if (method === "POST" && route === "/trash/restore") {
      const input = filesRestoreInputSchema.parse(body);
      return {
        status: 200,
        body: { entries: input.ids.flatMap(this.restore) },
      };
    }
    if (method === "DELETE" && route === "/trash") {
      this.trash = [];
      this.trashedEntries.clear();
      return NO_CONTENT;
    }
    const trashId = /^\/trash\/([^/]+)$/.exec(route)?.[1];
    if (method === "DELETE" && trashId !== undefined) {
      this.trash = this.trash.filter((item) => item.id !== trashId);
      this.trashedEntries.delete(trashId);
      return NO_CONTENT;
    }
    return NOT_FOUND;
  }

  pin(...paths: readonly string[]): void {
    for (const path of paths) {
      this.pins = [
        ...this.pins,
        { id: this.nextPinId, name: nameOf(path), path },
      ];
      this.nextPinId += 1;
    }
  }

  private quickAccess(method: string, route: string, body: unknown): Answer {
    const answer = (): Answer => ({ status: 200, body: { pins: this.pins } });
    if (method === "GET" && route === "") {
      return answer();
    }
    if (method === "POST" && route === "") {
      const { path } = filesPinInputSchema.parse(body);
      if (!this.isFolder(path)) {
        return NOT_FOUND;
      }
      if (!this.pins.some((pin) => pin.path === path)) {
        this.pin(path);
      }
      return answer();
    }
    if (method === "PUT" && route === "/order") {
      const { pinIds } = filesPinOrderInputSchema.parse(body);
      this.pins = pinIds.flatMap(
        (id) => this.pins.find((pin) => pin.id === id) ?? [],
      );
      return answer();
    }
    const id = Number(/^\/(\d+)$/.exec(route)?.[1]);
    if (method === "DELETE" && this.pins.some((pin) => pin.id === id)) {
      this.pins = this.pins.filter((pin) => pin.id !== id);
      return answer();
    }
    return NOT_FOUND;
  }

  private repin(from: string, to: string): void {
    this.pins = this.pins.map((pin) =>
      pin.path === from || pin.path.startsWith(`${from}/`)
        ? {
            ...pin,
            path: `${to}${pin.path.slice(from.length)}`,
            name: nameOf(`${to}${pin.path.slice(from.length)}`),
          }
        : pin,
    );
  }

  private upload(folder: string, wanted: string, body: unknown): Answer {
    if (this.uploadRefusal !== null) {
      return refusal(413, this.uploadRefusal, "The file is too large");
    }
    const size = body instanceof Blob ? body.size : 0;
    const name = this.freeName(folder, wanted);
    const entry = fileEntry(joined(folder, name), size);
    this.add(entry);
    this.uploaded.push({ folder, name, size });
    return { status: 201, body: entry };
  }

  private transfer(moving: boolean, body: unknown): Answer {
    const input = filesTransferInputSchema.parse(body);
    const placed: FilesEntry[] = [];
    for (const path of input.paths) {
      const entry = this.entries.get(path);
      if (entry === undefined) {
        return NOT_FOUND;
      }
      if (
        input.destination === path ||
        input.destination.startsWith(`${path}/`)
      ) {
        return refusal(400, "validation_failed", "The request is invalid", {
          path: "destination",
          message: "a folder cannot go inside itself",
        });
      }
      const inside = this.below(path);
      if (moving) {
        this.remove(entry);
      }
      const target = joined(
        input.destination,
        this.freeName(input.destination, entry.name),
      );
      this.add(
        ...inside.map((child) => ({
          ...child,
          path: `${target}${child.path.slice(path.length)}`,
        })),
      );
      const moved = { ...entry, name: nameOf(target), path: target };
      if (moving) {
        this.repin(path, target);
      }
      this.add(moved);
      placed.push(moved);
    }
    return { status: 200, body: { entries: placed } };
  }

  private toTrash(path: string): void {
    const entry = this.entries.get(path);
    if (entry === undefined) {
      return;
    }
    const id = `20261119t190512-${String(this.nextTrashId).padStart(12, "0")}`;
    this.nextTrashId += 1;
    this.trashedEntries.set(id, this.remove(entry));
    this.trash = [
      {
        id,
        name: entry.name,
        originalPath: entry.path,
        kind: entry.kind,
        size: entry.size,
        deletedAt: "2026-11-19T18:05:12.000Z",
      },
      ...this.trash,
    ];
  }

  private readonly restore = (id: string): readonly FilesEntry[] => {
    const entries = this.trashedEntries.get(id) ?? [];
    const [top] = entries;
    if (top === undefined) {
      return [];
    }
    this.trash = this.trash.filter((item) => item.id !== id);
    this.trashedEntries.delete(id);
    const folder = parentOf(top.path);
    const target = joined(folder, this.freeName(folder, top.name));
    this.add(
      ...entries.map((entry) => ({
        ...entry,
        name: entry === top ? nameOf(target) : entry.name,
        path: `${target}${entry.path.slice(top.path.length)}`,
      })),
    );
    return [{ ...top, name: nameOf(target), path: target }];
  };
}

type Listener = (event: { loaded: number; total: number }) => void;

class Listeners {
  private readonly listeners = new Map<string, Listener[]>();

  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  emit(type: string, loaded = 0, total = 0): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener({ loaded, total });
    }
  }
}

export interface HeldUpload {
  readonly url: string;
  readonly size: number;
  progress(sentBytes: number): void;
  finish(): Promise<void>;
  fail(): void;
}

export type FakeTransport = (
  url: string,
  init: RequestInit,
) => Promise<Response>;

export class FakeUploads {
  readonly held: HeldUpload[] = [];
  hold = false;
}

export function fakeXmlHttpRequestOf(
  transport: FakeTransport,
  uploads: FakeUploads,
): typeof XMLHttpRequest {
  class FakeXmlHttpRequest extends Listeners {
    readonly upload = new Listeners();
    status = 0;
    responseText = "";
    private method = "GET";
    private url = "";
    private aborted = false;

    open(method: string, url: string): void {
      this.method = method;
      this.url = url;
    }

    setRequestHeader(): void {
      return;
    }

    send(body: Blob): void {
      const finish = async (): Promise<void> => {
        if (this.aborted) {
          return;
        }
        this.upload.emit("progress", body.size, body.size);
        const response = await transport(this.url, {
          method: this.method,
          body,
        });
        this.status = response.status;
        this.responseText = await response.text();
        this.emit("load");
      };
      if (!uploads.hold) {
        void finish();
        return;
      }
      uploads.held.push({
        url: this.url,
        size: body.size,
        progress: (sentBytes) => {
          this.upload.emit("progress", sentBytes, body.size);
        },
        finish,
        fail: () => {
          this.emit("error");
        },
      });
    }

    abort(): void {
      this.aborted = true;
      this.emit("abort");
    }
  }
  return FakeXmlHttpRequest as unknown as typeof XMLHttpRequest;
}
