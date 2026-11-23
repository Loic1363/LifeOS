import type { FilesEntry } from "@lifeos/contracts";
import { canPasteInto, type FilesClipboard } from "./clipboard";
import { isFolder } from "./file-kinds";

export interface ActionContext {
  readonly inTrash: boolean;
  readonly searching: boolean;
  readonly folder: string;
  readonly targets: readonly FilesEntry[];
  readonly clipboard: FilesClipboard | null;
}

export interface AvailableActions {
  readonly newFolder: boolean;
  readonly upload: boolean;
  readonly cut: boolean;
  readonly copy: boolean;
  readonly paste: boolean;
  readonly rename: boolean;
  readonly remove: boolean;
  readonly download: boolean;
}

export function availableActions(context: ActionContext): AvailableActions {
  const inFolder = !context.inTrash && !context.searching;
  const some = !context.inTrash && context.targets.length > 0;
  const [only] = context.targets;
  const single =
    !context.inTrash && context.targets.length === 1 ? only : undefined;
  return {
    newFolder: inFolder,
    upload: inFolder,
    cut: some,
    copy: some,
    paste: inFolder && canPasteInto(context.clipboard, context.folder),
    rename: single !== undefined,
    remove: some,
    download: single !== undefined && !isFolder(single),
  };
}
