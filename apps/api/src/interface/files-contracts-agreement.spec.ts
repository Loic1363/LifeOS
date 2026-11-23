import {
  API_ERROR_CODES,
  FILES_NAME_MAX_LENGTH,
  FILES_PASSWORD_MAX_LENGTH as CONTRACT_PASSWORD_MAX_LENGTH,
  FILES_PASSWORD_MIN_LENGTH as CONTRACT_PASSWORD_MIN_LENGTH,
  FILES_PATH_MAX_LENGTH,
  FILES_QUICK_ACCESS_MAX,
  FILES_SEARCH_MAX_RESULTS,
  FILES_SEARCH_TIME_LIMIT_MS,
  FILES_SESSION_MAX_DAYS,
  FILES_TEXT_PREVIEW_MAX_BYTES,
  FILES_THUMBNAIL_SIDE_PX,
  FILES_TRASH_FOLDER,
  FILES_TRASH_ID_MAX_LENGTH,
  FILES_TRASH_ID_PATTERN,
  FILES_UPLOAD_MAX_BYTES,
  FILE_KINDS as CONTRACT_FILE_KINDS,
  apiErrorResponseSchema,
  filesEntrySchema,
  filesListResponseSchema,
  filesLockStatusSchema,
  filesPasswordSchema,
  filesQuickAccessResponseSchema,
  filesSearchResponseSchema,
  filesSubfoldersResponseSchema,
  filesTrashIdSchema,
  filesTrashItemSchema,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { toFileEntry } from "../application/files/file-entry.js";
import {
  FilesError,
  type FilesRefusal,
  filesConflict,
  fileNotFound,
  filesLocked,
  filesNotSetUp,
  filesUnreachable,
  localOnly,
  noSpace,
  tooLarge,
  tooManyAttempts,
  wrongPassword,
} from "../application/files/files-error.js";
import { DEFAULT_FILES_LIMITS } from "../application/files/files-limits.js";
import {
  ENTRY_NAME_MAX_LENGTH,
  TRASH_FOLDER_NAME,
} from "../domain/files/entry-name.js";
import { FILE_KINDS } from "../domain/files/file-kind.js";
import { SESSION_LIFETIME_DAYS } from "../domain/files/lock.js";
import {
  FILES_PASSWORD_MAX_LENGTH,
  FILES_PASSWORD_MIN_LENGTH,
  passwordFault,
} from "../domain/files/password-policy.js";
import { QUICK_ACCESS_MAX } from "../domain/files/quick-access.js";
import {
  RELATIVE_PATH_MAX_LENGTH,
  ROOT_PATH,
  childPath,
} from "../domain/files/relative-path.js";
import {
  TRASH_ID_MAX_LENGTH,
  TRASH_ID_PATTERN,
  isTrashId,
  trashIdOf,
} from "../domain/files/trash-record.js";
import { THUMBNAIL_SIDE_PX } from "../infrastructure/files/sharp-thumbnailer.js";
import {
  toFilesEntry,
  toFilesListResponse,
  toFilesLockStatus,
  toFilesQuickAccessResponse,
  toFilesSearchResponse,
  toFilesSubfoldersResponse,
  toFilesTrashItem,
} from "./files/files-response.js";
import { toApiErrorAnswer } from "./validation/api-exception.filter.js";

const NOW = new Date("2026-11-19T19:05:12.345Z");

const FILE = toFileEntry({
  name: "beach.jpg",
  path: childPath(childPath(ROOT_PATH, "Photos"), "beach.jpg"),
  folder: false,
  size: 2_400_000,
  modifiedAt: NOW,
});

const FOLDER = toFileEntry({
  name: "Photos",
  path: childPath(ROOT_PATH, "Photos"),
  folder: true,
  size: null,
  modifiedAt: NOW,
});

describe("Files contracts and the API", () => {
  it("have the same limits", () => {
    expect(ENTRY_NAME_MAX_LENGTH).toBe(FILES_NAME_MAX_LENGTH);
    expect(RELATIVE_PATH_MAX_LENGTH).toBe(FILES_PATH_MAX_LENGTH);
    expect(TRASH_FOLDER_NAME).toBe(FILES_TRASH_FOLDER);
    expect(DEFAULT_FILES_LIMITS.uploadMaxBytes).toBe(FILES_UPLOAD_MAX_BYTES);
    expect(DEFAULT_FILES_LIMITS.textPreviewMaxBytes).toBe(
      FILES_TEXT_PREVIEW_MAX_BYTES,
    );
    expect(DEFAULT_FILES_LIMITS.searchMaxResults).toBe(
      FILES_SEARCH_MAX_RESULTS,
    );
    expect(DEFAULT_FILES_LIMITS.searchTimeLimitMs).toBe(
      FILES_SEARCH_TIME_LIMIT_MS,
    );
    expect(THUMBNAIL_SIDE_PX).toBe(FILES_THUMBNAIL_SIDE_PX);
    expect(SESSION_LIFETIME_DAYS).toBe(FILES_SESSION_MAX_DAYS);
    expect(QUICK_ACCESS_MAX).toBe(FILES_QUICK_ACCESS_MAX);
  });

  it("answer the folders of the tree and the pins in the shape of the contract", () => {
    expect(
      filesSubfoldersResponseSchema.safeParse(
        toFilesSubfoldersResponse({
          path: "Photos",
          folders: [{ name: "2026", path: "Photos/2026" }],
        }),
      ).success,
    ).toBe(true);
    expect(
      filesQuickAccessResponseSchema.parse(
        toFilesQuickAccessResponse([
          { id: 4, name: "2026", path: "Photos/2026" },
        ]),
      ),
    ).toEqual({ pins: [{ id: 4, name: "2026", path: "Photos/2026" }] });
  });

  it("know the same kinds of entries", () => {
    expect(FILE_KINDS).toEqual(CONTRACT_FILE_KINDS);
  });

  it("have the same rule for a password", () => {
    expect(FILES_PASSWORD_MIN_LENGTH).toBe(CONTRACT_PASSWORD_MIN_LENGTH);
    expect(FILES_PASSWORD_MAX_LENGTH).toBe(CONTRACT_PASSWORD_MAX_LENGTH);
    for (const length of [0, 7, 8, 200, 201]) {
      const password = "a".repeat(length);
      expect(passwordFault(password) === null).toBe(
        filesPasswordSchema.safeParse(password).success,
      );
    }
  });

  it("have the same rule for the identifier of a trash item", () => {
    expect(TRASH_ID_MAX_LENGTH).toBe(FILES_TRASH_ID_MAX_LENGTH);
    expect(TRASH_ID_PATTERN.source).toBe(FILES_TRASH_ID_PATTERN.source);
    for (const candidate of [
      trashIdOf(NOW, "3f9a2c1b7d4e"),
      "a",
      "",
      "../x",
      "A",
      "a".repeat(64),
      "a".repeat(65),
    ]) {
      expect(isTrashId(candidate)).toBe(
        filesTrashIdSchema.safeParse(candidate).success,
      );
    }
  });

  it("answer entries, lists and searches in the shape of the contract", () => {
    expect(filesEntrySchema.parse(toFilesEntry(FILE))).toMatchObject({
      path: "Photos/beach.jpg",
      kind: "image",
      mediaType: "image/jpeg",
      thumbnail: true,
      modifiedAt: "2026-11-19T19:05:12.345Z",
    });
    expect(filesEntrySchema.safeParse(toFilesEntry(FOLDER)).success).toBe(true);
    expect(
      filesListResponseSchema.safeParse(
        toFilesListResponse({
          path: "",
          entries: [FOLDER, FILE],
          space: { freeBytes: 1.5e11 + 0.4, totalBytes: 5e11 },
        }),
      ).success,
    ).toBe(true);
    expect(
      filesListResponseSchema.safeParse(
        toFilesListResponse({ path: "Photos", entries: [], space: null }),
      ).success,
    ).toBe(true);
    expect(
      filesSearchResponseSchema.safeParse(
        toFilesSearchResponse({
          path: "",
          query: "beach",
          results: [FILE],
          cut: "time",
          elapsedMs: 5000.4,
        }),
      ).success,
    ).toBe(true);
  });

  it("answer a trash item and the lock in the shape of the contract", () => {
    expect(
      filesTrashItemSchema.safeParse(
        toFilesTrashItem({
          id: trashIdOf(NOW, "3f9a2c1b7d4e"),
          name: "beach.jpg",
          originalPath: "Photos/beach.jpg",
          kind: "image",
          size: 5,
          deletedAt: NOW,
        }),
      ).success,
    ).toBe(true);
    expect(
      filesLockStatusSchema.safeParse(
        toFilesLockStatus({
          configured: true,
          passwordSet: true,
          unlocked: false,
          firstPasswordAllowed: false,
          retryAfterSeconds: 30,
        }),
      ).success,
    ).toBe(true);
  });
});

describe("the refusals of Files", () => {
  const ANSWERS: readonly (readonly [FilesError, number, string])[] = [
    [filesLocked(), 401, "files_locked"],
    [wrongPassword(), 401, "wrong_password"],
    [tooManyAttempts(30), 429, "too_many_attempts"],
    [localOnly(), 403, "local_only"],
    [filesNotSetUp(), 503, "files_not_set_up"],
    [filesUnreachable(), 503, "files_unreachable"],
    [tooLarge("Too large"), 413, "too_large"],
    [noSpace(), 507, "no_space"],
    [fileNotFound(), 404, "not_found"],
    [filesConflict("Taken"), 409, "conflict"],
  ];

  it.each(ANSWERS)("%s is answered with %i %s", (error, status, code) => {
    const answer = toApiErrorAnswer(error);

    expect(answer.status).toBe(status);
    expect(apiErrorResponseSchema.parse(answer.body).error.code).toBe(code);
    expect(API_ERROR_CODES).toContain(code);
  });

  it("cover every refusal", () => {
    const covered = new Set<FilesRefusal>(
      ANSWERS.map(([error]) => error.refusal),
    );

    expect(covered.size).toBe(10);
  });

  it("carry their own message, except a missing file", () => {
    expect(toApiErrorAnswer(filesUnreachable()).body.error.message).toBe(
      "The drive can't be reached",
    );
    expect(toApiErrorAnswer(filesNotSetUp()).body.error.message).toBe(
      "Files are not set up",
    );
    expect(toApiErrorAnswer(fileNotFound()).body.error.message).toBe(
      "The requested resource does not exist",
    );
  });
});
