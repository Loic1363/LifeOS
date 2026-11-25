import type { ClientDevice } from "../../domain/files/client-device.js";
import {
  WRONG_PASSWORD_DELAY_MS,
  afterWrongPassword,
  isSessionLive,
  remainingLockoutSeconds,
  sessionExpiry,
  staleFailuresBefore,
  validateNewPassword,
} from "../../domain/files/lock.js";
import type { Clock } from "../clock.js";
import { InvalidInputError, invalidInput } from "../invalid-input-error.js";
import {
  NO_PASSWORD_MESSAGE,
  filesConflict,
  localOnly,
  passwordNotSet,
  tooManyAttempts,
  wrongPassword,
} from "./files-error.js";
import type {
  FilesLockRepository,
  PasswordHasher,
  Pause,
  SessionTokens,
} from "./files-lock-ports.js";

export const CURRENT_PASSWORD_REQUIRED_MESSAGE =
  "is required to change the password";

const CURRENT_PASSWORD_PATH = ["currentPassword"];

export interface LockStatus {
  readonly configured: boolean;
  readonly passwordSet: boolean;
  readonly unlocked: boolean;
  readonly firstPasswordAllowed: boolean;
  readonly retryAfterSeconds: number | null;
}

export interface OpenedSession {
  readonly token: string;
  readonly status: LockStatus;
}

export class FilesLock {
  private readonly attemptsInProgress = new Map<string, Promise<void>>();

  constructor(
    private readonly repository: FilesLockRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: SessionTokens,
    private readonly clock: Clock,
    private readonly pause: Pause,
    private readonly configured: boolean,
  ) {}

  async isUnlocked(token: string | null): Promise<boolean> {
    if (token === null || token === "") {
      return false;
    }
    const session = await this.repository.findSession(
      this.tokens.digest(token),
    );
    return (
      session !== null && isSessionLive(session.expiresAt, this.clock.now())
    );
  }

  async status(
    device: ClientDevice,
    token: string | null,
  ): Promise<LockStatus> {
    const [passwordHash, failures, unlocked] = await Promise.all([
      this.repository.loadPasswordHash(),
      this.repository.loadFailures(device.address),
      this.isUnlocked(token),
    ]);
    const remaining = remainingLockoutSeconds(failures, this.clock.now());
    return {
      configured: this.configured,
      passwordSet: passwordHash !== null,
      unlocked,
      firstPasswordAllowed: passwordHash === null && device.loopback,
      retryAfterSeconds: remaining > 0 ? remaining : null,
    };
  }

  private oneAttemptAtATime(
    address: string,
    attempt: () => Promise<void>,
  ): Promise<void> {
    const earlier = this.attemptsInProgress.get(address) ?? Promise.resolve();
    const current = earlier.then(attempt);
    const settled = current.catch(() => undefined);
    this.attemptsInProgress.set(address, settled);
    void settled.then(() => {
      if (this.attemptsInProgress.get(address) === settled) {
        this.attemptsInProgress.delete(address);
      }
    });
    return current;
  }

  private async attempt(
    address: string,
    password: string,
    passwordHash: string,
  ): Promise<void> {
    const now = this.clock.now();
    const failures = await this.repository.loadFailures(address);
    const remaining = remainingLockoutSeconds(failures, now);
    if (remaining > 0) {
      throw tooManyAttempts(remaining);
    }
    if (await this.hasher.verify(password, passwordHash)) {
      await this.repository.clearFailures(address);
      return;
    }
    await this.repository.saveFailures(
      address,
      afterWrongPassword(failures, now),
      now,
    );
    await this.repository.removeFailuresUntouchedSince(
      staleFailuresBefore(now),
    );
    await this.pause(WRONG_PASSWORD_DELAY_MS);
    throw wrongPassword();
  }

  private checkPassword(
    device: ClientDevice,
    password: string,
    passwordHash: string,
  ): Promise<void> {
    return this.oneAttemptAtATime(device.address, () =>
      this.attempt(device.address, password, passwordHash),
    );
  }

  async unlock(device: ClientDevice, password: string): Promise<OpenedSession> {
    const passwordHash = await this.repository.loadPasswordHash();
    if (passwordHash === null) {
      throw filesConflict(NO_PASSWORD_MESSAGE);
    }
    await this.checkPassword(device, password, passwordHash);
    const now = this.clock.now();
    const token = this.tokens.issue();
    await this.repository.removeSessionsExpiredBy(now);
    await this.repository.addSession({
      tokenHash: this.tokens.digest(token),
      createdAt: now,
      expiresAt: sessionExpiry(now),
    });
    return { token, status: await this.status(device, token) };
  }

  async confirmPassword(device: ClientDevice, password: string): Promise<void> {
    const passwordHash = await this.repository.loadPasswordHash();
    if (passwordHash === null) {
      throw passwordNotSet();
    }
    await this.checkPassword(device, password, passwordHash);
  }

  async changePassword(
    device: ClientDevice,
    currentPassword: string | null,
    newPassword: string,
  ): Promise<LockStatus> {
    const validated = validateNewPassword(newPassword);
    if (!validated.ok) {
      throw new InvalidInputError(validated.issues);
    }
    const passwordHash = await this.repository.loadPasswordHash();
    if (passwordHash === null) {
      if (!device.loopback) {
        throw localOnly();
      }
    } else if (currentPassword === null) {
      throw invalidInput(
        CURRENT_PASSWORD_PATH,
        CURRENT_PASSWORD_REQUIRED_MESSAGE,
      );
    } else {
      await this.checkPassword(device, currentPassword, passwordHash);
    }
    await this.repository.savePasswordHash(await this.hasher.hash(newPassword));
    await this.repository.removeAllSessions();
    return this.status(device, null);
  }

  async lock(token: string | null): Promise<void> {
    if (token !== null && token !== "") {
      await this.repository.removeSession(this.tokens.digest(token));
    }
  }
}
