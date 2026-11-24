import {
  apiErrorResponseSchema,
  filesLockStatusSchema,
} from "@lifeos/contracts";
import { Logger } from "@nestjs/common";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FILES_NOW,
  FILES_PASSWORD,
  type FilesTestApi,
  cookieOf,
  openSession,
  setPassword,
  startFilesTestApi,
  unlocked,
} from "../../../test/files-test-api.js";
import { parseBody } from "../../../test/response-body.js";

const PHONE = "10.8.0.2";
const TABLET = "192.168.1.30";
const LOCAL_ONLY_MESSAGE =
  "Set the Files password on the computer running LifeOS, or with npm run files:reset-password";

let files: FilesTestApi;

beforeEach(async () => {
  files = await startFilesTestApi();
});

afterEach(async () => {
  await files.close();
});

function errorOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error;
}

async function statusFor(device: string | null, cookie = "") {
  const asked = request(files.api.server)
    .get("/api/files-lock")
    .set("Cookie", cookie);
  const response = await (
    device === null ? asked : asked.set("X-Forwarded-For", device)
  ).expect(200);
  return parseBody(response, filesLockStatusSchema);
}

function unlockFrom(device: string, password: string): request.Test {
  return request(files.api.server)
    .post("/api/files-lock/session")
    .set("X-Forwarded-For", device)
    .send({ password });
}

describe("GET /api/files-lock", () => {
  it("answers the state of the lock, never to be cached", async () => {
    const response = await request(files.api.server)
      .get("/api/files-lock")
      .expect(200)
      .expect("Cache-Control", "no-store");

    expect(parseBody(response, filesLockStatusSchema)).toEqual({
      configured: true,
      passwordSet: false,
      unlocked: false,
      firstPasswordAllowed: true,
      retryAfterSeconds: null,
    });
  });

  it("says that the drive is not set up", async () => {
    await files.close();
    files = await startFilesTestApi({ root: null });

    expect((await statusFor(null)).configured).toBe(false);
  });

  it("only offers the first password to the machine that runs the API", async () => {
    expect((await statusFor(PHONE)).firstPasswordAllowed).toBe(false);
    expect((await statusFor("127.0.0.1")).firstPasswordAllowed).toBe(true);
    expect((await statusFor("::1")).firstPasswordAllowed).toBe(true);
    expect((await statusFor(`${PHONE}, ::1`)).firstPasswordAllowed).toBe(true);
    expect((await statusFor(`::1, ${PHONE}`)).firstPasswordAllowed).toBe(false);
  });
});

describe("PUT /api/files-lock/password", () => {
  it("sets the first password from the machine that runs the API", async () => {
    const response = await request(files.api.server)
      .put("/api/files-lock/password")
      .send({ currentPassword: null, newPassword: FILES_PASSWORD })
      .expect(200);

    expect(parseBody(response, filesLockStatusSchema)).toMatchObject({
      passwordSet: true,
      unlocked: false,
      firstPasswordAllowed: false,
    });
    expect(files.lock.passwordHash).toMatch(/^scrypt\$/);
    expect(files.lock.passwordHash).not.toContain(FILES_PASSWORD);
  });

  it("refuses the first password from any other device, with the way to set it", async () => {
    const response = await request(files.api.server)
      .put("/api/files-lock/password")
      .set("X-Forwarded-For", PHONE)
      .send({ currentPassword: null, newPassword: FILES_PASSWORD })
      .expect(403);

    expect(errorOf(response)).toEqual({
      code: "local_only",
      message: LOCAL_ONLY_MESSAGE,
      issues: [],
    });
    expect(files.lock.passwordHash).toBeNull();
    expect((await statusFor(PHONE)).passwordSet).toBe(false);
  });

  it("changes the password from any device that knows the current one", async () => {
    await setPassword(files);

    await request(files.api.server)
      .put("/api/files-lock/password")
      .set("X-Forwarded-For", PHONE)
      .send({ currentPassword: FILES_PASSWORD, newPassword: "another horse" })
      .expect(200);

    await unlockFrom(PHONE, FILES_PASSWORD).expect(401);
    await unlockFrom(PHONE, "another horse").expect(200);
  });

  it("requires the current password once one is set, also on the machine that runs the API", async () => {
    await setPassword(files);

    const missing = await request(files.api.server)
      .put("/api/files-lock/password")
      .send({ currentPassword: null, newPassword: "another horse" })
      .expect(400);
    const wrong = await request(files.api.server)
      .put("/api/files-lock/password")
      .send({ currentPassword: "wrong one", newPassword: "another horse" })
      .expect(401);

    expect(errorOf(missing).issues).toEqual([
      {
        path: "currentPassword",
        message: "is required to change the password",
      },
    ]);
    expect(errorOf(wrong).code).toBe("wrong_password");
    await openSession(files, FILES_PASSWORD);
  });

  it("ends every session and clears the cookie of the browser", async () => {
    const cookie = await unlocked(files);

    const response = await request(files.api.server)
      .put("/api/files-lock/password")
      .set("Cookie", cookie)
      .send({ currentPassword: FILES_PASSWORD, newPassword: "another horse" })
      .expect(200);

    expect(String(response.headers["set-cookie"])).toContain("Max-Age=0");
    expect(files.lock.sessions.size).toBe(0);
    await request(files.api.server)
      .get("/api/files/entries")
      .set("Cookie", cookie)
      .expect(401);
  });

  it.each([
    [
      "a new password of 7 characters",
      { currentPassword: null, newPassword: "1234567" },
    ],
    [
      "a new password of 201 characters",
      { currentPassword: null, newPassword: "a".repeat(201) },
    ],
    ["no new password", { currentPassword: null }],
    ["no current password field", { newPassword: "long enough" }],
    [
      "another field",
      { currentPassword: null, newPassword: "long enough", hint: "x" },
    ],
  ])("refuses %s", async (_, body) => {
    await request(files.api.server)
      .put("/api/files-lock/password")
      .send(body)
      .expect(400);

    expect(files.lock.passwordHash).toBeNull();
  });
});

describe("POST /api/files-lock/session", () => {
  beforeEach(async () => {
    await setPassword(files);
  });

  it("opens a session held by an httpOnly, SameSite=Strict session cookie", async () => {
    const response = await request(files.api.server)
      .post("/api/files-lock/session")
      .send({ password: FILES_PASSWORD })
      .expect(200)
      .expect("Cache-Control", "no-store");
    const cookies = response.headers["set-cookie"] as unknown as string[];

    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatch(
      /^lifeos_files_session=[A-Za-z0-9_-]{43}; Path=\/api; HttpOnly; SameSite=Strict$/,
    );
    expect(cookies[0]).not.toMatch(/Max-Age|Expires|Secure/i);
    expect(parseBody(response, filesLockStatusSchema).unlocked).toBe(true);
  });

  it("keeps the token out of the answer and out of the database", async () => {
    const response = await request(files.api.server)
      .post("/api/files-lock/session")
      .send({ password: FILES_PASSWORD })
      .expect(200);
    const token = cookieOf(response).split("=")[1] ?? "";

    expect(JSON.stringify(response.body)).not.toContain(token);
    expect([...files.lock.sessions.keys()]).not.toContain(token);
    expect([...files.lock.sessions.keys()][0]).toMatch(/^[0-9a-f]{64}$/);
  });

  it("lets the browser in with the cookie, for seven days at most", async () => {
    const cookie = await openSession(files);

    expect((await statusFor(null, cookie)).unlocked).toBe(true);
    files.clock.moveTo(new Date(FILES_NOW.getTime() + 7 * 86_400_000));
    expect((await statusFor(null, cookie)).unlocked).toBe(false);
  });

  it("answers a wrong password after one second, without a cookie", async () => {
    const response = await request(files.api.server)
      .post("/api/files-lock/session")
      .send({ password: "wrong password" })
      .expect(401);

    expect(errorOf(response)).toEqual({
      code: "wrong_password",
      message: "The password is not correct",
      issues: [],
    });
    expect(response.headers["set-cookie"]).toBeUndefined();
    expect(files.pauses).toEqual([1000]);
  });

  it("locks out the device that fails five times in a row, and only that one", async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      await unlockFrom(PHONE, "wrong password").expect(401);
    }
    await unlockFrom(TABLET, "wrong password").expect(401);

    const refused = await unlockFrom(PHONE, FILES_PASSWORD)
      .expect(429)
      .expect("Retry-After", "30");

    expect(errorOf(refused)).toEqual({
      code: "too_many_attempts",
      message: "Too many wrong passwords. Try again in 30 seconds",
      issues: [],
    });
    expect((await statusFor(PHONE)).retryAfterSeconds).toBe(30);
    expect((await statusFor(TABLET)).retryAfterSeconds).toBeNull();
    expect((await statusFor(null)).retryAfterSeconds).toBeNull();
    await unlockFrom(TABLET, FILES_PASSWORD).expect(200);
    await openSession(files);
    expect(files.pauses).toHaveLength(6);
  });

  it("lets the device in again once its lockout is over", async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      await unlockFrom(PHONE, "wrong password").expect(401);
    }
    files.clock.moveTo(new Date(FILES_NOW.getTime() + 29_000));
    await unlockFrom(PHONE, FILES_PASSWORD)
      .expect(429)
      .expect("Retry-After", "1");

    files.clock.moveTo(new Date(FILES_NOW.getTime() + 30_000));

    await unlockFrom(PHONE, FILES_PASSWORD).expect(200);
    expect((await statusFor(PHONE)).retryAfterSeconds).toBeNull();
  });

  it("doubles the lockout at the next failure", async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      await unlockFrom(PHONE, "wrong password").expect(401);
    }
    files.clock.moveTo(new Date(FILES_NOW.getTime() + 30_000));
    await unlockFrom(PHONE, "wrong password").expect(401);

    await unlockFrom(PHONE, FILES_PASSWORD)
      .expect(429)
      .expect("Retry-After", "60");
  });

  it.each([
    {},
    { password: "" },
    { password: 12345678 },
    { password: "x", more: 1 },
  ])("refuses the body %j", async (body) => {
    await request(files.api.server)
      .post("/api/files-lock/session")
      .send(body)
      .expect(400);

    expect(files.pauses).toEqual([]);
  });
});

describe("POST /api/files-lock/session before a password is set", () => {
  it("answers 409", async () => {
    const response = await request(files.api.server)
      .post("/api/files-lock/session")
      .send({ password: FILES_PASSWORD })
      .expect(409);

    expect(errorOf(response)).toMatchObject({
      code: "conflict",
      message: "No Files password is set",
    });
  });
});

describe("DELETE /api/files-lock/session", () => {
  it("ends the session of the browser and clears its cookie", async () => {
    const cookie = await unlocked(files);
    const other = await openSession(files);

    const response = await request(files.api.server)
      .delete("/api/files-lock/session")
      .set("Cookie", cookie)
      .expect(204);

    expect(String(response.headers["set-cookie"])).toBe(
      "lifeos_files_session=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0",
    );
    expect((await statusFor(null, cookie)).unlocked).toBe(false);
    expect((await statusFor(null, other)).unlocked).toBe(true);
  });

  it("answers 204 without a session", async () => {
    await request(files.api.server)
      .delete("/api/files-lock/session")
      .expect(204);
  });
});

describe("the address of a device behind a configured proxy", () => {
  const PROXY = "172.30.232.10";

  it("ignores a forwarded address from a connection that is not the proxy", async () => {
    await files.close();
    files = await startFilesTestApi({
      trustedProxies: { kind: "addresses", addresses: [PROXY] },
    });

    expect((await statusFor(PHONE)).firstPasswordAllowed).toBe(true);
    expect((await statusFor("10.8.0.2, 127.0.0.1")).firstPasswordAllowed).toBe(
      true,
    );
  });

  it("reads the device from the proxy's header when the proxy connects", async () => {
    await files.close();
    files = await startFilesTestApi({
      trustedProxies: { kind: "addresses", addresses: ["127.0.0.1", PROXY] },
    });

    expect((await statusFor(PHONE)).firstPasswordAllowed).toBe(false);
    expect((await statusFor("127.0.0.1")).firstPasswordAllowed).toBe(true);
  });

  it("counts wrong passwords per device seen through the proxy", async () => {
    await files.close();
    files = await startFilesTestApi({
      trustedProxies: { kind: "addresses", addresses: ["127.0.0.1"] },
    });
    await setPassword(files);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await unlockFrom(PHONE, "wrong password").expect(401);
    }

    expect((await statusFor(PHONE)).retryAfterSeconds).not.toBeNull();
    expect((await statusFor(TABLET)).retryAfterSeconds).toBeNull();
  });
});

describe("the log of the Files lock", () => {
  it("names the device of every unlock and every refused password, never the password", async () => {
    await files.close();
    files = await startFilesTestApi({
      trustedProxies: { kind: "addresses", addresses: ["127.0.0.1"] },
    });
    await setPassword(files);
    const logged = vi
      .spyOn(Logger.prototype, "log")
      .mockImplementation(() => undefined);
    const warned = vi
      .spyOn(Logger.prototype, "warn")
      .mockImplementation(() => undefined);
    try {
      await unlockFrom(PHONE, FILES_PASSWORD).expect(200);
      await unlockFrom(TABLET, "wrong password").expect(401);

      const lines = [...logged.mock.calls, ...warned.mock.calls].map(([line]) =>
        String(line),
      );
      expect(lines).toContain(`Files unlocked from ${PHONE}`);
      expect(lines).toContain(
        `Files refused a password from ${TABLET}: wrong_password`,
      );
      expect(lines.join(" ")).not.toContain(FILES_PASSWORD);
      expect(lines.join(" ")).not.toContain("wrong password");
    } finally {
      logged.mockRestore();
      warned.mockRestore();
    }
  });
});
