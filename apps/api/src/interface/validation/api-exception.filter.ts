import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { ApiErrorCode, ApiErrorResponse } from "@lifeos/contracts";
import {
  type CatalogUnavailableError,
  isCatalogUnavailableError,
  isDictionaryUnavailableError,
} from "../../application/learning/catalogs.js";
import {
  type FilesError,
  type FilesRefusal,
  isFilesError,
} from "../../application/files/files-error.js";
import { InvalidInputError } from "../../application/invalid-input-error.js";
import {
  type UpdatesError,
  type UpdatesRefusal,
  isUpdatesError,
} from "../../application/updates/updates-error.js";
import { formatIssuePath } from "../../domain/validation/issue.js";

interface JsonResponse {
  status(code: number): JsonResponse;
  setHeader(name: string, value: string): unknown;
  json(body: unknown): unknown;
}

export interface ApiErrorAnswer {
  readonly status: number;
  readonly body: ApiErrorResponse;
}

export const INVALID_REQUEST_MESSAGE = "The request is invalid";
export const NOT_FOUND_MESSAGE = "The requested resource does not exist";
export const INTERNAL_ERROR_MESSAGE = "Something went wrong";
export const CATALOG_UNAVAILABLE_MESSAGE =
  "The catalog cannot be reached right now";
export const DICTIONARY_UNAVAILABLE_MESSAGE =
  "The dictionary cannot be reached right now";

const WHOLE_REQUEST_PATH = "";
const FIRST_SERVER_ERROR_STATUS = 500;
const NOT_FOUND_STATUS: number = HttpStatus.NOT_FOUND;
const CONFLICT_STATUS: number = HttpStatus.CONFLICT;
const INTERNAL_ERROR_STATUS: number = HttpStatus.INTERNAL_SERVER_ERROR;

function invalidInputAnswer(error: InvalidInputError): ApiErrorAnswer {
  return {
    status: HttpStatus.BAD_REQUEST,
    body: {
      error: {
        code: "validation_failed",
        message: error.message,
        issues: error.issues.map((issue) => ({
          path: formatIssuePath(issue.path),
          message: issue.message,
        })),
      },
    },
  };
}

export function notFoundAnswer(): ApiErrorAnswer {
  return {
    status: HttpStatus.NOT_FOUND,
    body: {
      error: { code: "not_found", message: NOT_FOUND_MESSAGE, issues: [] },
    },
  };
}

function conflictAnswer(exception: HttpException): ApiErrorAnswer {
  return {
    status: HttpStatus.CONFLICT,
    body: {
      error: { code: "conflict", message: exception.message, issues: [] },
    },
  };
}

function refusedRequestAnswer(exception: HttpException): ApiErrorAnswer {
  return {
    status: HttpStatus.BAD_REQUEST,
    body: {
      error: {
        code: "validation_failed",
        message: INVALID_REQUEST_MESSAGE,
        issues: [{ path: WHOLE_REQUEST_PATH, message: exception.message }],
      },
    },
  };
}

function catalogUnavailableAnswer(): ApiErrorAnswer {
  return {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    body: {
      error: {
        code: "catalog_unavailable",
        message: CATALOG_UNAVAILABLE_MESSAGE,
        issues: [],
      },
    },
  };
}

function dictionaryUnavailableAnswer(): ApiErrorAnswer {
  return {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    body: {
      error: {
        code: "dictionary_unavailable",
        message: DICTIONARY_UNAVAILABLE_MESSAGE,
        issues: [],
      },
    },
  };
}

const FILES_ANSWERS: Readonly<
  Record<
    Exclude<FilesRefusal, "not_found">,
    readonly [status: number, code: ApiErrorCode]
  >
> = {
  locked: [HttpStatus.UNAUTHORIZED, "files_locked"],
  wrong_password: [HttpStatus.UNAUTHORIZED, "wrong_password"],
  too_many_attempts: [HttpStatus.TOO_MANY_REQUESTS, "too_many_attempts"],
  local_only: [HttpStatus.FORBIDDEN, "local_only"],
  not_set_up: [HttpStatus.SERVICE_UNAVAILABLE, "files_not_set_up"],
  unreachable: [HttpStatus.SERVICE_UNAVAILABLE, "files_unreachable"],
  too_large: [HttpStatus.PAYLOAD_TOO_LARGE, "too_large"],
  no_space: [HttpStatus.INSUFFICIENT_STORAGE, "no_space"],
  conflict: [HttpStatus.CONFLICT, "conflict"],
  password_not_set: [HttpStatus.CONFLICT, "password_not_set"],
};

const UPDATES_ANSWERS: Readonly<
  Record<UpdatesRefusal, readonly [status: number, code: ApiErrorCode]>
> = {
  update_in_progress: [HttpStatus.CONFLICT, "update_in_progress"],
  reset_refused: [HttpStatus.CONFLICT, "reset_refused"],
  updater_unavailable: [HttpStatus.SERVICE_UNAVAILABLE, "updater_unavailable"],
  update_refused: [HttpStatus.CONFLICT, "update_refused"],
  releases_unavailable: [HttpStatus.BAD_GATEWAY, "releases_unavailable"],
};

function updatesAnswer(error: UpdatesError): ApiErrorAnswer {
  const [status, code] = UPDATES_ANSWERS[error.refusal];
  return {
    status,
    body: { error: { code, message: error.message, issues: [] } },
  };
}

function filesAnswer(error: FilesError): ApiErrorAnswer {
  if (error.refusal === "not_found") {
    return notFoundAnswer();
  }
  const [status, code] = FILES_ANSWERS[error.refusal];
  return {
    status,
    body: { error: { code, message: error.message, issues: [] } },
  };
}

function internalErrorAnswer(): ApiErrorAnswer {
  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      error: {
        code: "internal_error",
        message: INTERNAL_ERROR_MESSAGE,
        issues: [],
      },
    },
  };
}

function isClientError(exception: unknown): exception is HttpException {
  return (
    exception instanceof HttpException &&
    exception.getStatus() < FIRST_SERVER_ERROR_STATUS
  );
}

export function toApiErrorAnswer(exception: unknown): ApiErrorAnswer {
  if (exception instanceof InvalidInputError) {
    return invalidInputAnswer(exception);
  }
  if (isFilesError(exception)) {
    return filesAnswer(exception);
  }
  if (isUpdatesError(exception)) {
    return updatesAnswer(exception);
  }
  if (isDictionaryUnavailableError(exception)) {
    return dictionaryUnavailableAnswer();
  }
  if (isCatalogUnavailableError(exception)) {
    return catalogUnavailableAnswer();
  }
  if (!isClientError(exception)) {
    return internalErrorAnswer();
  }
  if (exception.getStatus() === NOT_FOUND_STATUS) {
    return notFoundAnswer();
  }
  return exception.getStatus() === CONFLICT_STATUS
    ? conflictAnswer(exception)
    : refusedRequestAnswer(exception);
}

function describeCatalogFailure(error: CatalogUnavailableError): string {
  return `${error.message} (${error.catalog}, ${error.failure})`;
}

function describeFailure(exception: unknown): string {
  return exception instanceof Error
    ? (exception.stack ?? exception.message)
    : String(exception);
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger("ApiExceptionFilter");

  catch(exception: unknown, host: ArgumentsHost): void {
    const answer = toApiErrorAnswer(exception);
    if (isCatalogUnavailableError(exception)) {
      this.logger.warn(describeCatalogFailure(exception));
    }
    if (answer.status === INTERNAL_ERROR_STATUS) {
      this.logger.error(describeFailure(exception));
    }
    const response = host.switchToHttp().getResponse<JsonResponse>();
    if (isFilesError(exception) && exception.retryAfterSeconds !== null) {
      response.setHeader("Retry-After", String(exception.retryAfterSeconds));
    }
    response.status(answer.status).json(answer.body);
  }
}
