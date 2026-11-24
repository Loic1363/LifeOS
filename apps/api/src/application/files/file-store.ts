import type {
  NameCase,
  RelativePath,
} from "../../domain/files/relative-path.js";

export interface StoredEntry {
  readonly name: string;
  readonly path: RelativePath;
  readonly folder: boolean;
  readonly size: number | null;
  readonly modifiedAt: Date;
}

export interface StoredName {
  readonly name: string;
  readonly kind: "folder" | "file" | "link";
}

export interface DriveSpace {
  readonly freeBytes: number;
  readonly totalBytes: number;
}

export interface ContentSlice {
  readonly start: number;
  readonly end: number;
}

export interface FileStore {
  entry(path: RelativePath): Promise<StoredEntry | null>;
  list(folder: RelativePath): Promise<readonly StoredEntry[]>;
  names(folder: RelativePath): Promise<readonly StoredName[]>;
  space(): Promise<DriveSpace | null>;
  createFolder(path: RelativePath): Promise<boolean>;
  ensureFolder(path: RelativePath): Promise<void>;
  rename(from: RelativePath, to: RelativePath): Promise<boolean>;
  copy(from: RelativePath, to: RelativePath): Promise<boolean>;
  read(
    path: RelativePath,
    slice: ContentSlice | null,
  ): AsyncIterable<Uint8Array>;
  readWhole(path: RelativePath, maxBytes: number): Promise<Uint8Array>;
  write(path: RelativePath, content: Uint8Array): Promise<void>;
  receive(
    path: RelativePath,
    source: AsyncIterable<Uint8Array>,
    maxBytes: number,
  ): Promise<number>;
  discard(path: RelativePath): Promise<void>;
  placeUpload(
    part: RelativePath,
    target: RelativePath,
  ): Promise<StoredEntry | null>;
  nameCase(): Promise<NameCase>;
}

export const FILE_STORE = Symbol("FileStore");
