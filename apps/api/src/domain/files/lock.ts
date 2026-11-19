import { type Validated, invalidField, valid } from "../validation/issue.js";
import { passwordFault } from "./password-policy.js";

export const WRONG_PASSWORD_DELAY_MS = 1000;
export const FAILURES_BEFORE_LOCKOUT = 5;
export const FIRST_LOCKOUT_SECONDS = 30;
export const LONGEST_LOCKOUT_SECONDS = 900;
export const SESSION_LIFETIME_DAYS = 7;
export const STALE_FAILURE_HOURS = 24;

const MS_PER_SECOND = 1000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
const NEW_PASSWORD_PATH = ["newPassword"];

export interface DeviceFailures {
  readonly failures: number;
  readonly lockedUntil: Date | null;
}

export function validateNewPassword(password: string): Validated<string> {
  const fault = passwordFault(password);
  return fault === null
    ? valid(password)
    : invalidField(NEW_PASSWORD_PATH, fault);
}

export function lockoutSecondsAfter(failures: number): number {
  return failures < FAILURES_BEFORE_LOCKOUT
    ? 0
    : Math.min(
        FIRST_LOCKOUT_SECONDS * 2 ** (failures - FAILURES_BEFORE_LOCKOUT),
        LONGEST_LOCKOUT_SECONDS,
      );
}

export function afterWrongPassword(
  previous: DeviceFailures | null,
  now: Date,
): DeviceFailures {
  const failures = (previous?.failures ?? 0) + 1;
  const lockoutSeconds = lockoutSecondsAfter(failures);
  return {
    failures,
    lockedUntil:
      lockoutSeconds === 0
        ? null
        : new Date(now.getTime() + lockoutSeconds * MS_PER_SECOND),
  };
}

export function remainingLockoutSeconds(
  state: DeviceFailures | null,
  now: Date,
): number {
  const lockedUntil = state?.lockedUntil ?? null;
  return lockedUntil === null
    ? 0
    : Math.max(
        0,
        Math.ceil((lockedUntil.getTime() - now.getTime()) / MS_PER_SECOND),
      );
}

export function sessionExpiry(createdAt: Date): Date {
  return new Date(createdAt.getTime() + SESSION_LIFETIME_DAYS * MS_PER_DAY);
}

export function isSessionLive(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() > now.getTime();
}

export function staleFailuresBefore(now: Date): Date {
  return new Date(now.getTime() - STALE_FAILURE_HOURS * MS_PER_HOUR);
}
