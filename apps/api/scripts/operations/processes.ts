import { spawn } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";
import type { Invocation } from "./postgres-client.ts";

interface Finished {
  readonly code: number | null;
  readonly stderr: string;
}

function started(invocation: Invocation) {
  return spawn(invocation.file, [...invocation.args], {
    env: invocation.env,
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true,
  });
}

function finished(child: ReturnType<typeof started>): Promise<Finished> {
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => {
    stderr += chunk;
  });
  return new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ code, stderr });
    });
  });
}

function requireSuccess(invocation: Invocation, outcome: Finished): void {
  if (outcome.code !== 0) {
    const program = invocation.args.find((arg) =>
      ["pg_dump", "psql", "tar"].includes(arg),
    );
    throw new Error(
      `${program ?? invocation.file} failed (exit code ${String(outcome.code)}): ${outcome.stderr.trim()}`,
    );
  }
}

export async function runCapturing(invocation: Invocation): Promise<string> {
  const child = started(invocation);
  child.stdin.end();
  let stdout = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    stdout += chunk;
  });
  const outcome = await finished(child);
  requireSuccess(invocation, outcome);
  return stdout;
}

export async function runIntoGzipFile(
  invocation: Invocation,
  file: string,
): Promise<void> {
  const child = started(invocation);
  child.stdin.end();
  const outcome = finished(child);
  await pipeline(child.stdout, createGzip(), createWriteStream(file));
  requireSuccess(invocation, await outcome);
}

export async function runFromGzipFile(
  invocation: Invocation,
  file: string,
): Promise<void> {
  const child = started(invocation);
  child.stdout.resume();
  const outcome = finished(child);
  await pipeline(createReadStream(file), createGunzip(), child.stdin);
  requireSuccess(invocation, await outcome);
}
