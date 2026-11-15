import type { ZodType } from "@lifeos/contracts";
import type { Response } from "supertest";

export function bodyOf(response: Response): unknown {
  const body: unknown = response.body;
  return body;
}

export function parseBody<T>(response: Response, schema: ZodType<T>): T {
  return schema.parse(bodyOf(response));
}
