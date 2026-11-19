import { beforeEach, describe, expect, it } from "vitest";
import { FakeFilesLockRepository } from "../../../test/fake-files-lock-repository.js";
import {
  FakePasswordHasher,
  FakeSessionTokens,
} from "../../../test/fake-lock-crypto.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { refusalOf } from "../../../test/refusal.js";
import type { ClientDevice } from "../../domain/files/client-device.js";
import { FilesLock } from "./files-lock.js";

const NOW = new Date("2026-11-19T19:00:00.000Z");
const PASSWORD = "correct horse";
const COMPUTER: ClientDevice = { address: "::1", loopback: true };
const PHONE: ClientDevice = { address: "10.8.0.2", loopback: false };
const TABLET: ClientDevice = { address: "192.168.1.30", loopback: false };
const DAY_MS = 86_400_000;

const hasher = new FakePasswordHasher();
const tokens = new FakeSessionTokens();

let repository: FakeFilesLockRepository;
let clock: FixedClock;
let pauses: number[];
let lock: FilesLock;

function lockWith(configured: boolean): FilesLock {
  return new FilesLock(
    repository,
    hasher,
    tokens,
    clock,
    (milliseconds) => {
      pauses.push(milliseconds);
      return Promise.resolve();
    },
    configured,
  );
}

function after(seconds: number): void {
  clock.moveTo(new Date(clock.now().getTime() + seconds * 1000));
}

async function failTimes(device: ClientDevice, times: number): Promise<void> {
  for (let attempt = 0; attempt < times; attempt++) {
    expect(await refusalOf(lock.unlock(device, "wrong password"))).toBe(
      "wrong_password",
    );
  }
}

beforeEach(async () => {
  repository = new FakeFilesLockRepository();
  clock = new FixedClock(NOW);
  pauses = [];
  lock = lockWith(true);
  await lock.changePassword(COMPUTER, null, PASSWORD);
});

describe("the first password", () => {
  beforeEach(() => {
    repository = new FakeFilesLockRepository();
    lock = lockWith(true);
  });

  it("can be set from the machine that runs the API", async () => {
    expect(await lock.status(COMPUTER, null)).toEqual({
      configured: true,
      passwordSet: false,
      unlocked: false,
      firstPasswordAllowed: true,
      retryAfterSeconds: null,
    });

    const status = await lock.changePassword(COMPUTER, null, PASSWORD);

    expect(status).toMatchObject({ passwordSet: true, unlocked: false });
    expect(status.firstPasswordAllowed).toBe(false);
  });

  it("is stored as its hash, never in clear", async () => {
    await lock.changePassword(COMPUTER, null, PASSWORD);

    expect(repository.passwordHash).toBe(await hasher.hash(PASSWORD));
    expect(repository.passwordHash).not.toContain(PASSWORD);
  });

  it("cannot be set from any other device", async () => {
    expect((await lock.status(PHONE, null)).firstPasswordAllowed).toBe(false);
    expect(await refusalOf(lock.changePassword(PHONE, null, PASSWORD))).toBe(
      "local_only",
    );
    await expect(lock.changePassword(PHONE, null, PASSWORD)).rejects.toThrow(
      "Set the Files password on the computer running LifeOS, or with npm run files:reset-password",
    );
    expect(repository.passwordHash).toBeNull();
  });

  it("must be between 8 and 200 characters", async () => {
    expect(await refusalOf(lock.changePassword(COMPUTER, null, "short"))).toBe(
      "invalid newPassword: must be between 8 and 200 characters",
    );
    expect(repository.passwordHash).toBeNull();
  });

  it("is what opens Files; before it, nothing does", async () => {
    expect(await refusalOf(lock.unlock(COMPUTER, PASSWORD))).toBe("conflict");
    await expect(lock.unlock(COMPUTER, PASSWORD)).rejects.toThrow(
      "No Files password is set",
    );
  });

  it("says when the drive is not set up", async () => {
    expect((await lockWith(false).status(COMPUTER, null)).configured).toBe(
      false,
    );
  });
});

describe("changing the password", () => {
  it("needs the current one, from any device", async () => {
    expect(
      await refusalOf(lock.changePassword(COMPUTER, null, "another horse")),
    ).toBe("invalid currentPassword: is required to change the password");
    expect(
      await refusalOf(lock.changePassword(PHONE, null, "another horse")),
    ).toBe("invalid currentPassword: is required to change the password");
    expect(
      await refusalOf(lock.changePassword(PHONE, "wrong one", "another horse")),
    ).toBe("wrong_password");
    expect(await hasher.verify(PASSWORD, repository.passwordHash ?? "")).toBe(
      true,
    );
  });

  it("is allowed from another device with the current password", async () => {
    await lock.changePassword(PHONE, PASSWORD, "another horse");

    expect(await refusalOf(lock.unlock(PHONE, PASSWORD))).toBe(
      "wrong_password",
    );
    expect((await lock.unlock(PHONE, "another horse")).status.unlocked).toBe(
      true,
    );
  });

  it("ends every session", async () => {
    const computer = await lock.unlock(COMPUTER, PASSWORD);
    const phone = await lock.unlock(PHONE, PASSWORD);

    const status = await lock.changePassword(PHONE, PASSWORD, "another horse");

    expect(status.unlocked).toBe(false);
    expect(await lock.isUnlocked(computer.token)).toBe(false);
    expect(await lock.isUnlocked(phone.token)).toBe(false);
    expect(repository.sessions.size).toBe(0);
  });

  it("refuses a new password that breaks the policy before it checks the current one", async () => {
    expect(
      await refusalOf(lock.changePassword(PHONE, "wrong one", "short")),
    ).toBe("invalid newPassword: must be between 8 and 200 characters");
    expect(pauses).toEqual([]);
  });
});

describe("opening a session", () => {
  it("answers a token and stores only its digest, for seven days", async () => {
    const opened = await lock.unlock(PHONE, PASSWORD);

    expect(opened.status).toEqual({
      configured: true,
      passwordSet: true,
      unlocked: true,
      firstPasswordAllowed: false,
      retryAfterSeconds: null,
    });
    expect([...repository.sessions.keys()]).toEqual([
      tokens.digest(opened.token),
    ]);
    expect(repository.sessions.get(tokens.digest(opened.token))).toMatchObject({
      createdAt: NOW,
      expiresAt: new Date(NOW.getTime() + 7 * DAY_MS),
    });
  });

  it("is valid for its token only", async () => {
    const opened = await lock.unlock(PHONE, PASSWORD);

    expect(await lock.isUnlocked(opened.token)).toBe(true);
    expect(await lock.isUnlocked(tokens.issue())).toBe(false);
    expect(await lock.isUnlocked(tokens.digest(opened.token))).toBe(false);
    expect(await lock.isUnlocked("")).toBe(false);
    expect(await lock.isUnlocked(null)).toBe(false);
    expect((await lock.status(PHONE, opened.token)).unlocked).toBe(true);
    expect((await lock.status(PHONE, null)).unlocked).toBe(false);
  });

  it("ends after seven days on the server", async () => {
    const opened = await lock.unlock(PHONE, PASSWORD);

    clock.moveTo(new Date(NOW.getTime() + 7 * DAY_MS - 1));
    expect(await lock.isUnlocked(opened.token)).toBe(true);

    clock.moveTo(new Date(NOW.getTime() + 7 * DAY_MS));
    expect(await lock.isUnlocked(opened.token)).toBe(false);
    expect((await lock.status(PHONE, opened.token)).unlocked).toBe(false);
  });

  it("ends at once with Lock now, and leaves the other sessions open", async () => {
    const phone = await lock.unlock(PHONE, PASSWORD);
    const computer = await lock.unlock(COMPUTER, PASSWORD);

    await lock.lock(phone.token);
    await lock.lock(null);
    await lock.lock("unknown token");

    expect(await lock.isUnlocked(phone.token)).toBe(false);
    expect(await lock.isUnlocked(computer.token)).toBe(true);
  });

  it("forgets the sessions that expired when another one opens", async () => {
    await lock.unlock(PHONE, PASSWORD);
    after(8 * 86_400);

    await lock.unlock(COMPUTER, PASSWORD);

    expect(repository.sessions.size).toBe(1);
  });
});

describe("wrong passwords", () => {
  it("are answered after one second each", async () => {
    await failTimes(PHONE, 3);

    expect(pauses).toEqual([1000, 1000, 1000]);
    expect(repository.sessions.size).toBe(0);
  });

  it("lock the device out from the fifth in a row, for 30 seconds", async () => {
    await failTimes(PHONE, 5);

    expect(await refusalOf(lock.unlock(PHONE, "wrong password"))).toBe(
      "too_many_attempts",
    );
    expect(await refusalOf(lock.unlock(PHONE, PASSWORD))).toBe(
      "too_many_attempts",
    );
    await expect(lock.unlock(PHONE, PASSWORD)).rejects.toMatchObject({
      retryAfterSeconds: 30,
    });
    expect((await lock.status(PHONE, null)).retryAfterSeconds).toBe(30);
    expect(pauses).toHaveLength(5);
  });

  it("let the right password in once the lockout is over", async () => {
    await failTimes(PHONE, 5);
    after(29);
    expect(await refusalOf(lock.unlock(PHONE, PASSWORD))).toBe(
      "too_many_attempts",
    );
    expect((await lock.status(PHONE, null)).retryAfterSeconds).toBe(1);

    after(1);

    expect((await lock.status(PHONE, null)).retryAfterSeconds).toBeNull();
    expect((await lock.unlock(PHONE, PASSWORD)).status.unlocked).toBe(true);
    expect(repository.failures.size).toBe(0);
  });

  it("double the lockout at each further failure, up to 15 minutes", async () => {
    const lockouts: (number | null)[] = [];
    await failTimes(PHONE, 4);

    for (let failure = 5; failure <= 12; failure++) {
      await failTimes(PHONE, 1);
      const { retryAfterSeconds } = await lock.status(PHONE, null);
      lockouts.push(retryAfterSeconds);
      after(retryAfterSeconds ?? 0);
    }

    expect(lockouts).toEqual([30, 60, 120, 240, 480, 900, 900, 900]);
  });

  it("are counted per device: another device is neither slowed nor locked out", async () => {
    await failTimes(PHONE, 5);
    await failTimes(TABLET, 2);

    expect((await lock.status(TABLET, null)).retryAfterSeconds).toBeNull();
    expect((await lock.status(COMPUTER, null)).retryAfterSeconds).toBeNull();
    expect((await lock.unlock(COMPUTER, PASSWORD)).status.unlocked).toBe(true);
    expect((await lock.unlock(TABLET, PASSWORD)).status.unlocked).toBe(true);
    expect(await refusalOf(lock.unlock(PHONE, PASSWORD))).toBe(
      "too_many_attempts",
    );
  });

  it("are forgotten for a device by its own success only", async () => {
    await failTimes(PHONE, 4);
    await failTimes(TABLET, 4);

    await lock.unlock(PHONE, PASSWORD);
    await failTimes(PHONE, 4);

    expect((await lock.status(PHONE, null)).retryAfterSeconds).toBeNull();
    await failTimes(TABLET, 1);
    expect((await lock.status(TABLET, null)).retryAfterSeconds).toBe(30);
  });

  it("count the same whether Files is being opened or the password changed", async () => {
    await failTimes(PHONE, 3);
    expect(
      await refusalOf(lock.changePassword(PHONE, "wrong one", "another horse")),
    ).toBe("wrong_password");
    expect(
      await refusalOf(lock.changePassword(PHONE, "wrong two", "another horse")),
    ).toBe("wrong_password");

    expect(
      await refusalOf(lock.changePassword(PHONE, PASSWORD, "another horse")),
    ).toBe("too_many_attempts");
    expect(await hasher.verify(PASSWORD, repository.passwordHash ?? "")).toBe(
      true,
    );
  });

  it("are forgotten after a day without any", async () => {
    await failTimes(PHONE, 4);
    after(25 * 3600);

    await failTimes(TABLET, 1);

    expect([...repository.failures.keys()]).toEqual([TABLET.address]);
  });

  it("are checked one at a time for a device", async () => {
    const waiting: (() => void)[] = [];
    const slow = new FilesLock(
      repository,
      hasher,
      tokens,
      clock,
      () =>
        new Promise<void>((resolve) => {
          waiting.push(resolve);
        }),
      true,
    );
    const outcomes: string[] = [];

    const first = refusalOf(slow.unlock(PHONE, "wrong one")).then((outcome) =>
      outcomes.push(outcome),
    );
    const second = refusalOf(slow.unlock(PHONE, "wrong two")).then((outcome) =>
      outcomes.push(outcome),
    );
    await new Promise((resolve) => setTimeout(resolve, 150));

    expect(waiting).toHaveLength(1);
    expect(repository.failures.get(PHONE.address)?.failures).toBe(1);

    waiting.shift()?.();
    await first;
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(repository.failures.get(PHONE.address)?.failures).toBe(2);
    waiting.shift()?.();
    await second;

    expect(outcomes).toEqual(["wrong_password", "wrong_password"]);
  });
});
