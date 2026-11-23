import nodePath from "node:path";
import {
  DEFAULT_FILES_LIMITS,
  type FilesLimits,
} from "../../application/files/files-limits.js";
import {
  readTrustedProxies,
  type TrustedProxies,
} from "../../domain/files/client-device.js";
import { staysInside } from "../../domain/files/relative-path.js";
import {
  DEFAULT_CALL_LIMIT_MS,
  DEFAULT_UNREACHABLE_WINDOW_MS,
} from "../../infrastructure/files/node-file-store.js";
import { REPOSITORY_ROOT } from "./milestones-configuration.js";

export interface FilesConfiguration {
  readonly root: string | null;
  readonly fault: string | null;
  readonly cachePath: string;
  readonly cacheMaxBytes: number;
  readonly callLimitMs: number;
  readonly unreachableWindowMs: number;
  readonly limits: FilesLimits;
  readonly trustedProxies: TrustedProxies;
}

export const FILES_CONFIGURATION = Symbol("FilesConfiguration");

export const FILES_ROOT_VARIABLE = "FILES_ROOT";
export const FILES_CACHE_PATH_VARIABLE = "FILES_CACHE_PATH";
export const FILES_CACHE_MAX_MB_VARIABLE = "FILES_CACHE_MAX_MB";
export const TRUSTED_PROXY_VARIABLE = "TRUSTED_PROXY";

export const DEFAULT_FILES_CACHE_PATH = ".cache/files-thumbnails";
export const DEFAULT_FILES_CACHE_MAX_MB = 500;

export const RELATIVE_ROOT_FAULT = `${FILES_ROOT_VARIABLE} must be an absolute path`;
export const CACHE_INSIDE_ROOT_FAULT = `${FILES_CACHE_PATH_VARIABLE} must not be inside ${FILES_ROOT_VARIABLE}`;

const BYTES_PER_MB = 1024 ** 2;

type NodePath = typeof nodePath;

type Environment = Readonly<Record<string, string | undefined>>;

function textOf(environment: Environment, name: string): string {
  return environment[name]?.trim() ?? "";
}

function cacheMaxBytesFrom(environment: Environment): number {
  const megabytes = Number(textOf(environment, FILES_CACHE_MAX_MB_VARIABLE));
  return (
    (Number.isFinite(megabytes) && megabytes > 0
      ? megabytes
      : DEFAULT_FILES_CACHE_MAX_MB) * BYTES_PER_MB
  );
}

function trustedProxiesFrom(environment: Environment): TrustedProxies {
  const reading = readTrustedProxies(
    textOf(environment, TRUSTED_PROXY_VARIABLE),
  );
  if (!reading.ok) {
    throw new Error(
      `${TRUSTED_PROXY_VARIABLE} must list IP addresses separated by commas; "${reading.entry}" is not one`,
    );
  }
  return reading.value;
}

function rootFaultOf(
  root: string,
  cachePath: string,
  path: NodePath,
): string | null {
  if (!path.isAbsolute(root)) {
    return RELATIVE_ROOT_FAULT;
  }
  return staysInside(root, cachePath, path) ? CACHE_INSIDE_ROOT_FAULT : null;
}

export function loadFilesConfiguration(
  environment: Environment,
  repositoryRoot: string = REPOSITORY_ROOT,
  path: NodePath = nodePath,
): FilesConfiguration {
  const root = textOf(environment, FILES_ROOT_VARIABLE);
  const cachePath = path.resolve(
    repositoryRoot,
    textOf(environment, FILES_CACHE_PATH_VARIABLE) || DEFAULT_FILES_CACHE_PATH,
  );
  const fault = root === "" ? null : rootFaultOf(root, cachePath, path);
  return {
    root: root === "" || fault !== null ? null : root,
    fault,
    cachePath,
    cacheMaxBytes: cacheMaxBytesFrom(environment),
    callLimitMs: DEFAULT_CALL_LIMIT_MS,
    unreachableWindowMs: DEFAULT_UNREACHABLE_WINDOW_MS,
    limits: DEFAULT_FILES_LIMITS,
    trustedProxies: trustedProxiesFrom(environment),
  };
}
