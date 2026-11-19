import { createHash, randomBytes } from "node:crypto";
import type {
  RandomIds,
  SessionTokens,
} from "../../application/files/files-lock-ports.js";

export const SESSION_TOKEN_BYTES = 32;
export const RANDOM_ID_BYTES = 6;

export class RandomSessionTokens implements SessionTokens {
  issue(): string {
    return randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
  }

  digest(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }
}

export class CryptoRandomIds implements RandomIds {
  next(): string {
    return randomBytes(RANDOM_ID_BYTES).toString("hex");
  }
}
