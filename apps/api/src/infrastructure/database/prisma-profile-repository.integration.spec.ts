import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { INITIAL_PROFILE, type Profile } from "../../domain/profile/profile.js";
import { PrismaProfileRepository } from "./prisma-profile-repository.js";

const prisma = createTestPrismaClient();
const repository = new PrismaProfileRepository(prisma);

const FULL_PROFILE: Profile = {
  displayName: "Loïc D.",
  birthDate: unsafeCalendarDate(1990, 6, 15),
  heightCm: 182,
};

const PNG_PHOTO = {
  mediaType: "image/png",
  content: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]),
};
const WEBP_PHOTO = {
  mediaType: "image/webp",
  content: new Uint8Array([82, 73, 70, 70, 36, 0, 0, 0, 87, 69, 66, 80, 9]),
};

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await truncateAll(prisma);
  await prisma.$disconnect();
});

describe("PrismaProfileRepository", () => {
  it("answers with the initial profile of the initial row", async () => {
    expect(await repository.load()).toEqual({
      ...INITIAL_PROFILE,
      photoId: null,
    });
    expect(await prisma.profile.count()).toBe(1);
  });

  it("round trips the name, the birth date and the height in a single row", async () => {
    await repository.save(FULL_PROFILE);

    expect(await repository.load()).toEqual({ ...FULL_PROFILE, photoId: null });
    expect(await prisma.profile.count()).toBe(1);
  });

  it("clears a birth date and a height saved as empty", async () => {
    await repository.save(FULL_PROFILE);
    await repository.save(INITIAL_PROFILE);

    expect(await repository.load()).toEqual({
      ...INITIAL_PROFILE,
      photoId: null,
    });
  });

  it("stores the birth date as that exact date in the database", async () => {
    await repository.save(FULL_PROFILE);

    const rows = await prisma.$queryRaw<{ stored: string }[]>`
      SELECT to_char("birth_date", 'YYYY-MM-DD') AS stored FROM "profile"
    `;

    expect(rows).toEqual([{ stored: "1990-06-15" }]);
  });

  it("answers with the initial profile and writes the row again when the row is missing", async () => {
    await prisma.profile.deleteMany();

    expect(await repository.load()).toEqual({
      ...INITIAL_PROFILE,
      photoId: null,
    });
    await repository.save(FULL_PROFILE);

    expect(await repository.load()).toEqual({ ...FULL_PROFILE, photoId: null });
  });

  it("refuses a second profile row in the database itself", async () => {
    await expect(
      prisma.profile.create({ data: { id: 2, displayName: "Somebody" } }),
    ).rejects.toThrow();
  });

  it.each([49, 261])(
    "refuses a height of %d cm in the database itself",
    async (heightCm) => {
      await expect(
        prisma.profile.update({ where: { id: 1 }, data: { heightCm } }),
      ).rejects.toThrow();
    },
  );
});

describe("PrismaProfileRepository and the photo", () => {
  it("stores a photo and serves its bytes", async () => {
    await repository.replacePhoto(PNG_PHOTO);

    const { photoId } = await repository.load();
    const stored = await repository.findPhoto(photoId ?? 0);

    expect(photoId).toBe(1);
    expect(stored?.mediaType).toBe("image/png");
    expect([...(stored?.content ?? [])]).toEqual([...PNG_PHOTO.content]);
  });

  it("replaces the photo by a new row and deletes the previous one", async () => {
    await repository.replacePhoto(PNG_PHOTO);
    await repository.replacePhoto(WEBP_PHOTO);

    const { photoId } = await repository.load();

    expect(photoId).toBe(2);
    expect(await repository.findPhoto(1)).toBeNull();
    expect((await repository.findPhoto(2))?.mediaType).toBe("image/webp");
    expect(await prisma.profilePhoto.count()).toBe(1);
  });

  it("keeps the photo when the profile is saved, and the profile when the photo changes", async () => {
    await repository.save(FULL_PROFILE);
    await repository.replacePhoto(PNG_PHOTO);
    await repository.save({ ...FULL_PROFILE, heightCm: 183 });

    expect(await repository.load()).toEqual({
      ...FULL_PROFILE,
      heightCm: 183,
      photoId: 1,
    });
  });

  it("removes the photo and leaves the profile without one", async () => {
    await repository.save(FULL_PROFILE);
    await repository.replacePhoto(PNG_PHOTO);

    await repository.removePhoto();

    expect(await repository.load()).toEqual({ ...FULL_PROFILE, photoId: null });
    expect(await prisma.profilePhoto.count()).toBe(0);
  });

  it("removes nothing when there is no photo", async () => {
    await repository.removePhoto();

    expect(await repository.load()).toEqual({
      ...INITIAL_PROFILE,
      photoId: null,
    });
  });

  it("gives a photo to a profile whose row is missing", async () => {
    await prisma.profile.deleteMany();

    await repository.replacePhoto(PNG_PHOTO);

    expect(await repository.load()).toEqual({ ...INITIAL_PROFILE, photoId: 1 });
  });

  it("is back to the initial row without a photo once the test database is emptied", async () => {
    await repository.save(FULL_PROFILE);
    await repository.replacePhoto(PNG_PHOTO);

    await truncateAll(prisma);
    await repository.replacePhoto(WEBP_PHOTO);

    expect(await repository.load()).toEqual({ ...INITIAL_PROFILE, photoId: 1 });
    expect(await prisma.profilePhoto.count()).toBe(1);
  });

  it("finds no photo under an unknown number", async () => {
    expect(await repository.findPhoto(99)).toBeNull();
  });
});
