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

export type FileKind = (typeof FILE_KINDS)[number];

export interface FileDescription {
  readonly kind: FileKind;
  readonly mediaType: string;
  readonly thumbnail: boolean;
}

export const UNKNOWN_MEDIA_TYPE = "application/octet-stream";
export const PDF_MEDIA_TYPE = "application/pdf";
export const PLAIN_TEXT_MEDIA_TYPE = "text/plain";

export const THUMBNAIL_MEDIA_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/tiff",
];

export const INLINE_KINDS: readonly FileKind[] = [
  "image",
  "pdf",
  "video",
  "audio",
];

type KindTable = Readonly<Record<string, string>>;

const IMAGES: KindTable = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  tif: "image/tiff",
  tiff: "image/tiff",
  bmp: "image/bmp",
  svg: "image/svg+xml",
  heic: "image/heic",
  heif: "image/heif",
  ico: "image/x-icon",
};

const VIDEOS: KindTable = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  mpg: "video/mpeg",
  mpeg: "video/mpeg",
  ogv: "video/ogg",
  wmv: "video/x-ms-wmv",
  "3gp": "video/3gpp",
};

const AUDIO: KindTable = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  flac: "audio/flac",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  wma: "audio/x-ms-wma",
};

const TEXTS: KindTable = {
  txt: PLAIN_TEXT_MEDIA_TYPE,
  log: PLAIN_TEXT_MEDIA_TYPE,
  md: "text/markdown",
  csv: "text/csv",
  tsv: "text/tab-separated-values",
  json: "application/json",
  xml: "application/xml",
  html: "text/html",
  htm: "text/html",
  css: "text/css",
  js: "text/javascript",
  mjs: "text/javascript",
  cjs: "text/javascript",
  ts: PLAIN_TEXT_MEDIA_TYPE,
  tsx: PLAIN_TEXT_MEDIA_TYPE,
  jsx: PLAIN_TEXT_MEDIA_TYPE,
  py: PLAIN_TEXT_MEDIA_TYPE,
  sh: PLAIN_TEXT_MEDIA_TYPE,
  bat: PLAIN_TEXT_MEDIA_TYPE,
  ps1: PLAIN_TEXT_MEDIA_TYPE,
  sql: PLAIN_TEXT_MEDIA_TYPE,
  yml: PLAIN_TEXT_MEDIA_TYPE,
  yaml: PLAIN_TEXT_MEDIA_TYPE,
  toml: PLAIN_TEXT_MEDIA_TYPE,
  ini: PLAIN_TEXT_MEDIA_TYPE,
  cfg: PLAIN_TEXT_MEDIA_TYPE,
  conf: PLAIN_TEXT_MEDIA_TYPE,
  c: PLAIN_TEXT_MEDIA_TYPE,
  h: PLAIN_TEXT_MEDIA_TYPE,
  cpp: PLAIN_TEXT_MEDIA_TYPE,
  java: PLAIN_TEXT_MEDIA_TYPE,
  cs: PLAIN_TEXT_MEDIA_TYPE,
  go: PLAIN_TEXT_MEDIA_TYPE,
  rs: PLAIN_TEXT_MEDIA_TYPE,
  php: PLAIN_TEXT_MEDIA_TYPE,
  rb: PLAIN_TEXT_MEDIA_TYPE,
  srt: PLAIN_TEXT_MEDIA_TYPE,
  vtt: "text/vtt",
};

const ARCHIVES: KindTable = {
  zip: "application/zip",
  "7z": "application/x-7z-compressed",
  rar: "application/vnd.rar",
  tar: "application/x-tar",
  gz: "application/gzip",
  bz2: "application/x-bzip2",
  xz: "application/x-xz",
  iso: "application/x-iso9660-image",
};

const DOCUMENTS: KindTable = {
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  odt: "application/vnd.oasis.opendocument.text",
  rtf: "application/rtf",
  epub: "application/epub+zip",
};

const SPREADSHEETS: KindTable = {
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
};

const PRESENTATIONS: KindTable = {
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odp: "application/vnd.oasis.opendocument.presentation",
};

const TABLES: readonly (readonly [FileKind, KindTable])[] = [
  ["image", IMAGES],
  ["pdf", { pdf: PDF_MEDIA_TYPE }],
  ["video", VIDEOS],
  ["audio", AUDIO],
  ["text", TEXTS],
  ["archive", ARCHIVES],
  ["document", DOCUMENTS],
  ["spreadsheet", SPREADSHEETS],
  ["presentation", PRESENTATIONS],
];

export function extensionOf(name: string): string {
  const lastDot = name.lastIndexOf(".");
  return lastDot <= 0 ? "" : name.slice(lastDot + 1).toLowerCase();
}

export function describeFile(name: string): FileDescription {
  const extension = extensionOf(name);
  for (const [kind, table] of TABLES) {
    const mediaType = Object.hasOwn(table, extension)
      ? table[extension]
      : undefined;
    if (mediaType !== undefined) {
      return {
        kind,
        mediaType,
        thumbnail: THUMBNAIL_MEDIA_TYPES.includes(mediaType),
      };
    }
  }
  return { kind: "other", mediaType: UNKNOWN_MEDIA_TYPE, thumbnail: false };
}

export function isFileKind(text: unknown): text is FileKind {
  return FILE_KINDS.some((kind) => kind === text);
}

export function isShownInline(kind: FileKind): boolean {
  return INLINE_KINDS.includes(kind);
}
