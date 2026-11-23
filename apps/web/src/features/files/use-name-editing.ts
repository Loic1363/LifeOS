import type { FilesEntry } from "@lifeos/contracts";
import { useRef, useState } from "react";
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
  onRefusedAfterLeaving: (message: string) => void,
): NameEditing {
  const [edited, setEdited] = useState<EditedName | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const current = useRef<EditedName | null>(null);

  const show = (next: EditedName | null): void => {
    current.current = next;
    setError(null);
    setEdited(next);
  };

  return {
    edited,
    error,
    saving,
    startRename: (entry) => {
      show({ kind: "rename", entry });
    },
    startNewFolder: () => {
      show({ kind: "new-folder" });
    },
    cancel: () => {
      show(null);
    },
    submit: (name) => {
      if (edited === null) {
        return;
      }
      const submitted = edited;
      setSaving(true);
      const save =
        submitted.kind === "new-folder"
          ? actions.createFolder(folder, name)
          : actions.rename(submitted.entry.path, name);
      save
        .then(() => {
          if (current.current === submitted) {
            show(null);
          }
          onSaved();
        })
        .catch((failure: unknown) => {
          const message = messageOfFilesError(failure);
          if (current.current === submitted) {
            setError(message);
          } else {
            onRefusedAfterLeaving(message);
          }
        })
        .finally(() => {
          setSaving(false);
        });
    },
  };
}
