import type { PipeTransform } from "@nestjs/common";
import type { ZodType } from "@lifeos/contracts";
import { InvalidInputError } from "../../application/invalid-input-error.js";
import { issue } from "../../domain/validation/issue.js";

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      throw new InvalidInputError(
        parsed.error.issues.map((zodIssue) =>
          issue(zodIssue.path.map(String), zodIssue.message),
        ),
      );
    }
    return parsed.data;
  }
}
