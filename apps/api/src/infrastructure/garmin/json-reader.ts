export type JsonObject = Readonly<Record<string, unknown>>;

export function asObject(value: unknown): JsonObject | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

export function readPath(object: JsonObject, path: readonly string[]): unknown {
  let current: unknown = object;
  for (const key of path) {
    const level = asObject(current);
    if (level === null) {
      return undefined;
    }
    current = level[key];
  }
  return current;
}

export function readNumber(
  object: JsonObject,
  ...path: readonly string[]
): number | null {
  const value = readPath(object, path);
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function readString(
  object: JsonObject,
  ...path: readonly string[]
): string | null {
  const value = readPath(object, path);
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

export function objectsOf(value: unknown): readonly JsonObject[] {
  return Array.isArray(value)
    ? value.flatMap((item) => {
        const object = asObject(item);
        return object === null ? [] : [object];
      })
    : [];
}
