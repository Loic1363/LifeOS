import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { setTimeout as pause } from "node:timers/promises";
import type { PreviewSettings } from "./preview-environment.ts";
import { busyPortsMessage, portsInUse } from "./preview-ports.ts";
import {
  type ServiceCommand,
  type ServiceName,
  apiHealthUrl,
  serviceCommands,
  webUrl,
} from "./preview-services.ts";

type Environment = Readonly<Record<string, string | undefined>>;

export const STARTUP_WAIT_MS = 180_000;
export const CTRL_C = "\u0003";

const POLL_PAUSE_MS = 500;
const REQUEST_TIMEOUT_MS = 2000;

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

export function lineRelay(
  prefix: string,
  write: (line: string) => void,
): { readonly push: (chunk: string) => void; readonly flush: () => void } {
  let pending = "";
  return {
    push(chunk) {
      const lines = `${pending}${chunk}`.split(/\r?\n/);
      pending = lines.pop() ?? "";
      for (const line of lines) {
        write(`${prefix}${line}`);
      }
    },
    flush() {
      if (pending !== "") {
        write(`${prefix}${pending}`);
        pending = "";
      }
    },
  };
}

export async function answersWithin(
  url: string,
  waitMs: number,
  fetcher: Fetcher = fetch,
  stillWorth: () => boolean = () => true,
): Promise<boolean> {
  const deadline = Date.now() + waitMs;
  while (Date.now() < deadline && stillWorth()) {
    try {
      const response = await fetcher(url, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.ok) {
        return true;
      }
    } catch {
      await pause(POLL_PAUSE_MS);
      continue;
    }
    await pause(POLL_PAUSE_MS);
  }
  return false;
}

export const STARTED_AT_VARIABLE = "LIFEOS_PREVIEW_STARTED_AT";

export function readyMessage(
  url: string,
  startedAtText: string | undefined,
  nowMs: number,
): string {
  const startedAt = Number(startedAtText);
  if (startedAtText === undefined || !Number.isFinite(startedAt)) {
    return `LifeOS preview is open on ${url}`;
  }
  const seconds = Math.max(0, (nowMs - startedAt) / 1000);
  return `LifeOS preview is open on ${url} (ready ${seconds.toFixed(1)} s after the start)`;
}

export function holdsCtrlC(chunk: string | Buffer): boolean {
  return chunk.toString().includes(CTRL_C);
}

function stopTree(child: ChildProcess): void {
  if (child.pid === undefined || child.exitCode !== null) {
    return;
  }
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }
  child.kill("SIGTERM");
}

function openInBrowser(url: string): void {
  const opener =
    process.platform === "win32"
      ? spawn("explorer.exe", [url], { detached: true, stdio: "ignore" })
      : spawn("xdg-open", [url], { detached: true, stdio: "ignore" });
  opener.on("error", () => {
    console.log(`Open ${url} in your browser.`);
  });
  opener.unref();
}

function started(command: ServiceCommand): ChildProcess {
  const child = spawn(process.execPath, [command.script, ...command.args], {
    cwd: command.directory,
    env: command.environment,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  const prefix = `[${command.name}] `;
  for (const stream of [child.stdout, child.stderr]) {
    const relay = lineRelay(prefix, (line) => {
      console.log(line);
    });
    stream.setEncoding("utf8");
    stream.on("data", (chunk: string) => {
      relay.push(chunk);
    });
    stream.on("end", () => {
      relay.flush();
    });
  }
  return child;
}

function waitForStopRequest(onStop: () => void): () => void {
  const input = process.stdin;
  const onData = (chunk: string | Buffer): void => {
    if (holdsCtrlC(chunk)) {
      onStop();
    }
  };
  const signals: NodeJS.Signals[] = ["SIGINT", "SIGTERM", "SIGBREAK"];
  if (input.isTTY) {
    input.setRawMode(true);
  }
  input.on("data", onData);
  input.resume();
  for (const signal of signals) {
    process.on(signal, onStop);
  }
  return () => {
    input.off("data", onData);
    if (input.isTTY) {
      input.setRawMode(false);
    }
    input.pause();
    for (const signal of signals) {
      process.off(signal, onStop);
    }
  };
}

export async function runPreview(
  repositoryRoot: string,
  settings: PreviewSettings,
  base: Environment,
): Promise<number> {
  const names = new Map([
    [settings.webPort, "web app"],
    [settings.apiPort, "API"],
  ]);
  const busy = await portsInUse([settings.webPort, settings.apiPort]);
  if (busy.length > 0) {
    console.error(busyPortsMessage(busy, names));
    return 1;
  }

  const children = new Map<ServiceName, ChildProcess>();
  const state = { stopping: false };
  const outcome: { failure: string | null } = { failure: null };
  let release = (): void => undefined;
  const ended = new Promise<void>((resolve) => {
    const stop = (): void => {
      if (state.stopping) {
        return;
      }
      state.stopping = true;
      for (const child of children.values()) {
        stopTree(child);
      }
      resolve();
    };
    release = waitForStopRequest(stop);
    for (const command of serviceCommands(repositoryRoot, settings, base)) {
      const child = started(command);
      children.set(command.name, child);
      child.on("exit", (code) => {
        if (!state.stopping) {
          outcome.failure = `The ${command.name === "api" ? "API" : "web app"} stopped by itself (exit code ${String(code)}). Read the lines above it for the reason.`;
          stop();
        }
      });
      child.on("error", (error) => {
        outcome.failure = `The ${command.name === "api" ? "API" : "web app"} could not start: ${error.message}`;
        stop();
      });
    }
  });

  void (async () => {
    const stillWorth = (): boolean => !state.stopping;
    const apiReady = await answersWithin(
      apiHealthUrl(settings),
      STARTUP_WAIT_MS,
      fetch,
      stillWorth,
    );
    const webReady =
      apiReady &&
      (await answersWithin(
        webUrl(settings),
        STARTUP_WAIT_MS,
        fetch,
        stillWorth,
      ));
    if (state.stopping) {
      return;
    }
    if (!apiReady || !webReady) {
      console.error(
        `The ${apiReady ? "web app" : "API"} did not answer within ${String(STARTUP_WAIT_MS / 1000)} seconds: read the lines above for the reason. Press Ctrl+C to stop.`,
      );
      return;
    }
    openInBrowser(webUrl(settings));
    console.log("");
    console.log(
      readyMessage(webUrl(settings), base[STARTED_AT_VARIABLE], Date.now()),
    );
    console.log(
      "Press Ctrl+C to stop the API and the web app. The database keeps running.",
    );
    console.log("");
  })();

  await ended;
  release();
  await Promise.all(
    [...children.values()].map(
      (child) =>
        new Promise<void>((resolve) => {
          if (child.exitCode !== null || child.signalCode !== null) {
            resolve();
            return;
          }
          child.once("exit", () => {
            resolve();
          });
        }),
    ),
  );
  if (outcome.failure !== null) {
    console.error(outcome.failure);
    return 1;
  }
  console.log("Stopped the API and the web app. The database keeps running.");
  return 0;
}
