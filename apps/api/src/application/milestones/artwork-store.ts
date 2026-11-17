export interface ArtworkEntry {
  readonly path: string;
  readonly version: string;
}

export interface ArtworkContent {
  readonly mediaType: string;
  readonly bytes: Uint8Array;
}

export interface ArtworkStore {
  list(): Promise<readonly ArtworkEntry[]>;
  read(path: string): Promise<ArtworkContent | null>;
}

export const ARTWORK_STORE = Symbol("ArtworkStore");
