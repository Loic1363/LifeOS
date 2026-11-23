export interface TreeNode {
  readonly id: string;
  readonly label: string;
  readonly expandable: boolean;
  readonly expanded: boolean;
  readonly children: readonly TreeNode[];
}

export interface TreeRow {
  readonly node: TreeNode;
  readonly level: number;
  readonly parentId: string | null;
}

export type TreeStep =
  | { readonly kind: "focus"; readonly id: string }
  | { readonly kind: "toggle"; readonly id: string; readonly expanded: boolean }
  | { readonly kind: "open"; readonly id: string }
  | null;

export function visibleRows(
  nodes: readonly TreeNode[],
  level = 1,
  parentId: string | null = null,
): readonly TreeRow[] {
  return nodes.flatMap((node) => [
    { node, level, parentId },
    ...(node.expanded ? visibleRows(node.children, level + 1, node.id) : []),
  ]);
}

function focusOn(row: TreeRow | undefined): TreeStep {
  return row === undefined ? null : { kind: "focus", id: row.node.id };
}

export function stepOfKey(
  key: string,
  rows: readonly TreeRow[],
  focusedId: string | null,
): TreeStep {
  const index = rows.findIndex((row) => row.node.id === focusedId);
  const row = rows[index];
  if (key === "Home") {
    return focusOn(rows[0]);
  }
  if (key === "End") {
    return focusOn(rows.at(-1));
  }
  if (key === "ArrowDown") {
    return focusOn(rows[index + 1] ?? (index === -1 ? rows[0] : undefined));
  }
  if (key === "ArrowUp") {
    return index <= 0 ? null : focusOn(rows[index - 1]);
  }
  if (row === undefined) {
    return null;
  }
  if (key === "Enter" || key === " ") {
    return { kind: "open", id: row.node.id };
  }
  if (key === "ArrowRight" && row.node.expandable) {
    return row.node.expanded
      ? focusOn(
          rows[index + 1]?.parentId === row.node.id
            ? rows[index + 1]
            : undefined,
        )
      : { kind: "toggle", id: row.node.id, expanded: true };
  }
  if (key === "ArrowLeft") {
    return row.node.expandable && row.node.expanded
      ? { kind: "toggle", id: row.node.id, expanded: false }
      : row.parentId === null
        ? null
        : { kind: "focus", id: row.parentId };
  }
  return null;
}
