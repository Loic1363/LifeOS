import type {
  PasswordHasher,
  SessionTokens,
} from "../src/application/files/files-lock-ports.js";

const HASH_PREFIX = "hash-of-";
const DIGEST_PREFIX = "digest-of-";

function reversed(text: string): string {
  return Array.from(text).reverse().join("");
}

export class FakePasswordHasher implements PasswordHasher {
  hash(password: string): Promise<string> {
    return Promise.resolve(`${HASH_PREFIX}${reversed(password)}`);
  }

  verify(password: string, passwordHash: string): Promise<boolean> {
    return Promise.resolve(
      passwordHash === `${HASH_PREFIX}${reversed(password)}`,
    );
  }
}

export class FakeSessionTokens implements SessionTokens {
  private issued = 0;

  issue(): string {
    this.issued += 1;
    return `token-${String(this.issued)}`;
  }

  digest(token: string): string {
    return `${DIGEST_PREFIX}${token}`;
  }
}
