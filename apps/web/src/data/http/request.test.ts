import { dayResponseSchema, streakResponseSchema } from "@lifeos/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dayResponse } from "../../../test/fake-api";
import {
  ApiError,
  ApiUnreachableError,
  ContractMismatchError,
  fieldIssuesOf,
  isValidationError,
} from "./api-error";
import { jsonBody, requestJson } from "./request";

function answerWith(status: number, body: string): ReturnType<typeof vi.fn> {
  const fetchStub = vi.fn(() =>
    Promise.resolve(new Response(body, { status })),
  );
  vi.stubGlobal("fetch", fetchStub);
  return fetchStub;
}

async function failureOf(call: Promise<unknown>): Promise<unknown> {
  try {
    await call;
  } catch (failure) {
    return failure;
  }
  throw new Error("The request was expected to fail");
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requestJson", () => {
  it("asks the API under /api and parses the answer with its schema", async () => {
    const fetchStub = answerWith(
      200,
      JSON.stringify({ current: 3, longest: 9 }),
    );

    await expect(requestJson(streakResponseSchema, "/streak")).resolves.toEqual(
      {
        current: 3,
        longest: 9,
      },
    );
    expect(fetchStub).toHaveBeenCalledOnce();
    expect(fetchStub.mock.calls[0]?.[0]).toBe("/api/streak");
  });

  it("sends a JSON body with PUT", async () => {
    const day = dayResponse("2026-11-10", { weightKg: 82.45 });
    const fetchStub = answerWith(200, JSON.stringify(day));

    await requestJson(
      dayResponseSchema,
      "/days/2026-11-10",
      jsonBody("PUT", { weightKg: 82.45 }),
    );

    const init = fetchStub.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("PUT");
    expect(init.body).toBe('{"weightKg":82.45}');
    expect(init.keepalive).toBe(true);
    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/json",
    );
  });

  it("refuses an answer that does not match its contract", async () => {
    answerWith(200, JSON.stringify({ current: "three", longest: 9 }));

    const failure = await failureOf(
      requestJson(streakResponseSchema, "/streak"),
    );

    expect(failure).toBeInstanceOf(ContractMismatchError);
  });

  it("surfaces a validation error with its field issues", async () => {
    answerWith(
      400,
      JSON.stringify({
        error: {
          code: "validation_failed",
          message: "The request is invalid",
          issues: [
            {
              path: "weightKg",
              message: "Too big: expected number to be <=300",
            },
            { path: "drinks.0.abvPercent", message: "Too small" },
          ],
        },
      }),
    );

    const failure = await failureOf(
      requestJson(dayResponseSchema, "/days/2026-11-10", jsonBody("PUT", {})),
    );

    expect(failure).toBeInstanceOf(ApiError);
    expect(isValidationError(failure)).toBe(true);
    expect(failure).toMatchObject({
      status: 400,
      code: "validation_failed",
      message: "The request is invalid",
    });
    expect(fieldIssuesOf(failure)).toEqual([
      { path: "weightKg", message: "Too big: expected number to be <=300" },
      { path: "drinks.0.abvPercent", message: "Too small" },
    ]);
  });

  it.each([
    [404, "not_found"],
    [500, "internal_error"],
  ])("surfaces a %d answer as a typed error", async (status, code) => {
    answerWith(
      status,
      JSON.stringify({ error: { code, message: "Refused", issues: [] } }),
    );

    const failure = await failureOf(
      requestJson(streakResponseSchema, "/streak"),
    );

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ status, code });
    expect(isValidationError(failure)).toBe(false);
    expect(fieldIssuesOf(failure)).toEqual([]);
  });

  it("reports the API as unreachable when the error body is not the contract", async () => {
    answerWith(502, "Bad gateway");

    const failure = await failureOf(
      requestJson(streakResponseSchema, "/streak"),
    );

    expect(failure).toBeInstanceOf(ApiUnreachableError);
    expect((failure as Error).message).toContain("502");
  });

  it("reports the API as unreachable when the request cannot be sent", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))),
    );

    const failure = await failureOf(
      requestJson(streakResponseSchema, "/streak"),
    );

    expect(failure).toBeInstanceOf(ApiUnreachableError);
    expect((failure as Error).message).toContain("Failed to fetch");
  });
});
