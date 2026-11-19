import type { DeviceFailures } from "../../domain/files/lock.js";

export interface StoredSession {
  readonly tokenHash: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
}

export interface FilesLockRepository {
  loadPasswordHash(): Promise<string | null>;
  savePasswordHash(passwordHash: string): Promise<void>;
  addSession(session: StoredSession): Promise<void>;
  findSession(tokenHash: string): Promise<StoredSession | null>;
  removeSession(tokenHash: string): Promise<void>;
  removeAllSessions(): Promise<void>;
  removeSessionsExpiredBy(instant: Date): Promise<void>;
  loadFailures(clientAddress: string): Promise<DeviceFailures | null>;
  saveFailures(
    clientAddress: string,
    failures: DeviceFailures,
    instant: Date,
  ): Promise<void>;
  clearFailures(clientAddress: string): Promise<void>;
  removeFailuresUntouchedSince(instant: Date): Promise<void>;
}

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, passwordHash: string): Promise<boolean>;
}

export interface SessionTokens {
  issue(): string;
  digest(token: string): string;
}

export interface RandomIds {
  next(): string;
}

export type Pause = (milliseconds: number) => Promise<void>;

export const FILES_LOCK_REPOSITORY = Symbol("FilesLockRepository");
export const PASSWORD_HASHER = Symbol("PasswordHasher");
export const SESSION_TOKENS = Symbol("SessionTokens");
export const RANDOM_IDS = Symbol("RandomIds");
export const PAUSE = Symbol("Pause");
