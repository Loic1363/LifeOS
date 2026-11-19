export interface FilesLimits {
  readonly uploadMaxBytes: number;
  readonly textPreviewMaxBytes: number;
  readonly thumbnailSourceMaxBytes: number;
  readonly searchTimeLimitMs: number;
  readonly searchMaxResults: number;
  readonly stalePartMs: number;
}

export const DEFAULT_FILES_LIMITS: FilesLimits = {
  uploadMaxBytes: 10 * 1024 ** 3,
  textPreviewMaxBytes: 1024 ** 2,
  thumbnailSourceMaxBytes: 64 * 1024 ** 2,
  searchTimeLimitMs: 5000,
  searchMaxResults: 200,
  stalePartMs: 86_400_000,
};

export const FILES_LIMITS = Symbol("FilesLimits");
