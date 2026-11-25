import { z } from "zod";

export const SEMANTIC_VERSION_MAX_LENGTH = 64;

export const SEMANTIC_VERSION_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export const FIRST_VERSION_WITH_UPDATER = "0.2.0";

export interface SemanticVersion {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease: readonly string[];
}

export const semanticVersionSchema = z
  .string()
  .max(SEMANTIC_VERSION_MAX_LENGTH)
  .regex(SEMANTIC_VERSION_PATTERN);

export function parseSemanticVersion(text: string): SemanticVersion | null {
  if (text.length > SEMANTIC_VERSION_MAX_LENGTH) {
    return null;
  }
  const match = SEMANTIC_VERSION_PATTERN.exec(text);
  if (match === null) {
    return null;
  }
  const [, major, minor, patch, prerelease] = match;
  return {
    major: Number(major),
    minor: Number(minor),
    patch: Number(patch),
    prerelease: prerelease === undefined ? [] : prerelease.split("."),
  };
}

function isNumeric(identifier: string): boolean {
  return /^\d+$/.test(identifier);
}

function compareIdentifiers(left: string, right: string): number {
  const leftNumeric = isNumeric(left);
  const rightNumeric = isNumeric(right);
  if (leftNumeric && rightNumeric) {
    return Number(left) - Number(right);
  }
  if (leftNumeric !== rightNumeric) {
    return leftNumeric ? -1 : 1;
  }
  return left < right ? -1 : left > right ? 1 : 0;
}

function comparePrereleases(
  left: readonly string[],
  right: readonly string[],
): number {
  if (left.length === 0 || right.length === 0) {
    return right.length - left.length;
  }
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    const difference = compareIdentifiers(
      left[index] ?? "",
      right[index] ?? "",
    );
    if (difference !== 0) {
      return difference;
    }
  }
  return left.length - right.length;
}

export function compareSemanticVersions(
  left: SemanticVersion,
  right: SemanticVersion,
): number {
  return (
    left.major - right.major ||
    left.minor - right.minor ||
    left.patch - right.patch ||
    comparePrereleases(left.prerelease, right.prerelease)
  );
}

function versionOrThrow(text: string): SemanticVersion {
  const parsed = parseSemanticVersion(text);
  if (parsed === null) {
    throw new Error(`"${text}" is not a semantic version`);
  }
  return parsed;
}

export function compareVersionTexts(left: string, right: string): number {
  return Math.sign(
    compareSemanticVersions(versionOrThrow(left), versionOrThrow(right)),
  );
}

export function isPrereleaseVersion(text: string): boolean {
  return versionOrThrow(text).prerelease.length > 0;
}

const LOWEST_VERSION_WITH_UPDATER = `${FIRST_VERSION_WITH_UPDATER}-0`;

export function hasUpdater(version: string): boolean {
  return compareVersionTexts(version, LOWEST_VERSION_WITH_UPDATER) >= 0;
}
