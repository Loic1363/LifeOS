import { type Issue, issue } from "../domain/validation/issue.js";

export class InvalidInputError extends Error {
  readonly issues: readonly Issue[];

  constructor(issues: readonly Issue[]) {
    super("The request is invalid");
    this.name = "InvalidInputError";
    this.issues = issues;
  }
}

export function invalidInput(
  path: readonly string[],
  message: string,
): InvalidInputError {
  return new InvalidInputError([issue(path, message)]);
}

export function isInvalidInputError(
  error: unknown,
): error is InvalidInputError {
  return error instanceof InvalidInputError;
}
