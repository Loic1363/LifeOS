import {
  API_ERROR_CODES,
  FAILURE_CODES,
  PLAN_REFUSALS,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { messagesOf } from "../src/language";

const NOT_WRITTEN_YET = "a reason in English";

describe("the codes of the API in French", () => {
  const { common, updates } = messagesOf("fr");

  it.each(API_ERROR_CODES)("has a text for the error %s", (code) => {
    const text = common.apiError(code, NOT_WRITTEN_YET);

    expect(text).not.toContain(NOT_WRITTEN_YET);
    if (code !== "internal_error") {
      expect(text).not.toBe(common.apiError("an unknown code", ""));
    }
  });

  it.each(FAILURE_CODES)("has a text for the failed operation %s", (code) => {
    const text = updates.failureReason(code, NOT_WRITTEN_YET);

    expect(text).not.toContain(NOT_WRITTEN_YET);
    expect(text).not.toBe(
      updates.failureReason("an unknown code", NOT_WRITTEN_YET),
    );
  });

  it.each(PLAN_REFUSALS)("has a text for the refusal %s", (code) => {
    const text = updates.planRefusal(code, NOT_WRITTEN_YET);

    expect(text).not.toContain(NOT_WRITTEN_YET);
    expect(text).not.toBe(
      updates.planRefusal("an unknown code", NOT_WRITTEN_YET),
    );
  });
});
