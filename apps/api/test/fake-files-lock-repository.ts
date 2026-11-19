import type {
  FilesLockRepository,
  StoredSession,
} from "../src/application/files/files-lock-ports.js";
import type { DeviceFailures } from "../src/domain/files/lock.js";

interface StoredFailures extends DeviceFailures {
  readonly updatedAt: Date;
}

export class FakeFilesLockRepository implements FilesLockRepository {
  readonly sessions = new Map<string, StoredSession>();
  readonly failures = new Map<string, StoredFailures>();

  constructor(public passwordHash: string | null = null) {}

  loadPasswordHash(): Promise<string | null> {
    return Promise.resolve(this.passwordHash);
  }

  savePasswordHash(passwordHash: string): Promise<void> {
    this.passwordHash = passwordHash;
    return Promise.resolve();
  }

  addSession(session: StoredSession): Promise<void> {
    this.sessions.set(session.tokenHash, session);
    return Promise.resolve();
  }

  findSession(tokenHash: string): Promise<StoredSession | null> {
    return Promise.resolve(this.sessions.get(tokenHash) ?? null);
  }

  removeSession(tokenHash: string): Promise<void> {
    this.sessions.delete(tokenHash);
    return Promise.resolve();
  }

  removeAllSessions(): Promise<void> {
    this.sessions.clear();
    return Promise.resolve();
  }

  removeSessionsExpiredBy(instant: Date): Promise<void> {
    for (const [tokenHash, session] of this.sessions) {
      if (session.expiresAt.getTime() <= instant.getTime()) {
        this.sessions.delete(tokenHash);
      }
    }
    return Promise.resolve();
  }

  loadFailures(clientAddress: string): Promise<DeviceFailures | null> {
    const stored = this.failures.get(clientAddress);
    return Promise.resolve(
      stored === undefined
        ? null
        : { failures: stored.failures, lockedUntil: stored.lockedUntil },
    );
  }

  saveFailures(
    clientAddress: string,
    failures: DeviceFailures,
    instant: Date,
  ): Promise<void> {
    this.failures.set(clientAddress, { ...failures, updatedAt: instant });
    return Promise.resolve();
  }

  clearFailures(clientAddress: string): Promise<void> {
    this.failures.delete(clientAddress);
    return Promise.resolve();
  }

  removeFailuresUntouchedSince(instant: Date): Promise<void> {
    for (const [clientAddress, stored] of this.failures) {
      if (stored.updatedAt.getTime() < instant.getTime()) {
        this.failures.delete(clientAddress);
      }
    }
    return Promise.resolve();
  }
}
