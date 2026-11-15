import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { ApiErrorResponse } from "@lifeos/contracts";
import {
  type CatalogUnavailableError,
  isCatalogUnavailableError,
  isDictionaryUnavailableError,
} from "../../application/learning/catalogs.js";
import { InvalidInputError } from "../../application/invalid-input-error.js";
import { formatIssuePath } from "../../domain/validation/issue.js";

interface JsonResponse {
  status(code: number): JsonResponse;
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
    host
      .switchToHttp()
      .getResponse<JsonResponse>()
      .status(answer.status)
      .json(answer.body);
  }
}
