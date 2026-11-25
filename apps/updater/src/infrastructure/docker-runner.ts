import { execFile, spawn } from "node:child_process";
import {
  type DockerArguments,
  type DockerScope,
  dockerCommandRefusal,
} from "../domain/docker-commands.ts";

export const MAX_OUTPUT_BYTES = 32 * 1024 * 1024;

export interface DockerOutput {
  readonly stdout: string;
  readonly stderr: string;
}

export interface DockerRunOptions {
  readonly timeoutMs: number;
  readonly signal?: AbortSignal;
}

export class DockerCommandRefused extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DockerCommandRefused";
  }
}

export class DockerCommandFailed extends Error {
  readonly stdout: string;
  readonly stderr: string;

  constructor(command: string, detail: string, output: DockerOutput) {
    super(`docker ${command} failed: ${detail}`);
    this.name = "DockerCommandFailed";
    this.stdout = output.stdout;
    this.stderr = output.stderr;
  }
}

const KEPT_VARIABLES = ["PATH", "DOCKER_CONFIG", "DOCKER_HOST", "TZ"] as const;

export function childEnvironment(
  environment: Readonly<Record<string, string | undefined>>,
): Record<string, string> {
  const kept: Record<string, string> = { HOME: "/tmp" };
  for (const name of KEPT_VARIABLES) {
    const value = environment[name];
    if (value !== undefined && value !== "") {
      kept[name] = value;
    }
  }
  return kept;
}

export interface DockerProcess {
  run(args: DockerArguments, options: DockerRunOptions): Promise<DockerOutput>;
  pipeToFolder(
    args: DockerArguments,
    folder: string,
    options: DockerRunOptions,
  ): Promise<void>;
}

const COMPOSE_PREFIX_LENGTH = 13;

function commandText(args: DockerArguments): string {
  return args[0] === "compose"
    ? `compose ${args[COMPOSE_PREFIX_LENGTH] ?? ""}`.trim()
    : (args[0] ?? "");
}

export class DockerCli implements DockerProcess {
  private readonly scope: DockerScope;
  private readonly environment: Record<string, string>;

  constructor(
    scope: DockerScope,
    environment: Readonly<Record<string, string | undefined>>,
  ) {
    this.scope = scope;
    this.environment = childEnvironment(environment);
  }

  private refusal(args: DockerArguments): DockerCommandRefused | null {
    const refusal = dockerCommandRefusal(args, this.scope);
    return refusal === null ? null : new DockerCommandRefused(refusal);
  }

  run(args: DockerArguments, options: DockerRunOptions): Promise<DockerOutput> {
    const refused = this.refusal(args);
    if (refused !== null) {
      return Promise.reject(refused);
    }
    return new Promise((resolve, reject) => {
      execFile(
        "docker",
        [...args],
        {
          env: this.environment,
          timeout: options.timeoutMs,
          maxBuffer: MAX_OUTPUT_BYTES,
          encoding: "utf8",
          ...(options.signal === undefined ? {} : { signal: options.signal }),
        },
        (error, stdout, stderr) => {
          if (error === null) {
            resolve({ stdout, stderr });
            return;
          }
          const detail =
            error.killed || error.name === "AbortError"
              ? "it was stopped (time limit or cancellation)"
              : stderr.trim().split("\n").slice(-3).join(" ") || error.message;
          reject(
            new DockerCommandFailed(commandText(args), detail, {
              stdout,
              stderr,
            }),
          );
        },
      );
    });
  }

  pipeToFolder(
    args: DockerArguments,
    folder: string,
    options: DockerRunOptions,
  ): Promise<void> {
    const refused = this.refusal(args);
    if (refused !== null) {
      return Promise.reject(refused);
    }
    return new Promise((resolve, reject) => {
      const source = spawn("docker", [...args], {
        env: this.environment,
        stdio: ["ignore", "pipe", "pipe"],
        timeout: options.timeoutMs,
      });
      const sink = spawn(
        "tar",
        [
          "-x",
          "-f",
          "-",
          "-C",
          folder,
          "--no-same-owner",
          "--no-same-permissions",
        ],
        { env: this.environment, stdio: ["pipe", "ignore", "pipe"] },
      );
      let errors = "";
      source.stderr.setEncoding("utf8").on("data", (chunk: string) => {
        errors += chunk;
      });
      sink.stderr.setEncoding("utf8").on("data", (chunk: string) => {
        errors += chunk;
      });
      source.stdout.pipe(sink.stdin);
      let pending = 2;
      let failed = false;
      const settle = (code: number | null, name: string) => {
        if (code !== 0 && !failed) {
          failed = true;
          reject(
            new DockerCommandFailed(
              commandText(args),
              `${name} ended with ${String(code)}: ${errors.trim()}`,
              {
                stdout: "",
                stderr: errors,
              },
            ),
          );
        }
        pending -= 1;
        if (pending === 0 && !failed) {
          resolve();
        }
      };
      source.on("error", reject);
      sink.on("error", reject);
      source.on("close", (code) => {
        settle(code, "docker cp");
      });
      sink.on("close", (code) => {
        settle(code, "tar");
      });
    });
  }
}
