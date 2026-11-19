import { isFilesError } from "../src/application/files/files-error.js";
import { isInvalidInputError } from "../src/application/invalid-input-error.js";

export async function refusalOf(work: Promise<unknown>): Promise<string> {
  try {
    await work;
    return "accepted";
  } catch (error) {
    if (isFilesError(error)) {
      return error.refusal;
    }
    if (isInvalidInputError(error)) {
      return `invalid ${error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ")}`;
    }
    return `another error: ${String(error)}`;
  }
}
