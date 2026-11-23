export interface SemanticVersion {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly preRelease: readonly string[];
}

const VERSION =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?$/;
const NUMERIC = /^\d+$/;

export function parseVersion(text: string): SemanticVersion | null {
  const match = VERSION.exec(text.trim());
  if (match === null) {
    return null;
  }
  const [, major = "", minor = "", patch = "", preRelease] = match;
  return {
    major: Number(major),
    minor: Number(minor),
    patch: Number(patch),
    preRelease: preRelease === undefined ? [] : preRelease.split("."),
  };
}

export function formatVersion(version: SemanticVersion): string {
  const core = `${String(version.major)}.${String(version.minor)}.${String(version.patch)}`;
  return version.preRelease.length === 0
    ? core
    : `${core}-${version.preRelease.join(".")}`;
}

export function isPreRelease(version: SemanticVersion): boolean {
  return version.preRelease.length > 0;
}

function compareIdentifiers(left: string, right: string): number {
  const leftNumeric = NUMERIC.test(left);
  const rightNumeric = NUMERIC.test(right);
  if (leftNumeric && rightNumeric) {
    return Number(left) - Number(right);
  }
  if (leftNumeric !== rightNumeric) {
    return leftNumeric ? -1 : 1;
  }
  return left < right ? -1 : left > right ? 1 : 0;
}

function comparePreRelease(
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

export function compareVersions(
  left: SemanticVersion,
  right: SemanticVersion,
): number {
  return (
    left.major - right.major ||
    left.minor - right.minor ||
    left.patch - right.patch ||
    comparePreRelease(left.preRelease, right.preRelease)
  );
}
