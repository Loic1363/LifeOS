import { describe, expect, it } from "vitest";
import {
  FILES_PASSWORD_MAX_LENGTH,
  FILES_PASSWORD_MIN_LENGTH,
  FILES_QUICK_ACCESS_MAX,
  FILES_SELECTION_MAX,
  FILES_UPLOAD_MAX_BYTES,
  filesEntrySchema,
  filesListQuerySchema,
  filesListResponseSchema,
  filesLockStatusSchema,
  filesPasswordInputSchema,
  filesPinInputSchema,
  filesPinOrderInputSchema,
  filesPinPathSchema,
  filesPinSchema,
  filesQuickAccessResponseSchema,
  filesRestoreInputSchema,
  filesSearchQuerySchema,
  filesSearchResponseSchema,
  filesSubfoldersQuerySchema,
  filesSubfoldersResponseSchema,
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

describe("the folders of the tree", () => {
  it("asks for the folders of the root or of a folder", () => {
    expect(filesSubfoldersQuerySchema.parse({})).toEqual({});
    expect(
      filesSubfoldersQuerySchema.parse({ path: "Photos", hidden: "true" }),
    ).toEqual({ path: "Photos", hidden: "true" });
    expect(filesSubfoldersQuerySchema.safeParse({ depth: "2" }).success).toBe(
      false,
    );
  });

  it("answers names and paths, and nothing else about a folder", () => {
    const answer = {
      path: "Photos",
      folders: [{ name: "2026", path: "Photos/2026" }],
    };
    expect(filesSubfoldersResponseSchema.parse(answer)).toEqual(answer);
    expect(
      filesSubfoldersResponseSchema.safeParse({
        path: "Photos",
        folders: [{ name: "2026", path: "Photos/2026", size: 0 }],
      }).success,
    ).toBe(false);
  });
});

describe("Quick access", () => {
  const pin = { id: 3, name: "2026", path: "Photos/2026" };

  it("lists pins with their name and path", () => {
    expect(filesQuickAccessResponseSchema.parse({ pins: [pin] })).toEqual({
      pins: [pin],
    });
    expect(filesPinSchema.safeParse({ ...pin, path: "" }).success).toBe(false);
    expect(filesPinSchema.safeParse({ ...pin, id: 0 }).success).toBe(false);
  });

  it("holds 50 pins at most", () => {
    const pins = Array.from({ length: FILES_QUICK_ACCESS_MAX + 1 }, () => pin);
    expect(FILES_QUICK_ACCESS_MAX).toBe(50);
    expect(filesQuickAccessResponseSchema.safeParse({ pins }).success).toBe(
      false,
    );
    expect(
      filesPinOrderInputSchema.safeParse({
        pinIds: pins.map((_, index) => index + 1),
      }).success,
    ).toBe(false);
  });

  it("never pins the root", () => {
    expect(filesPinInputSchema.safeParse({ path: "Photos" }).success).toBe(
      true,
    );
    expect(filesPinInputSchema.safeParse({ path: "" }).success).toBe(false);
    expect(filesPinInputSchema.safeParse({}).success).toBe(false);
  });

  it("orders pins by their identifiers", () => {
    expect(filesPinOrderInputSchema.parse({ pinIds: [2, 1] })).toEqual({
      pinIds: [2, 1],
    });
    expect(filesPinOrderInputSchema.safeParse({ pinIds: ["2"] }).success).toBe(
      false,
    );
  });

  it.each(["0", "-1", "1.5", "abc", "", "1234567890"])(
    "refuses the pin identifier %j in an address",
    (id) => {
      expect(filesPinPathSchema.safeParse({ id }).success).toBe(false);
    },
  );

  it("takes a positive whole number as the identifier in an address", () => {
    expect(filesPinPathSchema.parse({ id: "12" })).toEqual({ id: "12" });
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
