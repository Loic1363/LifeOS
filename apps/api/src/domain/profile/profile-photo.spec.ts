import { describe, expect, it } from "vitest";
import {
  NOT_A_PICTURE_MESSAGE,
  PICTURE_TOO_LARGE_MESSAGE,
} from "../pictures/picture-file.js";
import {
  PROFILE_PHOTO_MAX_BYTES,
  validateProfilePhoto,
} from "./profile-photo.js";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70]);
const GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);

describe("a profile photo", () => {
  it("is accepted with the media type its bytes show", () => {
    expect(validateProfilePhoto(JPEG)).toEqual({
      ok: true,
      value: { mediaType: "image/jpeg", content: JPEG },
    });
  });

  it("is refused when it is not a JPEG, PNG or WebP image", () => {
    expect(validateProfilePhoto(GIF)).toEqual({
      ok: false,
      issues: [{ path: ["photo"], message: NOT_A_PICTURE_MESSAGE }],
    });
  });

  it("is refused above two megabytes", () => {
    const heavy = new Uint8Array(PROFILE_PHOTO_MAX_BYTES + 1);
    heavy.set(JPEG);

    expect(validateProfilePhoto(heavy)).toEqual({
      ok: false,
      issues: [{ path: ["photo"], message: PICTURE_TOO_LARGE_MESSAGE }],
    });
  });
});
