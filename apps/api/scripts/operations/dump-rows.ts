import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";

export type RowCounts = ReadonlyMap<string, number>;

const COPY_START = /^COPY (\S+) (?:\(.*\) )?FROM stdin;$/;
const COPY_END = "\\.";
const SCHEMA_PREFIX = "public.";

function tableNameOf(qualified: string): string {
  const name = qualified.startsWith(SCHEMA_PREFIX)
    ? qualified.slice(SCHEMA_PREFIX.length)
    : qualified;
  return name.startsWith('"') && name.endsWith('"')
    ? name.slice(1, -1).replaceAll('""', '"')
    : name;
}

export class DumpRowCounter {
  readonly counts = new Map<string, number>();
  private table: string | null = null;

  read(line: string): void {
    if (this.table === null) {
      const start = COPY_START.exec(line);
      if (start?.[1] !== undefined) {
        this.table = tableNameOf(start[1]);
        this.counts.set(this.table, 0);
      }
      return;
    }
    if (line === COPY_END) {
      this.table = null;
      return;
    }
    this.counts.set(this.table, (this.counts.get(this.table) ?? 0) + 1);
  }
}

export function rowCountsOfDumpLines(lines: Iterable<string>): RowCounts {
  const counter = new DumpRowCounter();
  for (const line of lines) {
    counter.read(line);
  }
  return counter.counts;
}

export async function rowCountsOfDumpFile(file: string): Promise<RowCounts> {
  const counter = new DumpRowCounter();
  const lines = createInterface({
    input: createReadStream(file).pipe(createGunzip()),
    crlfDelay: Infinity,
  });
  for await (const line of lines) {
    counter.read(line);
  }
  return counter.counts;
}

export interface CountDifference {
  readonly table: string;
  readonly inDump: number | null;
  readonly inDatabase: number | null;
}

export function differencesBetween(
  dump: RowCounts,
  database: RowCounts,
): CountDifference[] {
  const tables = [...new Set([...dump.keys(), ...database.keys()])].sort();
  return tables
    .map((table) => ({
      table,
      inDump: dump.get(table) ?? null,
      inDatabase: database.get(table) ?? null,
    }))
    .filter((row) => row.inDump !== row.inDatabase);
}
