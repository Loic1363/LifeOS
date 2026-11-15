import type { ApiErrorCode, ApiErrorIssue } from "@lifeos/contracts";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly issues: readonly ApiErrorIssue[];

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    issues: readonly ApiErrorIssue[],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

export class ApiUnreachableError extends Error {
  constructor(path: string, reason: string) {
    super(`The API did not answer ${path}: ${reason}`);
    this.name = "ApiUnreachableError";
  }
}

export class ContractMismatchError extends Error {
  constructor(path: string, reason: string) {
    super(`The answer of ${path} does not match its contract: ${reason}`);
    this.name = "ContractMismatchError";
  }
}

export function isValidationError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.code === "validation_failed";
}

export function fieldIssuesOf(error: unknown): readonly ApiErrorIssue[] {
  return isValidationError(error) ? error.issues : [];
}
