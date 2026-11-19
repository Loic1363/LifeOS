import type { ZodType } from "@lifeos/contracts";
import { ApiUnreachableError, ContractMismatchError } from "./api-error";
import { API_BASE_PATH, refusalOf } from "./request";

export interface UploadProgress {
  readonly sentBytes: number;
  readonly totalBytes: number;
}

export interface UploadHandle<Answer> {
  readonly done: Promise<Answer>;
  readonly cancel: () => void;
}

export class UploadCancelledError extends Error {
  constructor(path: string) {
    super(`The upload to ${path} was cancelled`);
    this.name = "UploadCancelledError";
  }
}

export function isUploadCancelled(error: unknown): boolean {
  return error instanceof UploadCancelledError;
}

function parsedBody(text: string): unknown {
  if (text === "") {
    return undefined;
  }
  try {
    const body: unknown = JSON.parse(text);
    return body;
  } catch {
    return undefined;
  }
}

function isSuccess(status: number): boolean {
  return status >= 200 && status < 300;
}

export function uploadWithProgress<Answer>(
  schema: ZodType<Answer>,
  path: string,
  content: Blob,
  mediaType: string,
  onProgress: (progress: UploadProgress) => void,
): UploadHandle<Answer> {
  const request = new XMLHttpRequest();
  const done = new Promise<Answer>((resolve, reject) => {
    request.upload.addEventListener("progress", (event) => {
      onProgress({
        sentBytes: event.loaded,
        totalBytes: event.lengthComputable ? event.total : content.size,
      });
    });
    request.addEventListener("load", () => {
      const body = parsedBody(request.responseText);
      if (!isSuccess(request.status)) {
        reject(refusalOf(path, request.status, body));
        return;
      }
      const parsed = schema.safeParse(body);
      if (parsed.success) {
        resolve(parsed.data);
      } else {
        reject(new ContractMismatchError(path, parsed.error.message));
      }
    });
    request.addEventListener("error", () => {
      reject(new ApiUnreachableError(path, "the upload was interrupted"));
    });
    request.addEventListener("abort", () => {
      reject(new UploadCancelledError(path));
    });
    request.open("PUT", `${API_BASE_PATH}${path}`);
    request.setRequestHeader("Content-Type", mediaType);
    request.setRequestHeader("Accept", "application/json");
    request.send(content);
  });
  return {
    done,
    cancel: () => {
      request.abort();
    },
  };
}
