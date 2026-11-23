import type {
  QuickAccessRepository,
  StoredPin,
} from "../../application/files/quick-access-repository.js";
import type { PrismaClient } from "./generated/prisma/client.js";

const BEFORE_THE_FIRST_POSITION = -1;

export class PrismaQuickAccessRepository implements QuickAccessRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(): Promise<readonly StoredPin[]> {
    const rows = await this.prisma.filesQuickAccess.findMany({
      orderBy: [{ position: "asc" }, { id: "asc" }],
    });
    return rows.map((row) => ({ id: row.id, path: row.path }));
  }

  async add(path: string): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      const last = await transaction.filesQuickAccess.aggregate({
        _max: { position: true },
      });
      await transaction.filesQuickAccess.create({
        data: {
          path,
          position: (last._max.position ?? BEFORE_THE_FIRST_POSITION) + 1,
        },
      });
    });
  }

  async remove(id: number): Promise<boolean> {
    const removed = await this.prisma.filesQuickAccess.deleteMany({
      where: { id },
    });
    return removed.count > 0;
  }

  async reorder(ids: readonly number[]): Promise<void> {
    await this.prisma.$transaction(
      ids.map((id, position) =>
        this.prisma.filesQuickAccess.updateMany({
          where: { id },
          data: { position },
        }),
      ),
    );
  }

  async relocate(
    moved: readonly StoredPin[],
    dropped: readonly number[],
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.filesQuickAccess.deleteMany({
        where: { id: { in: [...dropped] } },
      }),
      ...moved.map((pin) =>
        this.prisma.filesQuickAccess.updateMany({
          where: { id: pin.id },
          data: { path: pin.path },
        }),
      ),
    ]);
  }
}
