import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  MISSING_TABLES_MESSAGE,
  PASSWORDS_DIFFER_MESSAGE,
  isMissingTable,
  resetFilesPassword,
  resetReport,
  typedPasswordFault,
} from "../../../scripts/files-password-reset.ts";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  createTestPrismaClient,
  testDatabaseUrl,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { FilesLock } from "../../application/files/files-lock.js";
import { RandomSessionTokens } from "../files/random-session-tokens.js";
import { ScryptPasswordHasher } from "../files/scrypt-password-hasher.js";
import { PrismaFilesLockRepository } from "./prisma-files-lock-repository.js";

const NOW = new Date("2026-11-19T19:00:00.000Z");
const LATER = new Date("2026-11-19T19:10:00.000Z");
const COMPUTER = { address: "::1", loopback: true };
const PHONE = { address: "10.8.0.2", loopback: false };

const prisma = createTestPrismaClient();
const repository = new PrismaFilesLockRepository(prisma);
const client = new Client({ connectionString: testDatabaseUrl() });
const hasher = new ScryptPasswordHasher({ N: 1024, r: 8, p: 1 });

function session(tokenHash: string, expiresAt: Date) {
  return { tokenHash, createdAt: NOW, expiresAt };
}

beforeAll(async () => {
  await client.connect();
});

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await truncateAll(prisma);
  await client.end();
  await prisma.$disconnect();
});

describe("PrismaFilesLockRepository", () => {
  it("has no password in the initial row", async () => {
    expect(await repository.loadPasswordHash()).toBeNull();
    expect(await prisma.filesLock.count()).toBe(1);
  });

  it("round trips the password hash and keeps a single row", async () => {
    await repository.savePasswordHash("scrypt$1$1$1$a$b");
    await repository.savePasswordHash("scrypt$2$2$2$c$d");

    expect(await repository.loadPasswordHash()).toBe("scrypt$2$2$2$c$d");
    expect(await prisma.filesLock.count()).toBe(1);
  });

  it("writes the row again when it is missing", async () => {
    await prisma.filesLock.deleteMany();

    expect(await repository.loadPasswordHash()).toBeNull();
    await repository.savePasswordHash("scrypt$1$1$1$a$b");

    expect(await repository.loadPasswordHash()).toBe("scrypt$1$1$1$a$b");
  });

  it("finds a session by the digest of its token", async () => {
    await repository.addSession(session("digest-a", LATER));

    expect(await repository.findSession("digest-a")).toEqual(
      session("digest-a", LATER),
    );
    expect(await repository.findSession("digest-b")).toBeNull();
  });

  it("removes one session, the expired ones, or all of them", async () => {
    await repository.addSession(session("digest-a", NOW));
    await repository.addSession(session("digest-b", LATER));
    await repository.addSession(session("digest-c", LATER));

    await repository.removeSessionsExpiredBy(NOW);
    expect(await repository.findSession("digest-a")).toBeNull();
    expect(await prisma.filesSession.count()).toBe(2);

    await repository.removeSession("digest-b");
    await repository.removeSession("never-there");
    expect(await repository.findSession("digest-c")).not.toBeNull();
    expect(await prisma.filesSession.count()).toBe(1);

    await repository.removeAllSessions();
    expect(await prisma.filesSession.count()).toBe(0);
  });

  it("refuses two sessions with the same digest", async () => {
    await repository.addSession(session("digest-a", LATER));

    await expect(
      repository.addSession(session("digest-a", LATER)),
    ).rejects.toThrow();
  });

  it("keeps the failures of each device apart", async () => {
    await repository.saveFailures(
      "10.8.0.2",
      { failures: 5, lockedUntil: LATER },
      NOW,
    );
    await repository.saveFailures(
      "192.168.1.30",
      { failures: 1, lockedUntil: null },
      NOW,
    );
    await repository.saveFailures(
      "10.8.0.2",
      { failures: 6, lockedUntil: LATER },
      NOW,
    );

    expect(await repository.loadFailures("10.8.0.2")).toEqual({
      failures: 6,
      lockedUntil: LATER,
    });
    expect(await repository.loadFailures("192.168.1.30")).toEqual({
      failures: 1,
      lockedUntil: null,
    });
    expect(await repository.loadFailures("::1")).toBeNull();
    expect(await prisma.filesLockFailure.count()).toBe(2);
  });

  it("clears the failures of one device, and those untouched for long", async () => {
    await repository.saveFailures(
      "10.8.0.2",
      { failures: 2, lockedUntil: null },
      NOW,
    );
    await repository.saveFailures(
      "192.168.1.30",
      { failures: 3, lockedUntil: null },
      LATER,
    );

    await repository.removeFailuresUntouchedSince(LATER);
    expect(await repository.loadFailures("10.8.0.2")).toBeNull();
    expect(await repository.loadFailures("192.168.1.30")).not.toBeNull();

    await repository.clearFailures("192.168.1.30");
    await repository.clearFailures("never-failed");
    expect(await prisma.filesLockFailure.count()).toBe(0);
  });

  it("is back without a password once the test database is emptied", async () => {
    await repository.savePasswordHash("scrypt$1$1$1$a$b");
    await repository.addSession(session("digest-a", LATER));

    await truncateAll(prisma);

    expect(await repository.loadPasswordHash()).toBeNull();
    expect(await prisma.filesSession.count()).toBe(0);
  });
});

describe("the lock on the database", () => {
  function lock(): FilesLock {
    return new FilesLock(
      repository,
      hasher,
      new RandomSessionTokens(),
      new FixedClock(NOW),
      () => Promise.resolve(),
      true,
    );
  }

  it("sets a password, opens a session and locks a device out", async () => {
    await lock().changePassword(COMPUTER, null, "correct horse");
    const opened = await lock().unlock(PHONE, "correct horse");

    expect(await lock().isUnlocked(opened.token)).toBe(true);
    for (let attempt = 0; attempt < 5; attempt++) {
      await expect(lock().unlock(PHONE, "wrong password")).rejects.toThrow(
        "The password is not correct",
      );
    }
    await expect(lock().unlock(PHONE, "correct horse")).rejects.toMatchObject({
      refusal: "too_many_attempts",
      retryAfterSeconds: 30,
    });
    expect(
      (await lock().unlock(COMPUTER, "correct horse")).status.unlocked,
    ).toBe(true);
  });
});

describe("files:reset-password", () => {
  it("replaces the password, closes every session and clears every lockout", async () => {
    await repository.savePasswordHash(await hasher.hash("forgotten horse"));
    await repository.addSession(session("digest-a", LATER));
    await repository.saveFailures(
      "10.8.0.2",
      { failures: 9, lockedUntil: LATER },
      NOW,
    );

    await resetFilesPassword(client, "another horse", hasher);

    const stored = (await repository.loadPasswordHash()) ?? "";
    expect(stored).toMatch(/^scrypt\$1024\$8\$1\$/);
    expect(await hasher.verify("another horse", stored)).toBe(true);
    expect(await hasher.verify("forgotten horse", stored)).toBe(false);
    expect(await prisma.filesSession.count()).toBe(0);
    expect(await prisma.filesLockFailure.count()).toBe(0);
    expect(await prisma.filesLock.count()).toBe(1);
  });

  it("hashes with the cost of the API when none is given", async () => {
    await resetFilesPassword(client, "another horse");

    const stored = (await repository.loadPasswordHash()) ?? "";
    expect(stored).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(
      await new ScryptPasswordHasher().verify("another horse", stored),
    ).toBe(true);
  });

  it("sets the password of a database whose lock row is missing", async () => {
    await prisma.filesLock.deleteMany();

    await resetFilesPassword(client, "another horse", hasher);

    expect(await repository.loadPasswordHash()).toMatch(/^scrypt\$/);
  });

  it("changes nothing when it fails half way", async () => {
    await repository.savePasswordHash("scrypt$1$1$1$a$b");
    await repository.addSession(session("digest-a", LATER));
    let statements = 0;
    const breaking = {
      query: (sql: string, values?: unknown[]) => {
        statements += 1;
        return sql.includes('DELETE FROM "files_lock_failure"')
          ? Promise.reject(new Error("the connection was lost"))
          : client.query(sql, values);
      },
    };

    await expect(
      resetFilesPassword(breaking, "another horse", hasher),
    ).rejects.toThrow("the connection was lost");

    expect(statements).toBe(5);
    expect(await repository.loadPasswordHash()).toBe("scrypt$1$1$1$a$b");
    expect(await prisma.filesSession.count()).toBe(1);
  });

  it("opens Files with the new password afterwards", async () => {
    await resetFilesPassword(client, "another horse", hasher);

    const opened = await new FilesLock(
      repository,
      hasher,
      new RandomSessionTokens(),
      new FixedClock(NOW),
      () => Promise.resolve(),
      true,
    ).unlock(PHONE, "another horse");

    expect(opened.status.unlocked).toBe(true);
  });

  it("checks what was typed before it touches the database", () => {
    expect(typedPasswordFault("another horse", "another horse")).toBeNull();
    expect(typedPasswordFault("another horse", "another horsf")).toBe(
      PASSWORDS_DIFFER_MESSAGE,
    );
    expect(typedPasswordFault("short", "short")).toBe(
      "The password must be between 8 and 200 characters.",
    );
    expect(typedPasswordFault("", "")).toBe(
      "The password must be between 8 and 200 characters.",
    );
  });

  it("says which database it changed, and what to do before the migration", async () => {
    expect(resetReport("lifeos_test")).toContain("database lifeos_test");
    expect(MISSING_TABLES_MESSAGE).toContain("npm run db:migrate");
    const failure = await client
      .query('SELECT 1 FROM "files_lock_of_another_task"')
      .catch((error: unknown) => error);
    expect(isMissingTable(failure)).toBe(true);
    expect(isMissingTable(new Error("other"))).toBe(false);
  });
});
