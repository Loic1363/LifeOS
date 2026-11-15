export interface CoverImage {
  readonly mediaType: string;
  readonly content: Uint8Array;
}

export interface CoverRepository {
  find(id: number): Promise<CoverImage | null>;
}

export const COVER_REPOSITORY = Symbol("CoverRepository");
