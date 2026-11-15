import { apiErrorResponseSchema, type ZodType } from "@lifeos/contracts";
import {
  ApiError,
  ApiUnreachableError,
  ContractMismatchError,
} from "./api-error";

export const API_BASE_PATH = "/api";

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    return await fetch(`${API_BASE_PATH}${path}`, { ...init, headers });
  } catch (failure) {
    throw new ApiUnreachableError(
      path,
      failure instanceof Error ? failure.message : String(failure),
    );
  }
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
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

function refusal(path: string, response: Response, body: unknown): Error {
  const parsed = apiErrorResponseSchema.safeParse(body);
  if (!parsed.success) {
    return new ApiUnreachableError(
      path,
      `status ${String(response.status)} without an error body`,
    );
  }
  const { code, message, issues } = parsed.data.error;
  return new ApiError(response.status, code, message, issues);
}

export async function requestJson<T>(
  schema: ZodType<T>,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await send(path, init);
  const body = await readJson(response);
  if (!response.ok) {
    throw refusal(path, response, body);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ContractMismatchError(path, parsed.error.message);
  }
  return parsed.data;
}

export async function requestNothing(
  path: string,
  init: RequestInit,
): Promise<void> {
  const response = await send(path, init);
  if (!response.ok) {
    throw refusal(path, response, await readJson(response));
  }
}

export const DELETE_REQUEST: RequestInit = {
  method: "DELETE",
  keepalive: true,
};

export function jsonBody(method: "PUT" | "POST", body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  };
}
