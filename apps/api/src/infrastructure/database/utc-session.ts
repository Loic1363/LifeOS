export const SESSION_TIME_ZONE = "UTC";
export const UTC_SESSION_OPTION = `-c TimeZone=${SESSION_TIME_ZONE}`;
export const INVALID_DATABASE_ADDRESS =
  "DATABASE_URL is not a valid database address";

const OPTIONS_PARAMETER = "options";
const ENCODED_SPACE = "%20";

export function parseDatabaseUrl(databaseUrl: string): URL {
  const url = URL.parse(databaseUrl);
  if (url === null) {
    throw new Error(INVALID_DATABASE_ADDRESS);
  }
  return url;
}

export function withUtcSession(databaseUrl: string): string {
  const url = parseDatabaseUrl(databaseUrl);
  const present = url.searchParams.get(OPTIONS_PARAMETER)?.trim() ?? "";
  if (present.endsWith(UTC_SESSION_OPTION)) {
    return databaseUrl;
  }
  url.searchParams.set(
    OPTIONS_PARAMETER,
    present === "" ? UTC_SESSION_OPTION : `${present} ${UTC_SESSION_OPTION}`,
  );
  url.search = url.search.replaceAll("+", ENCODED_SPACE);
  return url.toString();
}
