import { describe, expect, it } from "vitest";
import { UNKNOWN_ADDRESS, clientDeviceOf } from "./client-device.js";
import {
  FAILURES_BEFORE_LOCKOUT,
  LONGEST_LOCKOUT_SECONDS,
  SESSION_LIFETIME_DAYS,
  afterWrongPassword,
  isSessionLive,
  lockoutSecondsAfter,
  remainingLockoutSeconds,
  sessionExpiry,
  staleFailuresBefore,
  validateNewPassword,
} from "./lock.js";
import {
  FILES_PASSWORD_MAX_LENGTH,
  FILES_PASSWORD_MIN_LENGTH,
  PASSWORD_LENGTH_MESSAGE,
  passwordFault,
} from "./password-policy.js";

const NOW = new Date("2026-11-19T19:00:00.000Z");

describe("the password policy", () => {
  it("takes a password between 8 and 200 characters", () => {
    expect(passwordFault("a".repeat(FILES_PASSWORD_MIN_LENGTH))).toBeNull();
    expect(passwordFault("a".repeat(FILES_PASSWORD_MAX_LENGTH))).toBeNull();
    expect(passwordFault("a".repeat(FILES_PASSWORD_MIN_LENGTH - 1))).toBe(
      PASSWORD_LENGTH_MESSAGE,
    );
    expect(passwordFault("a".repeat(FILES_PASSWORD_MAX_LENGTH + 1))).toBe(
      PASSWORD_LENGTH_MESSAGE,
    );
  });

  it("names the new password when it refuses it", () => {
    const refused = validateNewPassword("short");

    expect(validateNewPassword("long enough")).toEqual({
      ok: true,
      value: "long enough",
    });
    expect(refused.ok ? [] : refused.issues).toEqual([
      { path: ["newPassword"], message: PASSWORD_LENGTH_MESSAGE },
    ]);
  });
});

describe("the lockout of a device", () => {
  it("starts at the fifth failure in a row and doubles up to 15 minutes", () => {
    expect([1, 2, 3, 4].map(lockoutSecondsAfter)).toEqual([0, 0, 0, 0]);
    expect([5, 6, 7, 8, 9, 10, 11, 50].map(lockoutSecondsAfter)).toEqual([
      30, 60, 120, 240, 480, 900, 900, 900,
    ]);
    expect(lockoutSecondsAfter(FAILURES_BEFORE_LOCKOUT)).toBe(30);
    expect(lockoutSecondsAfter(1000)).toBe(LONGEST_LOCKOUT_SECONDS);
  });

  it("counts one more failure each time and sets the end of the lockout", () => {
    const fourth = afterWrongPassword({ failures: 3, lockedUntil: null }, NOW);
    const fifth = afterWrongPassword(fourth, NOW);
    const sixth = afterWrongPassword(fifth, NOW);

    expect(afterWrongPassword(null, NOW)).toEqual({
      failures: 1,
      lockedUntil: null,
    });
    expect(fourth).toEqual({ failures: 4, lockedUntil: null });
    expect(fifth).toEqual({
      failures: 5,
      lockedUntil: new Date("2026-11-19T19:00:30.000Z"),
    });
    expect(sixth.lockedUntil).toEqual(new Date("2026-11-19T19:01:00.000Z"));
  });

  it("says how many seconds remain, rounded up, and none once it is over", () => {
    const locked = {
      failures: 5,
      lockedUntil: new Date("2026-11-19T19:00:30.000Z"),
    };

    expect(remainingLockoutSeconds(locked, NOW)).toBe(30);
    expect(
      remainingLockoutSeconds(locked, new Date("2026-11-19T19:00:29.100Z")),
    ).toBe(1);
    expect(
      remainingLockoutSeconds(locked, new Date("2026-11-19T19:00:30.000Z")),
    ).toBe(0);
    expect(
      remainingLockoutSeconds({ failures: 2, lockedUntil: null }, NOW),
    ).toBe(0);
    expect(remainingLockoutSeconds(null, NOW)).toBe(0);
  });

  it("forgets failures that are a day old", () => {
    expect(staleFailuresBefore(NOW)).toEqual(
      new Date("2026-11-18T19:00:00.000Z"),
    );
  });
});

describe("a session", () => {
  it("lasts seven days on the server and not one millisecond more", () => {
    const expiry = sessionExpiry(NOW);

    expect(SESSION_LIFETIME_DAYS).toBe(7);
    expect(expiry).toEqual(new Date("2026-11-26T19:00:00.000Z"));
    expect(isSessionLive(expiry, new Date("2026-11-26T18:59:59.999Z"))).toBe(
      true,
    );
    expect(isSessionLive(expiry, expiry)).toBe(false);
    expect(isSessionLive(expiry, new Date("2026-11-27T00:00:00.000Z"))).toBe(
      false,
    );
  });
});

describe("clientDeviceOf", () => {
  it.each([
    ["127.0.0.1", undefined, "127.0.0.1", true],
    ["::1", undefined, "::1", true],
    ["::ffff:127.0.0.1", undefined, "127.0.0.1", true],
    ["127.4.5.6", undefined, "127.4.5.6", true],
    ["192.168.1.20", undefined, "192.168.1.20", false],
    ["::ffff:192.168.1.20", undefined, "192.168.1.20", false],
    ["FE80::1%eth0", undefined, "fe80::1", false],
    ["10.8.0.2", "127.0.0.1", "10.8.0.2", false],
    ["192.168.1.20", "::1", "192.168.1.20", false],
    ["127.0.0.1", "192.168.1.20", "192.168.1.20", false],
    ["::1", "10.8.0.2", "10.8.0.2", false],
    ["::1", "127.0.0.1, 10.8.0.2", "10.8.0.2", false],
    ["::1", "10.8.0.2, ::1", "::1", true],
    ["::1", "::ffff:127.0.0.1", "127.0.0.1", true],
    ["::1", "", "::1", true],
    ["::1", "not an address", UNKNOWN_ADDRESS, false],
    ["::1", "10.8.0.2, <script>", UNKNOWN_ADDRESS, false],
    [undefined, undefined, UNKNOWN_ADDRESS, false],
    ["", "127.0.0.1", UNKNOWN_ADDRESS, false],
  ])(
    "from the socket %j and the forwarded addresses %j",
    (socket, forwarded, address, loopback) => {
      expect(clientDeviceOf(socket, forwarded)).toEqual({ address, loopback });
    },
  );
});
