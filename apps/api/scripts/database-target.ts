export interface DatabaseTarget {
  readonly host: string;
  readonly database: string;
}

export type Print = (line: string) => void;

const DEFAULT_POSTGRES_PORT = "5432";
const PRISMA_COMMAND_WITHOUT_DATABASE = "generate";

function parsedAddress(databaseUrl: string): URL {
  try {
    return new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL is not a valid database address");
  }
}

export function databaseTargetOf(databaseUrl: string): DatabaseTarget {
  const url = parsedAddress(databaseUrl);
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (url.hostname === "" || database === "") {
    throw new Error("DATABASE_URL must name a host and a database");
  }
  const port = url.port === "" ? DEFAULT_POSTGRES_PORT : url.port;
  return { host: `${url.hostname}:${port}`, database };
}

export function databaseTargetLine(databaseUrl: string): string {
  const { host, database } = databaseTargetOf(databaseUrl);
  return `Database target: host ${host}, database ${database}`;
}

const toStandardOutput: Print = (line) => {
  console.log(line);
};

export function announceDatabaseTarget(
  databaseUrl: string,
  print: Print = toStandardOutput,
): void {
  print(databaseTargetLine(databaseUrl));
}

export function prismaCommandReachesDatabase(
  prismaArguments: readonly string[],
): boolean {
  return prismaArguments[0] !== PRISMA_COMMAND_WITHOUT_DATABASE;
}

export function announcePrismaTarget(
  databaseUrl: string,
  prismaArguments: readonly string[],
  print: Print = toStandardOutput,
): void {
  if (prismaCommandReachesDatabase(prismaArguments)) {
    announceDatabaseTarget(databaseUrl, print);
  }
}
