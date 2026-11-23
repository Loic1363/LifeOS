import type { FilesSubfolder } from "@lifeos/contracts";
import type { TreeNode } from "../../ui";
import { ancestorsOf, ROOT_LABEL } from "./files-location";

export type ExpandedFolders = ReadonlySet<string>;

export type LoadedSubfolders = ReadonlyMap<string, readonly FilesSubfolder[]>;

export const ROOT_FOLDER = "";

export const ONLY_THE_ROOT: ExpandedFolders = new Set([ROOT_FOLDER]);

export function expandedToShow(
  expanded: ExpandedFolders,
  path: string,
): ExpandedFolders {
  const missing = ancestorsOf(path).filter((folder) => !expanded.has(folder));
  return missing.length === 0 ? expanded : new Set([...expanded, ...missing]);
}

export function expandedAfterToggle(
  expanded: ExpandedFolders,
  path: string,
  open: boolean,
): ExpandedFolders {
  const next = new Set(expanded);
  if (open) {
    next.add(path);
  } else {
    next.delete(path);
  }
  return next;
}

function nodeOf(
  folder: FilesSubfolder,
  expanded: ExpandedFolders,
  loaded: LoadedSubfolders,
): TreeNode {
  const children = loaded.get(folder.path);
  return {
    id: folder.path,
    label: folder.name,
    expandable: children === undefined || children.length > 0,
    expanded: expanded.has(folder.path) && (children?.length ?? 0) > 0,
    children: expanded.has(folder.path)
      ? (children ?? []).map((child) => nodeOf(child, expanded, loaded))
      : [],
  };
}

export function treeOf(
  expanded: ExpandedFolders,
  loaded: LoadedSubfolders,
): readonly TreeNode[] {
  return [nodeOf({ name: ROOT_LABEL, path: ROOT_FOLDER }, expanded, loaded)];
}
