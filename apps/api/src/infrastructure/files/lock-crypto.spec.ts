import { describe, expect, it } from "vitest";
import {
  CryptoRandomIds,
  RandomSessionTokens,
} from "./random-session-tokens.js";
import {
  SCRYPT_COST,
  SCRYPT_KEY_BYTES,
  SCRYPT_SALT_BYTES,
  ScryptPasswordHasher,
} from "./scrypt-password-hasher.js";

const FAST = { N: 1024, r: 8, p: 1 };

describe("ScryptPasswordHasher", () => {
  it("hashes with N=32768, r=8, p=1, a 16-byte salt and a 64-byte key", async () => {
    const hash = await new ScryptPasswordHasher().hash("correct horse");
    const [scheme, N, r, p, salt = "", key = ""] = hash.split("$");

    expect(SCRYPT_COST).toEqual({ N: 32_768, r: 8, p: 1 });
    expect([scheme, N, r, p]).toEqual(["scrypt", "32768", "8", "1"]);
    expect(Buffer.from(salt, "base64")).toHaveLength(SCRYPT_SALT_BYTES);
    expect(Buffer.from(key, "base64")).toHaveLength(SCRYPT_KEY_BYTES);
    expect(hash).not.toContain("correct horse");
  });

  it("verifies the password it hashed and no other", async () => {
    const hasher = new ScryptPasswordHasher(FAST);
    const hash = await hasher.hash("correct horse");

    expect(await hasher.verify("correct horse", hash)).toBe(true);
    expect(await hasher.verify("correct horse ", hash)).toBe(false);
    expect(await hasher.verify("Correct horse", hash)).toBe(false);
    expect(await hasher.verify("", hash)).toBe(false);
  });

  it("salts each hash, so the same password never gives the same text", async () => {
    const hasher = new ScryptPasswordHasher(FAST);

    expect(await hasher.hash("correct horse")).not.toBe(
      await hasher.hash("correct horse"),
    );
  });

  it("verifies a hash made with another cost, which it reads from the hash", async () => {
    const hash = await new ScryptPasswordHasher(FAST).hash("correct horse");

    expect(await new ScryptPasswordHasher().verify("correct horse", hash)).toBe(
      true,
    );
  });

  it.each([
    "",
    "correct horse",
    "scrypt$1024$8$1$c2FsdA==",
    "bcrypt$1024$8$1$c2FsdA==$a2V5",
    "scrypt$1000$8$1$c2FsdA==$a2V5",
    "scrypt$1024$0$1$c2FsdA==$a2V5",
    "scrypt$4294967296$8$1$c2FsdA==$a2V5",
    "scrypt$1024$8$1$c2FsdA==$",
  ])("refuses the stored text %j", async (stored) => {
    expect(
      await new ScryptPasswordHasher(FAST).verify("anything", stored),
    ).toBe(false);
  });
});

describe("RandomSessionTokens", () => {
  const tokens = new RandomSessionTokens();

  it("issues 32 random bytes as text that fits a cookie", () => {
    const token = tokens.issue();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(token, "base64url")).toHaveLength(32);
    expect(tokens.issue()).not.toBe(token);
  });

  it("stores a token as its SHA-256", () => {
    expect(tokens.digest("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("CryptoRandomIds", () => {
  it("gives twelve hexadecimal characters, never the same", () => {
    const ids = new CryptoRandomIds();

    expect(ids.next()).toMatch(/^[0-9a-f]{12}$/);
    expect(ids.next()).not.toBe(ids.next());
  });
});
