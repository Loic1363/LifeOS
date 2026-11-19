export interface ThumbnailSource {
  readonly path: string;
  readonly size: number;
  readonly modifiedAt: Date;
}

export interface ThumbnailCache {
  find(source: ThumbnailSource): Promise<Uint8Array | null>;
  keep(source: ThumbnailSource, picture: Uint8Array): Promise<void>;
}

export interface Thumbnailer {
  render(read: () => Promise<Uint8Array>): Promise<Uint8Array | null>;
}

export const THUMBNAIL_CACHE = Symbol("ThumbnailCache");
export const THUMBNAILER = Symbol("Thumbnailer");
