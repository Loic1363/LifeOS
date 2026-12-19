const QUOTED =
  /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;

export function quotedTexts(source: string): readonly string[] {
  return [...source.matchAll(QUOTED)].map(
    ([, double, single, template]) => double ?? single ?? template ?? "",
  );
}

export function leavesOf(
  catalogue: unknown,
  path = "",
): ReadonlyMap<string, unknown> {
  if (typeof catalogue !== "object" || catalogue === null) {
    return new Map([[path, catalogue]]);
  }
  return new Map(
    Object.entries(catalogue).flatMap(([key, value]) => [
      ...leavesOf(value, path === "" ? key : `${path}.${key}`),
    ]),
  );
}
