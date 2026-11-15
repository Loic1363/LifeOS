import type { Clock } from "../../application/clock.js";
import { GarminSourceError } from "../../application/garmin/garmin-source.js";
import { type GarminHttp, failureOf, succeeded } from "./garmin-http.js";
import { asObject } from "./json-reader.js";

export const TOKEN_PATH =
  "/personalapitoken-service/personal-api/personal-api-key/token";
export const TOKEN_RENEWAL_MARGIN_MILLISECONDS = 60 * 60 * 1000;

const MILLISECONDS_PER_SECOND = 1000;
const JWT_SEGMENTS = 3;
const TOKEN_REQUEST = "token";

interface AccessToken {
  readonly value: string;
  readonly expiresAt: number;
}

export function tokenExpiry(token: string): number | null {
  const segments = token.split(".");
  if (segments.length !== JWT_SEGMENTS || segments.some((part) => !part)) {
    return null;
  }
  try {
    const claims = asObject(
      JSON.parse(Buffer.from(segments[1] ?? "", "base64url").toString("utf8")),
    );
    const expiry = claims?.["exp"];
    return typeof expiry === "number" && Number.isFinite(expiry)
      ? expiry * MILLISECONDS_PER_SECOND
      : null;
  } catch {
    return null;
  }
}

export class GarminTokenSource {
  private current: AccessToken | null = null;

  constructor(
    private readonly http: GarminHttp,
    private readonly apiKey: string,
    private readonly clock: Clock,
  ) {}

  async accessToken(): Promise<string> {
    const now = this.clock.now().getTime();
    if (
      this.current !== null &&
      this.current.expiresAt - now > TOKEN_RENEWAL_MARGIN_MILLISECONDS
    ) {
      return this.current.value;
    }
    this.current = await this.requestToken();
    return this.current.value;
  }

  forget(): void {
    this.current = null;
  }

  private async requestToken(): Promise<AccessToken> {
    const reply = await this.http.send(
      TOKEN_PATH,
      {
        method: "POST",
        headers: { Authorization: `ApiKey ${this.apiKey}`, Accept: "*/*" },
      },
      TOKEN_REQUEST,
    );
    if (!succeeded(reply)) {
      throw failureOf(reply, TOKEN_REQUEST);
    }
    const value = reply.body.trim();
    const expiresAt = tokenExpiry(value);
    if (expiresAt === null) {
      throw new GarminSourceError(
        "unexpected_response",
        "Garmin answered the token request without a readable token",
      );
    }
    return { value, expiresAt };
  }
}
