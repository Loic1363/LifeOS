import { FILES_UPLOAD_MAX_BYTES } from "@lifeos/contracts";
import { useCallback, useEffect, useReducer, useRef } from "react";
import { isUploadCancelled, type FileActions } from "../../data";
import { messageOfFilesError, TOO_LARGE } from "./files-messages";
import {
  nextToSend,
  type UploadEvent,
  type UploadItem,
  uploadsAfter,
} from "./upload-queue";

export interface Uploads {
  readonly items: readonly UploadItem[];
  readonly add: (folder: string, files: readonly File[]) => void;
  readonly cancel: (id: number) => void;
  readonly clearEnded: () => void;
}

interface Sending {
  readonly id: number;
  readonly cancel: () => void;
}

export function useUploads(actions: Pick<FileActions, "upload">): Uploads {
  const [items, dispatch] = useReducer(uploadsAfter, []);
  const files = useRef(new Map<number, File>());
  const lastId = useRef(0);
  const sending = useRef<Sending | null>(null);

  useEffect(() => {
    const next = nextToSend(items);
    const file = next === null ? undefined : files.current.get(next.id);
    if (next === null || file === undefined || sending.current !== null) {
      return;
    }
    const { id } = next;
    dispatch({ kind: "started", id });
    const handle = actions.upload(next.folder, file, (progress) => {
      dispatch({ kind: "progressed", id, ...progress });
    });
    sending.current = { id, cancel: handle.cancel };
    const settle = (event: UploadEvent): void => {
      files.current.delete(id);
      sending.current = null;
      dispatch(event);
    };
    handle.done
      .then(() => {
        settle({ kind: "finished", id });
      })
      .catch((error: unknown) => {
        settle(
          isUploadCancelled(error)
            ? { kind: "cancelled", id }
            : { kind: "failed", id, error: messageOfFilesError(error) },
        );
      });
  }, [items, actions]);

  const add = useCallback((folder: string, added: readonly File[]): void => {
    const uploads = added.map((file) => {
      lastId.current += 1;
      files.current.set(lastId.current, file);
      return {
        id: lastId.current,
        name: file.name,
        folder,
        totalBytes: file.size,
      };
    });
    if (uploads.length === 0) {
      return;
    }
    dispatch({ kind: "added", uploads });
    for (const upload of uploads) {
      if (upload.totalBytes > FILES_UPLOAD_MAX_BYTES) {
        files.current.delete(upload.id);
        dispatch({ kind: "failed", id: upload.id, error: TOO_LARGE });
      }
    }
  }, []);

  const cancel = useCallback((id: number): void => {
    if (sending.current?.id === id) {
      sending.current.cancel();
      return;
    }
    files.current.delete(id);
    dispatch({ kind: "cancelled", id });
  }, []);

  const clearEnded = useCallback((): void => {
    dispatch({ kind: "cleared" });
  }, []);

  return { items, add, cancel, clearEnded };
}
