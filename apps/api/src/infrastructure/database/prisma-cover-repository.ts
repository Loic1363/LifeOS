import type {
  CoverImage,
  CoverRepository,
} from "../../application/learning/cover-image.js";
import type { PrismaClient } from "./generated/prisma/client.js";

export class PrismaCoverRepository implements CoverRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async find(id: number): Promise<CoverImage | null> {
    const row = await this.prisma.learningCover.findUnique({ where: { id } });
    return row === null
      ? null
      : { mediaType: row.mediaType, content: row.content };
  }
}
