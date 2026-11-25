import {
  appendFile,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import {
  type Operation,
  OPERATION_ID_PATTERN,
  backupReferenceSchema,
  operationSchema,
} from "@lifeos/contracts";
import { z } from "zod";
import type { StoredOperation } from "../domain/operation-record.ts";
import type {
  HandoverResult,
  OperationDetailRecord,
  OperationStore,
} from "../application/ports.ts";

export const HISTORY_KEPT = 100;
const CURRENT_FILE = "operation.json";
const HANDOVER_FILE = "handover.json";
const HISTORY_FOLDER = "history";
const LOG_FOLDER = "logs";
const LOG_MAX_BYTES = 512 * 1024;

const levelSchema = z.object({
  latest: z.string().nullable(),
  applied: z.number().int().nonnegative(),
});

const storedOperationSchema = z.object({
  operation: operationSchema,
  progress: z.object({
    levelBefore: levelSchema.nullable(),
    plannedRestore: backupReferenceSchema.nullable(),
    replacedDatabase: z.string().nullable(),
    definitionSwapped: z.boolean(),
    servicesStopped: z.boolean(),
    handoverStarted: z.boolean(),
    expectedUpdaterVersion: z.string().nullable(),
  }),
});

const handoverSchema = z.object({
  operationId: z.string(),
  ok: z.boolean(),
  reason: z.string().nullable(),
});

function isMissing(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

async function readJson(file: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as unknown;
  } catch (error) {
    if (isMissing(error)) {
      return null;
    }
    throw error;
  }
}

async function writeAtomically(file: string, content: string): Promise<void> {
  const partial = `${file}.partial`;
  await writeFile(partial, content, { mode: 0o640 });
  await rename(partial, file);
}

function checkedId(id: string): string {
  if (!OPERATION_ID_PATTERN.test(id)) {
    throw new Error(`"${id}" is not an operation identifier`);
  }
  return id;
}

export class FileOperationStore implements OperationStore {
  private readonly folder: string;

  constructor(folder: string) {
    this.folder = folder;
  }

  private async ready(): Promise<void> {
    await mkdir(join(this.folder, HISTORY_FOLDER), { recursive: true });
    await mkdir(join(this.folder, LOG_FOLDER), { recursive: true });
  }

  async current(): Promise<StoredOperation | null> {
    const raw = await readJson(join(this.folder, CURRENT_FILE));
    return raw === null ? null : storedOperationSchema.parse(raw);
  }

  async save(stored: StoredOperation): Promise<void> {
    await this.ready();
    await writeAtomically(
      join(this.folder, CURRENT_FILE),
      `${JSON.stringify(stored, null, 2)}\n`,
    );
  }

  async finish(stored: StoredOperation): Promise<void> {
    await this.ready();
    await writeAtomically(
      join(
        this.folder,
        HISTORY_FOLDER,
        `${checkedId(stored.operation.id)}.json`,
      ),
      `${JSON.stringify(stored.operation, null, 2)}\n`,
    );
    await rm(join(this.folder, CURRENT_FILE), { force: true });
    await this.trim();
  }

  private async historyNames(): Promise<string[]> {
    try {
      return (await readdir(join(this.folder, HISTORY_FOLDER)))
        .filter(
          (name) =>
            name.endsWith(".json") &&
            OPERATION_ID_PATTERN.test(name.slice(0, -5)),
        )
        .sort()
        .reverse();
    } catch (error) {
      if (isMissing(error)) {
        return [];
      }
      throw error;
    }
  }

  private async trim(): Promise<void> {
    for (const name of (await this.historyNames()).slice(HISTORY_KEPT)) {
      const id = name.slice(0, -5);
      await rm(join(this.folder, HISTORY_FOLDER, name), { force: true });
      await rm(join(this.folder, LOG_FOLDER, `${id}.log`), { force: true });
    }
  }

  async history(): Promise<Operation[]> {
    const operations: Operation[] = [];
    for (const name of await this.historyNames()) {
      const parsed = operationSchema.safeParse(
        await readJson(join(this.folder, HISTORY_FOLDER, name)),
      );
      if (parsed.success) {
        operations.push(parsed.data);
      }
    }
    return operations;
  }

  private async log(id: string): Promise<string | null> {
    try {
      return await readFile(
        join(this.folder, LOG_FOLDER, `${checkedId(id)}.log`),
        "utf8",
      );
    } catch (error) {
      if (isMissing(error)) {
        return null;
      }
      throw error;
    }
  }

  async find(id: string): Promise<OperationDetailRecord | null> {
    if (!OPERATION_ID_PATTERN.test(id)) {
      return null;
    }
    const current = await this.current();
    const operation =
      current?.operation.id === id
        ? current.operation
        : operationSchema.safeParse(
            await readJson(join(this.folder, HISTORY_FOLDER, `${id}.json`)),
          ).data;
    if (operation === undefined) {
      return null;
    }
    return { operation, log: await this.log(id) };
  }

  async appendLog(id: string, text: string): Promise<void> {
    await this.ready();
    const existing = (await this.log(id)) ?? "";
    if (existing.length >= LOG_MAX_BYTES) {
      return;
    }
    await appendFile(
      join(this.folder, LOG_FOLDER, `${checkedId(id)}.log`),
      `${text.slice(0, LOG_MAX_BYTES - existing.length)}\n`,
      { mode: 0o640 },
    );
  }

  async handoverResult(): Promise<HandoverResult | null> {
    const raw = await readJson(join(this.folder, HANDOVER_FILE));
    return raw === null ? null : handoverSchema.parse(raw);
  }

  async writeHandoverResult(result: HandoverResult): Promise<void> {
    await this.ready();
    await writeAtomically(
      join(this.folder, HANDOVER_FILE),
      `${JSON.stringify(result)}\n`,
    );
  }

  async clearHandoverResult(): Promise<void> {
    await rm(join(this.folder, HANDOVER_FILE), { force: true });
  }
}
