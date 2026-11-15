import type { CoverImage, CoverRepository } from "./cover-image.js";

export class GetCover {
  constructor(private readonly covers: CoverRepository) {}

  execute(id: number): Promise<CoverImage | null> {
    return this.covers.find(id);
  }
}
