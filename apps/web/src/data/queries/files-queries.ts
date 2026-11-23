import type {
  ApiErrorCode,
  FilesEntry,
  FilesListResponse,
  FilesLockStatus,
  FilesPasswordInput,
  FilesPin,
  FilesQuickAccessResponse,
  FilesSearchResponse,
  FilesSubfolder,
  FilesTextResponse,
  FilesTrashResponse,
} from "@lifeos/contracts";
import {
  skipToken,
  useQueries,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import {
  deleteFilesSession,
  deletePin,
  deleteTrash,
  deleteTrashItem,
  fetchFileEntries,
  fetchFilesLock,
  fetchFileText,
  fetchQuickAccess,
  fetchSubfolders,
  fetchTrash,
  postCopy,
  postFilesSession,
  postFolder,
  postMove,
  postPin,
  postRename,
  postRestore,
  postTrash,
  putFileContent,
  putFilesPassword,
  putPinOrder,
  searchFiles,
  type FolderQuery,
} from "../endpoints/files-endpoints";
import { ApiError } from "../http/api-error";
import type { UploadHandle, UploadProgress } from "../http/upload-request";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function apiErrorCodeOf(error: unknown): ApiErrorCode | null {
  return error instanceof ApiError ? error.code : null;
}

async function behindTheLock<Answer>(
  client: QueryClient,
  request: () => Promise<Answer>,
): Promise<Answer> {
  try {
    return await request();
  } catch (error) {
    if (apiErrorCodeOf(error) === "files_locked") {
      await client.invalidateQueries({ queryKey: queryKeys.filesLock });
    }
    throw error;
  }
}

export function useFilesLock(): ServerState<FilesLockStatus> {
  return useQuery({
    queryKey: queryKeys.filesLock,
    queryFn: fetchFilesLock,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
}

export interface FilesLockActions {
  readonly unlock: (password: string) => Promise<FilesLockStatus>;
  readonly lock: () => Promise<void>;
  readonly setPassword: (input: FilesPasswordInput) => Promise<FilesLockStatus>;
  readonly refresh: () => Promise<void>;
}

export function useFilesLockActions(): FilesLockActions {
  const client = useQueryClient();
  return useMemo(() => {
    const refresh = (): Promise<void> =>
      client.invalidateQueries({ queryKey: queryKeys.filesLock });
    const forget = (): void => {
      client.removeQueries({ queryKey: queryKeys.allFiles });
    };
    return {
      refresh,
      unlock: async (password) => {
        try {
          const status = await postFilesSession(password);
          client.setQueryData(queryKeys.filesLock, status);
          forget();
          return status;
        } catch (error) {
          await refresh();
          throw error;
        }
      },
      lock: async () => {
        try {
          await deleteFilesSession();
        } finally {
          forget();
          await refresh();
        }
      },
      setPassword: async (input) => {
        try {
          const status = await putFilesPassword(input);
          client.setQueryData(queryKeys.filesLock, status);
          forget();
          return status;
        } catch (error) {
          await refresh();
          throw error;
        }
      },
    };
  }, [client]);
}

export function useFileEntries(
  folder: FolderQuery | null,
): ServerState<FilesListResponse> {
  const client = useQueryClient();
  return useQuery({
    queryKey: queryKeys.fileEntries(folder ?? { path: "", showHidden: false }),
    queryFn:
      folder === null
        ? skipToken
        : () => behindTheLock(client, () => fetchFileEntries(folder)),
    retry: false,
    staleTime: 0,
  });
}

export type FolderProbe = (folder: FolderQuery) => Promise<FilesListResponse>;

export function useFolderProbe(): FolderProbe {
  const client = useQueryClient();
  return useCallback(
    (folder) =>
      client.query({
        queryKey: queryKeys.fileEntries(folder),
        queryFn: () => behindTheLock(client, () => fetchFileEntries(folder)),
        retry: false,
        staleTime: 0,
      }),
    [client],
  );
}

export type SubfolderLists = ReadonlyMap<string, readonly FilesSubfolder[]>;

export function useSubfolderLists(
  paths: readonly string[],
  showHidden: boolean,
): SubfolderLists {
  const client = useQueryClient();
  return useQueries({
    queries: paths.map((path) => ({
      queryKey: queryKeys.fileSubfolders({ path, showHidden }),
      queryFn: () =>
        behindTheLock(client, () => fetchSubfolders({ path, showHidden })),
      retry: false,
      staleTime: 0,
    })),
    combine: (results) =>
      new Map(
        results.flatMap((result, index) => {
          const path = paths[index];
          return result.data === undefined || path === undefined
            ? []
            : [[path, result.data.folders] as const];
        }),
      ),
  });
}

export function useQuickAccess(): ServerState<FilesQuickAccessResponse> {
  const client = useQueryClient();
  return useQuery({
    queryKey: queryKeys.filesQuickAccess,
    queryFn: () => behindTheLock(client, fetchQuickAccess),
    retry: false,
    staleTime: 0,
  });
}

export interface QuickAccessActions {
  readonly pin: (path: string) => Promise<readonly FilesPin[]>;
  readonly unpin: (id: number) => Promise<readonly FilesPin[]>;
  readonly reorder: (pinIds: readonly number[]) => Promise<readonly FilesPin[]>;
}

export function useQuickAccessActions(): QuickAccessActions {
  const client = useQueryClient();
  return useMemo(() => {
    const answering = async (
      request: () => Promise<FilesQuickAccessResponse>,
    ): Promise<readonly FilesPin[]> => {
      try {
        const answer = await behindTheLock(client, request);
        client.setQueryData(queryKeys.filesQuickAccess, answer);
        return answer.pins;
      } catch (error) {
        await client.invalidateQueries({
          queryKey: queryKeys.filesQuickAccess,
        });
        throw error;
      }
    };
    return {
      pin: (path) => answering(() => postPin(path)),
      unpin: (id) => answering(() => deletePin(id)),
      reorder: (pinIds) => answering(() => putPinOrder(pinIds)),
    };
  }, [client]);
}

export function useFileSearch(
  folder: FolderQuery | null,
  text: string,
): ServerState<FilesSearchResponse> {
  const client = useQueryClient();
  const wanted = text.trim();
  return useQuery({
    queryKey: queryKeys.fileSearch(
      folder ?? { path: "", showHidden: false },
      wanted,
    ),
    queryFn:
      folder === null || wanted === ""
        ? skipToken
        : () => behindTheLock(client, () => searchFiles(folder, wanted)),
    retry: false,
    staleTime: 0,
  });
}

export function useFileText(
  path: string | null,
): ServerState<FilesTextResponse> {
  const client = useQueryClient();
  return useQuery({
    queryKey: queryKeys.fileText(path ?? ""),
    queryFn:
      path === null
        ? skipToken
        : () => behindTheLock(client, () => fetchFileText(path)),
    retry: false,
    staleTime: 0,
  });
}

export function useFilesTrash(
  enabled: boolean,
): ServerState<FilesTrashResponse> {
  const client = useQueryClient();
  return useQuery({
    queryKey: queryKeys.filesTrash,
    queryFn: enabled ? () => behindTheLock(client, fetchTrash) : skipToken,
    retry: false,
    staleTime: 0,
  });
}

export interface FileActions {
  readonly createFolder: (parent: string, name: string) => Promise<FilesEntry>;
  readonly rename: (path: string, name: string) => Promise<FilesEntry>;
  readonly move: (
    paths: readonly string[],
    destination: string,
  ) => Promise<readonly FilesEntry[]>;
  readonly copy: (
    paths: readonly string[],
    destination: string,
  ) => Promise<readonly FilesEntry[]>;
  readonly trash: (paths: readonly string[]) => Promise<number>;
  readonly restore: (ids: readonly string[]) => Promise<readonly FilesEntry[]>;
  readonly deletePermanently: (id: string) => Promise<void>;
  readonly emptyTrash: () => Promise<void>;
  readonly upload: (
    folder: string,
    file: File,
    onProgress: (progress: UploadProgress) => void,
  ) => UploadHandle<FilesEntry>;
  readonly reload: () => Promise<void>;
}

export function useFileActions(): FileActions {
  const client = useQueryClient();
  return useMemo(() => {
    const reload = (): Promise<void> =>
      client.invalidateQueries({ queryKey: queryKeys.allFiles });
    const changing = async <Answer>(
      request: () => Promise<Answer>,
    ): Promise<Answer> => {
      try {
        return await behindTheLock(client, request);
      } finally {
        await reload();
      }
    };
    return {
      reload,
      createFolder: (parent, name) => changing(() => postFolder(parent, name)),
      rename: (path, name) => changing(() => postRename(path, name)),
      move: (paths, destination) =>
        changing(async () => (await postMove(paths, destination)).entries),
      copy: (paths, destination) =>
        changing(async () => (await postCopy(paths, destination)).entries),
      trash: (paths) => changing(async () => (await postTrash(paths)).count),
      restore: (ids) => changing(async () => (await postRestore(ids)).entries),
      deletePermanently: (id) => changing(() => deleteTrashItem(id)),
      emptyTrash: () => changing(deleteTrash),
      upload: (folder, file, onProgress) => {
        const handle = putFileContent(folder, file, onProgress);
        return {
          cancel: handle.cancel,
          done: changing(() => handle.done),
        };
      },
    };
  }, [client]);
}
