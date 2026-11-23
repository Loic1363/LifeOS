import {
  FILES_UPLOAD_MEDIA_TYPE,
  filesEntriesResponseSchema,
  filesEntrySchema,
  filesListResponseSchema,
  filesLockStatusSchema,
  filesQuickAccessResponseSchema,
  filesSearchResponseSchema,
  filesSubfoldersResponseSchema,
  filesTextResponseSchema,
  filesTrashResponseSchema,
  filesTrashedResponseSchema,
  type FilesEntriesResponse,
  type FilesEntry,
  type FilesListResponse,
  type FilesLockStatus,
  type FilesPasswordInput,
  type FilesQuickAccessResponse,
  type FilesSearchResponse,
  type FilesSubfoldersResponse,
  type FilesTextResponse,
  type FilesTrashResponse,
  type FilesTrashedResponse,
} from "@lifeos/contracts";
import {
  API_BASE_PATH,
  DELETE_REQUEST,
  jsonBody,
  requestJson,
  requestNothing,
} from "../http/request";
import {
  uploadWithProgress,
  type UploadHandle,
  type UploadProgress,
} from "../http/upload-request";

const LOCK = "/files-lock";
const FILES = "/files";
const QUICK_ACCESS = `${FILES}/quick-access`;

type QueryValues = Readonly<Record<string, string | undefined>>;

function withQuery(path: string, values: QueryValues): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined) {
      query.set(name, value);
    }
  }
  const text = query.toString();
  return text === "" ? path : `${path}?${text}`;
}

const flag = (on: boolean): string | undefined => (on ? "true" : undefined);

export interface FolderQuery {
  readonly path: string;
  readonly showHidden: boolean;
}

export function fetchFilesLock(): Promise<FilesLockStatus> {
  return requestJson(filesLockStatusSchema, LOCK);
}

export function putFilesPassword(
  input: FilesPasswordInput,
): Promise<FilesLockStatus> {
  return requestJson(
    filesLockStatusSchema,
    `${LOCK}/password`,
    jsonBody("PUT", input),
  );
}

export function postFilesSession(password: string): Promise<FilesLockStatus> {
  return requestJson(
    filesLockStatusSchema,
    `${LOCK}/session`,
    jsonBody("POST", { password }),
  );
}

export function deleteFilesSession(): Promise<void> {
  return requestNothing(`${LOCK}/session`, DELETE_REQUEST);
}

export function fetchFileEntries(
  folder: FolderQuery,
): Promise<FilesListResponse> {
  return requestJson(
    filesListResponseSchema,
    withQuery(`${FILES}/entries`, {
      path: folder.path,
      hidden: flag(folder.showHidden),
    }),
  );
}

export function fetchSubfolders(
  folder: FolderQuery,
): Promise<FilesSubfoldersResponse> {
  return requestJson(
    filesSubfoldersResponseSchema,
    withQuery(`${FILES}/folders`, {
      path: folder.path,
      hidden: flag(folder.showHidden),
    }),
  );
}

export function fetchQuickAccess(): Promise<FilesQuickAccessResponse> {
  return requestJson(filesQuickAccessResponseSchema, QUICK_ACCESS);
}

export function postPin(path: string): Promise<FilesQuickAccessResponse> {
  return requestJson(
    filesQuickAccessResponseSchema,
    QUICK_ACCESS,
    jsonBody("POST", { path }),
  );
}

export function deletePin(id: number): Promise<FilesQuickAccessResponse> {
  return requestJson(
    filesQuickAccessResponseSchema,
    `${QUICK_ACCESS}/${String(id)}`,
    DELETE_REQUEST,
  );
}

export function putPinOrder(
  pinIds: readonly number[],
): Promise<FilesQuickAccessResponse> {
  return requestJson(
    filesQuickAccessResponseSchema,
    `${QUICK_ACCESS}/order`,
    jsonBody("PUT", { pinIds }),
  );
}

export function searchFiles(
  folder: FolderQuery,
  text: string,
): Promise<FilesSearchResponse> {
  return requestJson(
    filesSearchResponseSchema,
    withQuery(`${FILES}/search`, {
      path: folder.path,
      q: text,
      hidden: flag(folder.showHidden),
    }),
  );
}

export function fetchFileText(path: string): Promise<FilesTextResponse> {
  return requestJson(
    filesTextResponseSchema,
    withQuery(`${FILES}/text`, { path }),
  );
}

export function fileContentUrl(path: string, download = false): string {
  return `${API_BASE_PATH}${withQuery(`${FILES}/content`, {
    path,
    download: flag(download),
  })}`;
}

export function fileThumbnailUrl(entry: FilesEntry): string {
  return `${API_BASE_PATH}${withQuery(`${FILES}/thumbnail`, {
    path: entry.path,
    v: `${String(entry.size ?? 0)}-${String(Date.parse(entry.modifiedAt))}`,
  })}`;
}

export function postFolder(parent: string, name: string): Promise<FilesEntry> {
  return requestJson(
    filesEntrySchema,
    `${FILES}/folders`,
    jsonBody("POST", { path: parent, name }),
  );
}

export function postRename(path: string, name: string): Promise<FilesEntry> {
  return requestJson(
    filesEntrySchema,
    `${FILES}/rename`,
    jsonBody("POST", { path, name }),
  );
}

export function postMove(
  paths: readonly string[],
  destination: string,
): Promise<FilesEntriesResponse> {
  return requestJson(
    filesEntriesResponseSchema,
    `${FILES}/move`,
    jsonBody("POST", { paths, destination }),
  );
}

export function postCopy(
  paths: readonly string[],
  destination: string,
): Promise<FilesEntriesResponse> {
  return requestJson(
    filesEntriesResponseSchema,
    `${FILES}/copy`,
    jsonBody("POST", { paths, destination }),
  );
}

export function postTrash(
  paths: readonly string[],
): Promise<FilesTrashedResponse> {
  return requestJson(
    filesTrashedResponseSchema,
    `${FILES}/trash`,
    jsonBody("POST", { paths }),
  );
}

export function fetchTrash(): Promise<FilesTrashResponse> {
  return requestJson(filesTrashResponseSchema, `${FILES}/trash`);
}

export function postRestore(
  ids: readonly string[],
): Promise<FilesEntriesResponse> {
  return requestJson(
    filesEntriesResponseSchema,
    `${FILES}/trash/restore`,
    jsonBody("POST", { ids }),
  );
}

export function deleteTrashItem(id: string): Promise<void> {
  return requestNothing(
    `${FILES}/trash/${encodeURIComponent(id)}`,
    DELETE_REQUEST,
  );
}

export function deleteTrash(): Promise<void> {
  return requestNothing(`${FILES}/trash`, DELETE_REQUEST);
}

export function putFileContent(
  folder: string,
  file: File,
  onProgress: (progress: UploadProgress) => void,
): UploadHandle<FilesEntry> {
  return uploadWithProgress(
    filesEntrySchema,
    withQuery(`${FILES}/content`, { path: folder, name: file.name }),
    file,
    FILES_UPLOAD_MEDIA_TYPE,
    onProgress,
  );
}
