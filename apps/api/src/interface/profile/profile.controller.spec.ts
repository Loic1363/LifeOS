import {
  apiErrorResponseSchema,
  profileResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeProfileRepository } from "../../../test/fake-profile-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import {
  NOT_A_PICTURE_MESSAGE,
  PICTURE_TOO_LARGE_MESSAGE,
} from "../../domain/pictures/picture-file.js";
import { PROFILE_PHOTO_MAX_BYTES } from "../../domain/profile/profile-photo.js";
import { UPLOAD_BODY_MAX_BYTES } from "../configure-app.js";

const NOON_ON_THE_EIGHTEENTH = new Date("2026-11-18T11:00:00Z");
const LATE_EVENING_IN_UTC = new Date("2026-11-18T23:30:00Z");

const INITIAL_BODY = {
  displayName: "Loïc",
  birthDate: null,
  heightCm: null,
  age: null,
  photoUrl: null,
};

const DETAILS = {
  displayName: "Loïc",
  birthDate: "1990-06-15",
  heightCm: 182,
};

const PNG_FILE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3,
]);
const WEBP_FILE = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 36, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 9,
]);

let profile: FakeProfileRepository;
let clock: FixedClock;
let api: TestApi;

beforeEach(async () => {
  profile = new FakeProfileRepository();
  clock = new FixedClock(NOON_ON_THE_EIGHTEENTH);
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock,
    profile,
  });
});

afterEach(async () => {
  await api.app.close();
});

function issuesOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error.issues;
}

async function storedProfile() {
  return parseBody(
    await request(api.server).get("/api/profile").expect(200),
    profileResponseSchema,
  );
}

function change(body: object) {
  return request(api.server).put("/api/profile").send(body);
}

function upload(file: Buffer, contentType: string) {
  return request(api.server)
    .put("/api/profile/photo")
    .set("Content-Type", contentType)
    .send(file);
}

describe("GET /api/profile", () => {
  it("answers with the initial profile: a name and nothing else", async () => {
    const response = await request(api.server)
      .get("/api/profile")
      .expect(200)
      .expect("Content-Type", /json/);

    expect(parseBody(response, profileResponseSchema)).toEqual(INITIAL_BODY);
  });

  it("gives the age on the day it is asked, older from the birthday on", async () => {
    await change(DETAILS).expect(200);

    clock.moveTo(new Date("2027-06-14T11:00:00Z"));
    const dayBefore = await storedProfile();
    clock.moveTo(new Date("2027-06-15T11:00:00Z"));
    const birthday = await storedProfile();

    expect(dayBefore.age).toBe(36);
    expect(birthday.age).toBe(37);
  });
});

describe("PUT /api/profile", () => {
  it("stores the name, the birth date and the height, and answers with the age", async () => {
    const response = await change(DETAILS).expect(200);

    const expected = { ...DETAILS, age: 36, photoUrl: null };
    expect(parseBody(response, profileResponseSchema)).toEqual(expected);
    expect(await storedProfile()).toEqual(expected);
  });

  it("trims the display name", async () => {
    const response = await change({
      ...DETAILS,
      displayName: "  Loïc D.  ",
    }).expect(200);

    expect(parseBody(response, profileResponseSchema).displayName).toBe(
      "Loïc D.",
    );
  });

  it("clears the birth date and the height that are sent empty", async () => {
    await change(DETAILS).expect(200);

    const response = await change({
      displayName: "Loïc",
      birthDate: null,
      heightCm: null,
    }).expect(200);

    expect(parseBody(response, profileResponseSchema)).toEqual(INITIAL_BODY);
  });

  it("refuses a blank display name and one above 40 characters", async () => {
    const blank = await change({ ...DETAILS, displayName: "   " }).expect(400);
    const long = await change({
      ...DETAILS,
      displayName: "a".repeat(41),
    }).expect(400);
    await change({ ...DETAILS, displayName: "a".repeat(40) }).expect(200);

    expect(issuesOf(blank).map((issue) => issue.path)).toEqual(["displayName"]);
    expect(issuesOf(long).map((issue) => issue.path)).toEqual(["displayName"]);
  });

  it("accepts a birth date from 1900-01-01 to today", async () => {
    await change({ ...DETAILS, birthDate: "1900-01-01" }).expect(200);
    const today = await change({ ...DETAILS, birthDate: "2026-11-18" }).expect(
      200,
    );

    expect(parseBody(today, profileResponseSchema).age).toBe(0);
  });

  it("refuses a birth date before 1900, in the future, or that does not exist", async () => {
    const early = await change({ ...DETAILS, birthDate: "1899-12-31" }).expect(
      400,
    );
    const future = await change({ ...DETAILS, birthDate: "2026-11-19" }).expect(
      400,
    );
    const unknown = await change({
      ...DETAILS,
      birthDate: "1990-02-30",
    }).expect(400);
    const malformed = await change({
      ...DETAILS,
      birthDate: "15/06/1990",
    }).expect(400);

    expect(issuesOf(early)).toEqual([
      { path: "birthDate", message: "must not be before 1900-01-01" },
    ]);
    expect(issuesOf(future)).toEqual([
      { path: "birthDate", message: "must not be in the future" },
    ]);
    expect(issuesOf(unknown)).toEqual([
      { path: "birthDate", message: "must be an existing calendar date" },
    ]);
    expect(issuesOf(malformed)).toEqual([
      {
        path: "birthDate",
        message: "must be a calendar date in YYYY-MM-DD format",
      },
    ]);
    expect(await storedProfile()).toEqual(INITIAL_BODY);
  });

  it("takes today from the calendar in Brussels", async () => {
    clock.moveTo(LATE_EVENING_IN_UTC);

    await change({ ...DETAILS, birthDate: "2026-11-19" }).expect(200);
    await change({ ...DETAILS, birthDate: "2026-11-20" }).expect(400);
  });

  it("accepts a height from 50 to 260 cm and refuses the rest", async () => {
    await change({ ...DETAILS, heightCm: 50 }).expect(200);
    await change({ ...DETAILS, heightCm: 260 }).expect(200);

    for (const heightCm of [49, 261, 181.5, "182"]) {
      const response = await change({ ...DETAILS, heightCm }).expect(400);

      expect(issuesOf(response).map((issue) => issue.path)).toEqual([
        "heightCm",
      ]);
    }
  });

  it("refuses a body that leaves a field out or adds one", async () => {
    const missing = await change({ displayName: "Loïc" }).expect(400);
    await change({ ...DETAILS, age: 30 }).expect(400);

    expect(issuesOf(missing).map((issue) => issue.path)).toEqual([
      "birthDate",
      "heightCm",
    ]);
  });

  it("keeps the photo", async () => {
    await upload(PNG_FILE, "image/png").expect(200);

    const response = await change(DETAILS).expect(200);

    expect(parseBody(response, profileResponseSchema).photoUrl).toBe(
      "/api/profile/photos/1",
    );
  });
});

describe("PUT /api/profile/photo", () => {
  it("stores the photo and answers with the profile and the address of the photo", async () => {
    await change(DETAILS).expect(200);

    const response = await upload(PNG_FILE, "image/png").expect(200);

    expect(parseBody(response, profileResponseSchema)).toEqual({
      ...DETAILS,
      age: 36,
      photoUrl: "/api/profile/photos/1",
    });
    expect(await profile.findPhoto(1)).toEqual({
      mediaType: "image/png",
      content: new Uint8Array(PNG_FILE),
    });
  });

  it("replaces the photo under a new address and forgets the previous one", async () => {
    const first = parseBody(
      await upload(PNG_FILE, "image/png").expect(200),
      profileResponseSchema,
    );

    const second = parseBody(
      await upload(WEBP_FILE, "image/webp").expect(200),
      profileResponseSchema,
    );

    expect(second.photoUrl).toBe("/api/profile/photos/2");
    expect(profile.photoCount()).toBe(1);
    await request(api.server)
      .get(first.photoUrl ?? "")
      .expect(404);
    const served = await request(api.server)
      .get(second.photoUrl ?? "")
      .expect(200);
    expect(served.headers["content-type"]).toBe("image/webp");
  });

  it("trusts the bytes of the file, not the declared type", async () => {
    await upload(PNG_FILE, "image/jpeg").expect(200);

    expect((await profile.findPhoto(1))?.mediaType).toBe("image/png");
  });

  it("refuses a file that is not a JPEG, PNG or WebP image", async () => {
    const disguised = await upload(
      Buffer.from("<svg></svg>"),
      "image/png",
    ).expect(400);
    const asJson = await request(api.server)
      .put("/api/profile/photo")
      .send({ image: "none" })
      .expect(400);

    expect(issuesOf(disguised)).toEqual([
      { path: "photo", message: NOT_A_PICTURE_MESSAGE },
    ]);
    expect(issuesOf(asJson)).toEqual([
      { path: "photo", message: NOT_A_PICTURE_MESSAGE },
    ]);
    expect(profile.photoCount()).toBe(0);
  });

  it("refuses an image above two megabytes and keeps the current photo", async () => {
    await upload(PNG_FILE, "image/png").expect(200);
    const heavy = Buffer.alloc(PROFILE_PHOTO_MAX_BYTES + 1);
    PNG_FILE.copy(heavy);

    const response = await upload(heavy, "image/png").expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "photo", message: PICTURE_TOO_LARGE_MESSAGE },
    ]);
    expect((await storedProfile()).photoUrl).toBe("/api/profile/photos/1");
    await request(api.server).get("/api/profile/photos/1").expect(200);
  });

  it("refuses a body above what the API reads at all", async () => {
    const response = await upload(
      Buffer.alloc(UPLOAD_BODY_MAX_BYTES + 1),
      "image/png",
    ).expect(400);

    expect(parseBody(response, apiErrorResponseSchema).error.code).toBe(
      "validation_failed",
    );
    expect(profile.photoCount()).toBe(0);
  });
});

describe("DELETE /api/profile/photo", () => {
  it("removes the photo and answers with the profile without it", async () => {
    await change(DETAILS).expect(200);
    await upload(PNG_FILE, "image/png").expect(200);

    const response = await request(api.server)
      .delete("/api/profile/photo")
      .expect(200);

    expect(parseBody(response, profileResponseSchema)).toEqual({
      ...DETAILS,
      age: 36,
      photoUrl: null,
    });
    expect(profile.photoCount()).toBe(0);
    await request(api.server).get("/api/profile/photos/1").expect(404);
  });

  it("answers with the profile when there was no photo", async () => {
    const response = await request(api.server)
      .delete("/api/profile/photo")
      .expect(200);

    expect(parseBody(response, profileResponseSchema)).toEqual(INITIAL_BODY);
  });

  it("gives the next photo an address never used before", async () => {
    await upload(PNG_FILE, "image/png").expect(200);
    await request(api.server).delete("/api/profile/photo").expect(200);

    const response = await upload(WEBP_FILE, "image/webp").expect(200);

    expect(parseBody(response, profileResponseSchema).photoUrl).toBe(
      "/api/profile/photos/2",
    );
  });
});

describe("GET /api/profile/photos/:id", () => {
  it("serves the bytes with their media type, to be kept for a year", async () => {
    await upload(PNG_FILE, "image/png").expect(200);

    const response = await request(api.server)
      .get("/api/profile/photos/1")
      .expect(200)
      .expect("Content-Type", "image/png")
      .expect("Cache-Control", "public, max-age=31536000, immutable");

    expect(Buffer.compare(response.body as Buffer, PNG_FILE)).toBe(0);
  });

  it("answers 404 for an unknown photo and 400 for a malformed identifier", async () => {
    await request(api.server).get("/api/profile/photos/99").expect(404);
    await request(api.server).get("/api/profile/photos/abc").expect(400);
  });
});
