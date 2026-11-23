import type { FilesEntry } from "@lifeos/contracts";
import { useState } from "react";
import type { FileActions } from "../../data";
import { messageOfFilesError } from "./files-messages";

export type EditedName =
  | { readonly kind: "new-folder" }
  | { readonly kind: "rename"; readonly entry: FilesEntry };

export interface NameEditing {
  readonly edited: EditedName | null;
  readonly error: string | null;
  readonly saving: boolean;
  readonly startRename: (entry: FilesEntry) => void;
  readonly startNewFolder: () => void;
  readonly submit: (name: string) => void;
  readonly cancel: () => void;
}

export function useNameEditing(
  actions: Pick<FileActions, "createFolder" | "rename">,
  folder: string,
  onSaved: () => void,
): NameEditing {
  const [edited, setEdited] = useState<EditedName | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const start = (next: EditedName): void => {
    setError(null);
    setEdited(next);
  };

  return {
    edited,
    error,
    saving,
    startRename: (entry) => {
      start({ kind: "rename", entry });
    },
    startNewFolder: () => {
      start({ kind: "new-folder" });
    },
    cancel: () => {
      setEdited(null);
      setError(null);
    },
    submit: (name) => {
      if (edited === null) {
        return;
      }
      setSaving(true);
      const save =
        edited.kind === "new-folder"
          ? actions.createFolder(folder, name)
          : actions.rename(edited.entry.path, name);
      save
        .then(() => {
          setEdited(null);
          onSaved();
        })
        .catch((failure: unknown) => {
          setError(messageOfFilesError(failure));
        })
        .finally(() => {
          setSaving(false);
        });
    },
  };
}
