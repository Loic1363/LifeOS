import { describe, expect, it } from "vitest";
import {
  COVER_FILE_MAX_BYTES,
  COVER_TOO_LARGE_MESSAGE,
  NOT_AN_IMAGE_MESSAGE,
  coverMediaTypeOf,
  validateCoverFile,
} from "./cover-file.js";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 36, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50,
]);
const WAVE = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 36, 0, 0, 0, 0x57, 0x41, 0x56, 0x45,
]);
const GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);

describe("a cover file", () => {
  it("is recognised by its first bytes, whatever its declared type", () => {
    expect(coverMediaTypeOf(JPEG)).toBe("image/jpeg");
    expect(coverMediaTypeOf(PNG)).toBe("image/png");
    expect(coverMediaTypeOf(WEBP)).toBe("image/webp");
  });

  it("is not another kind of file", () => {
    expect(coverMediaTypeOf(GIF)).toBeNull();
    expect(coverMediaTypeOf(WAVE)).toBeNull();
    expect(coverMediaTypeOf(new Uint8Array(0))).toBeNull();
    expect(
      coverMediaTypeOf(new TextEncoder().encode("<svg></svg>")),
    ).toBeNull();
  });

  it("is accepted with its media type", () => {
    expect(validateCoverFile(PNG)).toEqual({
      ok: true,
      value: { mediaType: "image/png", content: PNG },
    });
  });

  it("is refused when it is not an image or weighs more than two megabytes", () => {
    const heavy = new Uint8Array(COVER_FILE_MAX_BYTES + 1);
    heavy.set(JPEG);
    const allowed = new Uint8Array(COVER_FILE_MAX_BYTES);
    allowed.set(JPEG);

    expect(validateCoverFile(GIF)).toEqual({
      ok: false,
      issues: [{ path: ["cover"], message: NOT_AN_IMAGE_MESSAGE }],
    });
    expect(validateCoverFile(heavy)).toEqual({
      ok: false,
      issues: [{ path: ["cover"], message: COVER_TOO_LARGE_MESSAGE }],
    });
    expect(validateCoverFile(allowed).ok).toBe(true);
  });
});
