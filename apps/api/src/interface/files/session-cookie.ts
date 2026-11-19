import { API_PREFIX } from "../api-prefix.js";

export const SESSION_COOKIE_NAME = "lifeos_files_session";
export const SESSION_COOKIE_ATTRIBUTES = `Path=/${API_PREFIX}; HttpOnly; SameSite=Strict`;

const PAIR_SEPARATOR = ";";
const VALUE_SEPARATOR = "=";

export function sessionTokenOf(
  cookieHeader: string | undefined,
): string | null {
  for (const pair of (cookieHeader ?? "").split(PAIR_SEPARATOR)) {
    const separator = pair.indexOf(VALUE_SEPARATOR);
    if (
      separator !== -1 &&
      pair.slice(0, separator).trim() === SESSION_COOKIE_NAME
    ) {
      const value = pair.slice(separator + 1).trim();
      return value === "" ? null : value;
    }
  }
  return null;
}

export function sessionCookie(token: string): string {
  return `${SESSION_COOKIE_NAME}=${token}; ${SESSION_COOKIE_ATTRIBUTES}`;
}

export function endedSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; ${SESSION_COOKIE_ATTRIBUTES}; Max-Age=0`;
}
