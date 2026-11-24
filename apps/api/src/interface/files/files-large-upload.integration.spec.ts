import { readdirSync, statSync } from "node:fs";
import { statfs } from "node:fs/promises";
import { type IncomingMessage, request } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { filesEntrySchema } from "@lifeos/contracts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type FilesTestApi,
  startFilesTestApi,
  unlocked,
} from "../../../test/files-test-api.js";

const MEBIBYTE = 1024 ** 2;
const UPLOAD_BYTES = 1126 * MEBIBYTE;
const MEMORY_GROWTH_LIMIT = 256 * MEBIBYTE;
const SAMPLE_EVERY_MS = 50;
const UPLOAD_TIMEOUT_MS = 600_000;

let files: FilesTestApi;
let cookie: string;
let port: number;

beforeAll(async () => {
  files = await startFilesTestApi();
  cookie = await unlocked(files);
  await files.api.app.listen(0, "127.0.0.1");
  port = (files.api.server.address() as AddressInfo).port;
});

afterAll(async () => {
  await files.close();
});

function memoryInUse(): number {
  const { heapUsed, arrayBuffers } = process.memoryUsage();
  return heapUsed + arrayBuffers;
}

async function bodyOf(response: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of response) {
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
}

async function uploadGenerated(
  name: string,
  bytes: number,
): Promise<IncomingMessage> {
  const sent = request({
    host: "127.0.0.1",
    port,
    method: "PUT",
    path: `/api/files/content?name=${name}`,
    headers: {
      Cookie: cookie,
      "Content-Type": "application/octet-stream",
      "Content-Length": String(bytes),
    },
  });
  let settled = false;
  const isSettled = (): boolean => settled;
  const answered = new Promise<IncomingMessage>((resolve, reject) => {
    let failure: Error | null = null;
    sent.on("response", resolve);
    sent.on("error", (error: Error) => {
      failure = error;
    });
    sent.on("close", () => {
      if (failure !== null) {
        reject(failure);
      }
    });
  });
  const stopped = answered.then(
    () => undefined,
    () => undefined,
  );
  void stopped.then(() => {
    settled = true;
  });
  const block = Buffer.alloc(MEBIBYTE, 7);
  for (
    let written = 0;
    written < bytes && !isSettled();
    written += block.length
  ) {
    const size = Math.min(block.length, bytes - written);
    if (!sent.write(size === block.length ? block : block.subarray(0, size))) {
      await Promise.race([
        new Promise((resolve) => sent.once("drain", resolve)),
        stopped,
      ]);
    }
  }
  sent.end();
  return answered;
}

describe("an upload of more than 1 GB", () => {
  it(
    "is streamed to the drive without being held in memory",
    async () => {
      const drive = await statfs(files.root);
      const freeBefore = drive.bavail * drive.bsize;
      expect(freeBefore).toBeGreaterThan(2 * UPLOAD_BYTES);
      const before = memoryInUse();
      let peak = before;
      const sampling = setInterval(() => {
        peak = Math.max(peak, memoryInUse());
      }, SAMPLE_EVERY_MS);
      const started = Date.now();

      const response = await uploadGenerated("large.bin", UPLOAD_BYTES);
      clearInterval(sampling);
      const body = await bodyOf(response);
      const parsed = filesEntrySchema.safeParse(body);
      if (!parsed.success) {
        const after = await statfs(files.root);
        throw new Error(
          [
            `The upload was answered ${String(response.statusCode)} ${JSON.stringify(body)}`,
            `after ${String(Date.now() - started)} ms, in ${files.root}`,
            `free space ${String(Math.round(freeBefore / MEBIBYTE))} MiB before, ${String(Math.round((after.bavail * after.bsize) / MEBIBYTE))} MiB after`,
            `memory in use grew by at most ${String(Math.round((peak - before) / MEBIBYTE))} MiB`,
          ].join(", "),
        );
      }
      const entry = parsed.data;
      console.log(
        `1.1 GB upload: ${String(Date.now() - started)} ms, memory in use grew by at most ${String(Math.round((peak - before) / MEBIBYTE))} MiB`,
      );

      expect(response.statusCode).toBe(201);
      expect(UPLOAD_BYTES).toBeGreaterThan(1024 ** 3);
      expect(entry).toMatchObject({ path: "large.bin", size: UPLOAD_BYTES });
      expect(statSync(join(files.root, "large.bin")).size).toBe(UPLOAD_BYTES);
      expect(peak - before).toBeLessThan(MEMORY_GROWTH_LIMIT);
    },
    UPLOAD_TIMEOUT_MS,
  );

  it("leaves no part behind", () => {
    expect(readdirSync(join(files.root, ".lifeos-trash", "uploads"))).toEqual(
      [],
    );
    expect(readdirSync(files.root).toSorted()).toEqual([
      ".lifeos-trash",
      "large.bin",
    ]);
  });
});
