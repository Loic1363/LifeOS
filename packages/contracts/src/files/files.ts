import { z } from "zod";
import { instantSchema } from "../common/calendar.js";

export const FILES_TRASH_FOLDER = ".lifeos-trash";
export const FILES_PATH_MAX_LENGTH = 4096;
export const FILES_NAME_MAX_LENGTH = 255;
export const FILES_SELECTION_MAX = 500;
export const FILES_UPLOAD_MAX_BYTES = 10 * 1024 ** 3;
export const FILES_UPLOAD_MEDIA_TYPE = "application/octet-stream";
export const FILES_TEXT_PREVIEW_MAX_BYTES = 1024 ** 2;
export const FILES_THUMBNAIL_SIDE_PX = 320;
export const FILES_SEARCH_TEXT_MAX_LENGTH = 100;
export const FILES_SEARCH_MAX_RESULTS = 200;
export const FILES_SEARCH_TIME_LIMIT_MS = 5000;
export const FILES_PASSWORD_MIN_LENGTH = 8;
export const FILES_PASSWORD_MAX_LENGTH = 200;
export const FILES_SESSION_MAX_DAYS = 7;
export const FILES_TRASH_ID_MAX_LENGTH = 64;
export const FILES_TRASH_ID_PATTERN = /^[0-9a-z]+(-[0-9a-z]+)*$/;
export const FILES_QUICK_ACCESS_MAX = 50;
export const FILES_PIN_ID_PATTERN = /^[1-9]\d{0,8}$/;

export const FILE_KINDS = [
  "folder",
  "image",
  "pdf",
  "video",
  "audio",
  "text",
  "archive",
  "document",
  "spreadsheet",
  "presentation",
  "other",
] as const;

export const FILES_SEARCH_CUTS = ["time", "count"] as const;

export const fileKindSchema = z.enum(FILE_KINDS);
export const filesSearchCutSchema = z.enum(FILES_SEARCH_CUTS);

export const filesPathSchema = z.string().max(FILES_PATH_MAX_LENGTH);
export const filesItemPathSchema = filesPathSchema.min(1);
export const filesNameSchema = z.string().min(1).max(FILES_NAME_MAX_LENGTH);
export const filesFlagSchema = z.enum(["true", "false"]);

const byteCountSchema = z.int().min(0);

export const filesEntrySchema = z.strictObject({
  name: filesNameSchema,
  path: filesItemPathSchema,
  kind: fileKindSchema,
  size: byteCountSchema.nullable(),
  modifiedAt: instantSchema,
  mediaType: z.string().min(1).nullable(),
  thumbnail: z.boolean(),
});

export const filesSpaceSchema = z.strictObject({
  freeBytes: byteCountSchema,
  totalBytes: byteCountSchema,
});

export const filesListQuerySchema = z.strictObject({
  path: filesPathSchema.optional(),
  hidden: filesFlagSchema.optional(),
});

export const filesListResponseSchema = z.strictObject({
  path: filesPathSchema,
  entries: z.array(filesEntrySchema),
  space: filesSpaceSchema.nullable(),
});

export const filesSubfoldersQuerySchema = z.strictObject({
  path: filesPathSchema.optional(),
  hidden: filesFlagSchema.optional(),
});

export const filesSubfolderSchema = z.strictObject({
  name: filesNameSchema,
  path: filesItemPathSchema,
});

export const filesSubfoldersResponseSchema = z.strictObject({
  path: filesPathSchema,
  folders: z.array(filesSubfolderSchema),
});

const filesPinIdSchema = z.int().min(1);

export const filesPinSchema = z.strictObject({
  id: filesPinIdSchema,
  name: filesNameSchema,
  path: filesItemPathSchema,
});

export const filesQuickAccessResponseSchema = z.strictObject({
  pins: z.array(filesPinSchema).max(FILES_QUICK_ACCESS_MAX),
});

export const filesPinInputSchema = z.strictObject({
  path: filesItemPathSchema,
});

export const filesPinOrderInputSchema = z.strictObject({
  pinIds: z.array(filesPinIdSchema).max(FILES_QUICK_ACCESS_MAX),
});

export const filesPinPathSchema = z.strictObject({
  id: z
    .string()
    .regex(FILES_PIN_ID_PATTERN, "must be the identifier of a pinned folder"),
});

export const filesSearchTextSchema = z
  .string()
  .trim()
  .min(1)
  .max(FILES_SEARCH_TEXT_MAX_LENGTH);

export const filesSearchQuerySchema = z.strictObject({
  path: filesPathSchema.optional(),
  q: filesSearchTextSchema,
  hidden: filesFlagSchema.optional(),
});

export const filesSearchResponseSchema = z.strictObject({
  path: filesPathSchema,
  query: filesSearchTextSchema,
  results: z.array(filesEntrySchema),
  cut: filesSearchCutSchema.nullable(),
  elapsedMs: z.int().min(0),
});

export const filesContentQuerySchema = z.strictObject({
  path: filesItemPathSchema,
  download: filesFlagSchema.optional(),
});

export const filesThumbnailQuerySchema = z.strictObject({
  path: filesItemPathSchema,
  v: z.string().max(FILES_TRASH_ID_MAX_LENGTH).optional(),
});

export const filesTextQuerySchema = z.strictObject({
  path: filesItemPathSchema,
});

export const filesTextResponseSchema = z.strictObject({
  path: filesItemPathSchema,
  text: z.string(),
});

export const filesUploadQuerySchema = z.strictObject({
  path: filesPathSchema.optional(),
  name: filesNameSchema,
});

export const filesFolderInputSchema = z.strictObject({
  path: filesPathSchema,
  name: filesNameSchema,
});

export const filesRenameInputSchema = z.strictObject({
  path: filesItemPathSchema,
  name: filesNameSchema,
});

export const filesSelectionSchema = z
  .array(filesItemPathSchema)
  .min(1)
  .max(FILES_SELECTION_MAX);

export const filesTransferInputSchema = z.strictObject({
  paths: filesSelectionSchema,
  destination: filesPathSchema,
});

export const filesEntriesResponseSchema = z.strictObject({
  entries: z.array(filesEntrySchema),
});

export const filesTrashInputSchema = z.strictObject({
  paths: filesSelectionSchema,
});

export const filesTrashedResponseSchema = z.strictObject({
  count: z.int().min(0),
});

export const filesTrashIdSchema = z
  .string()
  .max(FILES_TRASH_ID_MAX_LENGTH)
  .regex(FILES_TRASH_ID_PATTERN, "must be the identifier of a trash item");

export const filesTrashItemSchema = z.strictObject({
  id: filesTrashIdSchema,
  name: filesNameSchema,
  originalPath: filesItemPathSchema,
  kind: fileKindSchema,
  size: byteCountSchema.nullable(),
  deletedAt: instantSchema,
});

export const filesTrashResponseSchema = z.strictObject({
  items: z.array(filesTrashItemSchema),
});

export const filesRestoreInputSchema = z.strictObject({
  ids: z.array(filesTrashIdSchema).min(1).max(FILES_SELECTION_MAX),
});

export const filesTrashItemPathSchema = z.strictObject({
  id: filesTrashIdSchema,
});

export const filesPasswordSchema = z
  .string()
  .min(FILES_PASSWORD_MIN_LENGTH)
  .max(FILES_PASSWORD_MAX_LENGTH);

const typedPasswordSchema = z.string().min(1).max(FILES_PASSWORD_MAX_LENGTH);

export const filesLockStatusSchema = z.strictObject({
  configured: z.boolean(),
  passwordSet: z.boolean(),
  unlocked: z.boolean(),
  firstPasswordAllowed: z.boolean(),
  retryAfterSeconds: z.int().min(0).nullable(),
});

export const filesPasswordInputSchema = z.strictObject({
  currentPassword: typedPasswordSchema.nullable(),
  newPassword: filesPasswordSchema,
});

export const filesUnlockInputSchema = z.strictObject({
  password: typedPasswordSchema,
});

export type FileKind = z.infer<typeof fileKindSchema>;
export type FilesSearchCut = z.infer<typeof filesSearchCutSchema>;
export type FilesEntry = z.infer<typeof filesEntrySchema>;
export type FilesSpace = z.infer<typeof filesSpaceSchema>;
export type FilesListQuery = z.infer<typeof filesListQuerySchema>;
export type FilesListResponse = z.infer<typeof filesListResponseSchema>;
export type FilesSubfoldersQuery = z.infer<typeof filesSubfoldersQuerySchema>;
export type FilesSubfolder = z.infer<typeof filesSubfolderSchema>;
export type FilesSubfoldersResponse = z.infer<
  typeof filesSubfoldersResponseSchema
>;
export type FilesPin = z.infer<typeof filesPinSchema>;
export type FilesQuickAccessResponse = z.infer<
  typeof filesQuickAccessResponseSchema
>;
export type FilesPinInput = z.infer<typeof filesPinInputSchema>;
export type FilesPinOrderInput = z.infer<typeof filesPinOrderInputSchema>;
export type FilesPinPath = z.infer<typeof filesPinPathSchema>;
export type FilesSearchQuery = z.infer<typeof filesSearchQuerySchema>;
export type FilesSearchResponse = z.infer<typeof filesSearchResponseSchema>;
export type FilesContentQuery = z.infer<typeof filesContentQuerySchema>;
export type FilesThumbnailQuery = z.infer<typeof filesThumbnailQuerySchema>;
export type FilesTextQuery = z.infer<typeof filesTextQuerySchema>;
export type FilesTextResponse = z.infer<typeof filesTextResponseSchema>;
export type FilesUploadQuery = z.infer<typeof filesUploadQuerySchema>;
export type FilesFolderInput = z.infer<typeof filesFolderInputSchema>;
export type FilesRenameInput = z.infer<typeof filesRenameInputSchema>;
export type FilesTransferInput = z.infer<typeof filesTransferInputSchema>;
export type FilesEntriesResponse = z.infer<typeof filesEntriesResponseSchema>;
export type FilesTrashInput = z.infer<typeof filesTrashInputSchema>;
export type FilesTrashedResponse = z.infer<typeof filesTrashedResponseSchema>;
export type FilesTrashItem = z.infer<typeof filesTrashItemSchema>;
export type FilesTrashResponse = z.infer<typeof filesTrashResponseSchema>;
export type FilesRestoreInput = z.infer<typeof filesRestoreInputSchema>;
export type FilesTrashItemPath = z.infer<typeof filesTrashItemPathSchema>;
export type FilesLockStatus = z.infer<typeof filesLockStatusSchema>;
export type FilesPasswordInput = z.infer<typeof filesPasswordInputSchema>;
export type FilesUnlockInput = z.infer<typeof filesUnlockInputSchema>;
