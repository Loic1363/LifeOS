import { describe, expect, it } from "vitest";
import {
  FILES_PASSWORD_MAX_LENGTH,
  FILES_PASSWORD_MIN_LENGTH,
  FILES_SELECTION_MAX,
  FILES_UPLOAD_MAX_BYTES,
  filesEntrySchema,
  filesListQuerySchema,
  filesListResponseSchema,
  filesLockStatusSchema,
  filesPasswordInputSchema,
  filesRestoreInputSchema,
  filesSearchQuerySchema,
  filesSearchResponseSchema,
  filesTransferInputSchema,
  filesTrashIdSchema,
  filesTrashItemSchema,
  filesUnlockInputSchema,
  filesUploadQuerySchema,
} from "./files.js";

const PHOTO = {
  name: "beach.jpg",
  path: "Photos/2026/beach.jpg",
  kind: "image",
  size: 2_400_000,
  modifiedAt: "2026-11-19T18:00:00.000Z",
  mediaType: "image/jpeg",
  thumbnail: true,
};

const FOLDER = {
  name: "Photos",
  path: "Photos",
  kind: "folder",
  size: null,
  modifiedAt: "2026-11-19T18:00:00.000Z",
  mediaType: null,
  thumbnail: false,
};

describe("filesEntrySchema", () => {
  it("accepts a file and a folder", () => {
    expect(filesEntrySchema.parse(PHOTO)).toEqual(PHOTO);
    expect(filesEntrySchema.parse(FOLDER)).toEqual(FOLDER);
  });

  it.each([
    ["an unknown kind", { ...PHOTO, kind: "shortcut" }],
    ["a negative size", { ...PHOTO, size: -1 }],
    ["an empty name", { ...PHOTO, name: "" }],
    ["an empty path", { ...PHOTO, path: "" }],
    ["a date that is not an instant", { ...PHOTO, modifiedAt: "2026-11-19" }],
    ["an extra field", { ...PHOTO, owner: "someone" }],
  ])("refuses %s", (_, entry) => {
    expect(filesEntrySchema.safeParse(entry).success).toBe(false);
  });
});

describe("the list of a folder", () => {
  it("takes the root as a missing or an empty path", () => {
    expect(filesListQuerySchema.parse({})).toEqual({});
    expect(filesListQuerySchema.parse({ path: "", hidden: "true" })).toEqual({
      path: "",
      hidden: "true",
    });
  });

  it("refuses a flag that is not true or false", () => {
    expect(filesListQuerySchema.safeParse({ hidden: "yes" }).success).toBe(
      false,
    );
  });

  it("answers the entries with the space of the drive, or without it", () => {
    const answer = { path: "", entries: [FOLDER, PHOTO], space: null };
    expect(filesListResponseSchema.parse(answer)).toEqual(answer);
    expect(
      filesListResponseSchema.safeParse({
        ...answer,
        space: { freeBytes: 407 * 1024 ** 3, totalBytes: 468 * 1024 ** 3 },
      }).success,
    ).toBe(true);
  });
});

describe("the search", () => {
  it("trims the text and refuses an empty one", () => {
    expect(filesSearchQuerySchema.parse({ q: "  beach " })).toEqual({
      q: "beach",
    });
    expect(filesSearchQuerySchema.safeParse({ q: "   " }).success).toBe(false);
  });

  it("says whether the answer was cut and how long it took", () => {
    const answer = {
      path: "Photos",
      query: "beach",
      results: [PHOTO],
      cut: "time",
      elapsedMs: 5000,
    };
    expect(filesSearchResponseSchema.parse(answer)).toEqual(answer);
    expect(
      filesSearchResponseSchema.safeParse({ ...answer, cut: "tired" }).success,
    ).toBe(false);
  });
});

describe("the changes", () => {
  it("names the folder and the file of an upload", () => {
    expect(filesUploadQuerySchema.parse({ name: "a.txt" })).toEqual({
      name: "a.txt",
    });
    expect(filesUploadQuerySchema.safeParse({ path: "Photos" }).success).toBe(
      false,
    );
  });

  it("moves or copies between one and the largest selection", () => {
    expect(
      filesTransferInputSchema.safeParse({ paths: ["a.txt"], destination: "" })
        .success,
    ).toBe(true);
    expect(
      filesTransferInputSchema.safeParse({ paths: [], destination: "" })
        .success,
    ).toBe(false);
    expect(
      filesTransferInputSchema.safeParse({
        paths: Array.from({ length: FILES_SELECTION_MAX + 1 }, () => "a.txt"),
        destination: "",
      }).success,
    ).toBe(false);
  });

  it("limits an upload to 10 GB", () => {
    expect(FILES_UPLOAD_MAX_BYTES).toBe(10_737_418_240);
  });
});

describe("the trash", () => {
  const item = {
    id: "20261119t190512-3f9a2c1b7d4e",
    name: "beach.jpg",
    originalPath: "Photos/2026/beach.jpg",
    kind: "image",
    size: 2_400_000,
    deletedAt: "2026-11-19T19:05:12.000Z",
  };

  it("keeps the original place and the date of an item", () => {
    expect(filesTrashItemSchema.parse(item)).toEqual(item);
  });

  it.each(["../x", "a/b", "A", "", "a--b", "a b"])(
    "refuses the identifier %j",
    (id) => {
      expect(filesTrashIdSchema.safeParse(id).success).toBe(false);
      expect(filesRestoreInputSchema.safeParse({ ids: [id] }).success).toBe(
        false,
      );
    },
  );
});

describe("the lock", () => {
  it("answers its state for the device that asks", () => {
    const status = {
      configured: true,
      passwordSet: true,
      unlocked: false,
      firstPasswordAllowed: false,
      retryAfterSeconds: 30,
    };
    expect(filesLockStatusSchema.parse(status)).toEqual(status);
  });

  it("takes a new password between the two lengths", () => {
    const shortest = "a".repeat(FILES_PASSWORD_MIN_LENGTH);
    expect(
      filesPasswordInputSchema.safeParse({
        currentPassword: null,
        newPassword: shortest,
      }).success,
    ).toBe(true);
    expect(
      filesPasswordInputSchema.safeParse({
        currentPassword: "old",
        newPassword: shortest.slice(1),
      }).success,
    ).toBe(false);
    expect(
      filesPasswordInputSchema.safeParse({
        currentPassword: null,
        newPassword: "a".repeat(FILES_PASSWORD_MAX_LENGTH + 1),
      }).success,
    ).toBe(false);
  });

  it("refuses an empty password at the lock", () => {
    expect(filesUnlockInputSchema.safeParse({ password: "" }).success).toBe(
      false,
    );
    expect(filesUnlockInputSchema.safeParse({ password: "x" }).success).toBe(
      true,
    );
  });
});
