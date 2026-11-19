import type {
  FilesLockRepository,
  StoredSession,
} from "../../application/files/files-lock-ports.js";
import type { DeviceFailures } from "../../domain/files/lock.js";
import type { PrismaClient } from "./generated/prisma/client.js";

export const FILES_LOCK_ROW_ID = 1;

export class PrismaFilesLockRepository implements FilesLockRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async loadPasswordHash(): Promise<string | null> {
    const row = await this.prisma.filesLock.findUnique({
      where: { id: FILES_LOCK_ROW_ID },
    });
    return row?.passwordHash ?? null;
  }

  async savePasswordHash(passwordHash: string): Promise<void> {
    await this.prisma.filesLock.upsert({
      where: { id: FILES_LOCK_ROW_ID },
      create: { id: FILES_LOCK_ROW_ID, passwordHash },
      update: { passwordHash },
    });
  }

  async addSession(session: StoredSession): Promise<void> {
    await this.prisma.filesSession.create({
      data: {
        tokenHash: session.tokenHash,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
      },
    });
  }

  async findSession(tokenHash: string): Promise<StoredSession | null> {
    const row = await this.prisma.filesSession.findUnique({
      where: { tokenHash },
    });
    return row === null
      ? null
      : {
          tokenHash: row.tokenHash,
          createdAt: row.createdAt,
          expiresAt: row.expiresAt,
        };
  }

  async removeSession(tokenHash: string): Promise<void> {
    await this.prisma.filesSession.deleteMany({ where: { tokenHash } });
  }

  async removeAllSessions(): Promise<void> {
    await this.prisma.filesSession.deleteMany();
  }

  async removeSessionsExpiredBy(instant: Date): Promise<void> {
    await this.prisma.filesSession.deleteMany({
      where: { expiresAt: { lte: instant } },
    });
  }

  async loadFailures(clientAddress: string): Promise<DeviceFailures | null> {
    const row = await this.prisma.filesLockFailure.findUnique({
      where: { clientAddress },
    });
    return row === null
      ? null
      : { failures: row.failures, lockedUntil: row.lockedUntil };
  }

  async saveFailures(
    clientAddress: string,
    failures: DeviceFailures,
    instant: Date,
  ): Promise<void> {
    const columns = {
      failures: failures.failures,
      lockedUntil: failures.lockedUntil,
      updatedAt: instant,
    };
    await this.prisma.filesLockFailure.upsert({
      where: { clientAddress },
      create: { clientAddress, ...columns },
      update: columns,
    });
  }

  async clearFailures(clientAddress: string): Promise<void> {
    await this.prisma.filesLockFailure.deleteMany({ where: { clientAddress } });
  }

  async removeFailuresUntouchedSince(instant: Date): Promise<void> {
    await this.prisma.filesLockFailure.deleteMany({
      where: { updatedAt: { lt: instant } },
    });
  }
}
