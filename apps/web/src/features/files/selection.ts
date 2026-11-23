export interface Selection {
  readonly paths: ReadonlySet<string>;
  readonly anchor: string | null;
  readonly focus: string | null;
}

export const NO_SELECTION: Selection = {
  paths: new Set(),
  anchor: null,
  focus: null,
};

export function selectOnly(path: string): Selection {
  return { paths: new Set([path]), anchor: path, focus: path };
}

export function toggled(selection: Selection, path: string): Selection {
  const paths = new Set(selection.paths);
  if (!paths.delete(path)) {
    paths.add(path);
  }
  return { paths, anchor: path, focus: path };
}

function between(
  order: readonly string[],
  from: string,
  to: string,
): readonly string[] {
  const start = order.indexOf(from);
  const end = order.indexOf(to);
  if (start === -1 || end === -1) {
    return [to];
  }
  return order.slice(Math.min(start, end), Math.max(start, end) + 1);
}

export function extendedTo(
  selection: Selection,
  order: readonly string[],
  path: string,
): Selection {
  const anchor = selection.anchor ?? path;
  return { paths: new Set(between(order, anchor, path)), anchor, focus: path };
}

export function allSelected(order: readonly string[]): Selection {
  return {
    paths: new Set(order),
    anchor: order[0] ?? null,
    focus: order.at(-1) ?? null,
  };
}

export function focusedOn(selection: Selection, path: string): Selection {
  return { paths: selection.paths, anchor: path, focus: path };
}

export function focusMoved(
  selection: Selection,
  order: readonly string[],
  step: number,
  extend: boolean,
): Selection {
  if (order.length === 0) {
    return NO_SELECTION;
  }
  const current =
    selection.focus === null ? -1 : order.indexOf(selection.focus);
  const start = current === -1 ? (step > 0 ? -1 : order.length) : current;
  const index = Math.min(order.length - 1, Math.max(0, start + step));
  const path = order[index] ?? "";
  return extend
    ? extendedTo(selection, order, path)
    : focusedOn(selection, path);
}

export function focusedAt(
  selection: Selection,
  order: readonly string[],
  edge: "first" | "last",
  extend: boolean,
): Selection {
  const path = edge === "first" ? order[0] : order.at(-1);
  if (path === undefined) {
    return NO_SELECTION;
  }
  return extend
    ? extendedTo(selection, order, path)
    : focusedOn(selection, path);
}

export function withoutPaths(selection: Selection): Selection {
  return selection.paths.size === 0
    ? selection
    : { ...selection, paths: new Set() };
}

export function isAllSelected(
  selection: Selection,
  order: readonly string[],
): boolean {
  return order.length > 0 && order.every((path) => selection.paths.has(path));
}

export function withinOrder(
  selection: Selection,
  order: readonly string[],
): Selection {
  const known = new Set(order);
  const paths = new Set([...selection.paths].filter((path) => known.has(path)));
  const kept = (path: string | null): string | null =>
    path !== null && known.has(path) ? path : null;
  if (
    paths.size === selection.paths.size &&
    kept(selection.anchor) === selection.anchor &&
    kept(selection.focus) === selection.focus
  ) {
    return selection;
  }
  return {
    paths,
    anchor: kept(selection.anchor),
    focus: kept(selection.focus),
  };
}
