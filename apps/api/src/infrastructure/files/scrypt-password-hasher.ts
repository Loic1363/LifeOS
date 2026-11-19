import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { PasswordHasher } from "../../application/files/files-lock-ports.js";

export interface ScryptCost {
  readonly N: number;
  readonly r: number;
  readonly p: number;
}

export const SCRYPT_SCHEME = "scrypt";
export const SCRYPT_COST: ScryptCost = { N: 32_768, r: 8, p: 1 };
export const SCRYPT_SALT_BYTES = 16;
export const SCRYPT_KEY_BYTES = 64;

const FIELD_SEPARATOR = "$";
const FIELD_COUNT = 6;
const MEMORY_PER_BLOCK = 128;
const MEMORY_HEADROOM = 2;
const HIGHEST_COST: ScryptCost = { N: 1_048_576, r: 32, p: 16 };

function derive(
  password: string,
  salt: Buffer,
  cost: ScryptCost,
  keyBytes: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password.normalize("NFKC"),
      salt,
      keyBytes,
      {
        N: cost.N,
        r: cost.r,
        p: cost.p,
        maxmem: MEMORY_PER_BLOCK * cost.N * cost.r * MEMORY_HEADROOM,
      },
      (error, key) => {
        if (error === null) {
          resolve(key);
        } else {
          reject(error);
        }
      },
    );
  });
}

function isPowerOfTwo(value: number): boolean {
  return Number.isInteger(value) && value > 1 && (value & (value - 1)) === 0;
}

function isUsableCost(cost: ScryptCost): boolean {
  return (
    isPowerOfTwo(cost.N) &&
    cost.N <= HIGHEST_COST.N &&
    Number.isInteger(cost.r) &&
    cost.r >= 1 &&
    cost.r <= HIGHEST_COST.r &&
    Number.isInteger(cost.p) &&
    cost.p >= 1 &&
    cost.p <= HIGHEST_COST.p
  );
}

export class ScryptPasswordHasher implements PasswordHasher {
  private readonly cost: ScryptCost;

  constructor(cost: ScryptCost = SCRYPT_COST) {
    this.cost = cost;
  }

  async hash(password: string): Promise<string> {
    const salt = randomBytes(SCRYPT_SALT_BYTES);
    const key = await derive(password, salt, this.cost, SCRYPT_KEY_BYTES);
    return [
      SCRYPT_SCHEME,
      String(this.cost.N),
      String(this.cost.r),
      String(this.cost.p),
      salt.toString("base64"),
      key.toString("base64"),
    ].join(FIELD_SEPARATOR);
  }

  async verify(password: string, passwordHash: string): Promise<boolean> {
    const fields = passwordHash.split(FIELD_SEPARATOR);
    const [scheme, N, r, p, salt = "", key = ""] = fields;
    const cost = { N: Number(N), r: Number(r), p: Number(p) };
    const expected = Buffer.from(key, "base64");
    if (
      fields.length !== FIELD_COUNT ||
      scheme !== SCRYPT_SCHEME ||
      !isUsableCost(cost) ||
      expected.length === 0
    ) {
      return false;
    }
    const derived = await derive(
      password,
      Buffer.from(salt, "base64"),
      cost,
      expected.length,
    );
    return timingSafeEqual(derived, expected);
  }
}
