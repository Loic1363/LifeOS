import { describe, expect, it } from "vitest";
import {
  NOT_A_PICTURE_MESSAGE,
  PICTURE_FILE_MAX_BYTES,
  PICTURE_TOO_LARGE_MESSAGE,
  pictureMediaTypeOf,
  validatePictureFile,
} from "./picture-file.js";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 36, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50,
]);
const WAVE = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 36, 0, 0, 0, 0x57, 0x41, 0x56, 0x45,
]);
const GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);

describe("a picture file", () => {
  it("is recognised by its first bytes", () => {
    expect(pictureMediaTypeOf(JPEG)).toBe("image/jpeg");
    expect(pictureMediaTypeOf(PNG)).toBe("image/png");
    expect(pictureMediaTypeOf(WEBP)).toBe("image/webp");
  });

  it("is not another kind of file", () => {
    expect(pictureMediaTypeOf(GIF)).toBeNull();
    expect(pictureMediaTypeOf(WAVE)).toBeNull();
    expect(pictureMediaTypeOf(new Uint8Array(0))).toBeNull();
    expect(
      pictureMediaTypeOf(new TextEncoder().encode("<svg></svg>")),
    ).toBeNull();
  });

  it("is accepted with its media type", () => {
    expect(validatePictureFile(WEBP, ["photo"])).toEqual({
      ok: true,
      value: { mediaType: "image/webp", content: WEBP },
    });
  });

  it("is refused under the given path when it is not a picture", () => {
    expect(validatePictureFile(GIF, ["photo"])).toEqual({
      ok: false,
      issues: [{ path: ["photo"], message: NOT_A_PICTURE_MESSAGE }],
    });
  });

  it("is refused above two megabytes and accepted at two megabytes", () => {
    const heavy = new Uint8Array(PICTURE_FILE_MAX_BYTES + 1);
    heavy.set(PNG);
    const allowed = new Uint8Array(PICTURE_FILE_MAX_BYTES);
    allowed.set(PNG);

    expect(validatePictureFile(heavy, ["cover"])).toEqual({
      ok: false,
      issues: [{ path: ["cover"], message: PICTURE_TOO_LARGE_MESSAGE }],
    });
    expect(validatePictureFile(allowed, ["cover"]).ok).toBe(true);
  });
});
