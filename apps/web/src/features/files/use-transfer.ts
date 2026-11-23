import { useState } from "react";
import type { FileActions } from "../../data";
import type { TransferMode } from "./DestinationPanel";
import { messageOfFilesError } from "./files-messages";

export interface Transfer {
  readonly mode: TransferMode;
  readonly paths: readonly string[];
}

export interface TransferChoice {
  readonly transfer: Transfer | null;
  readonly error: string | null;
  readonly moving: boolean;
  readonly start: (mode: TransferMode, paths: readonly string[]) => void;
  readonly confirm: (destination: string) => void;
  readonly close: () => void;
}

export function useTransfer(
  actions: Pick<FileActions, "move" | "copy">,
  onDone: () => void,
): TransferChoice {
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);

  return {
    transfer,
    error,
    moving,
    start: (mode, paths) => {
      setError(null);
      setTransfer({ mode, paths });
    },
    close: () => {
      setTransfer(null);
    },
    confirm: (destination) => {
      if (transfer === null) {
        return;
      }
      setMoving(true);
      const sent =
        transfer.mode === "move"
          ? actions.move(transfer.paths, destination)
          : actions.copy(transfer.paths, destination);
      sent
        .then(() => {
          setTransfer(null);
          onDone();
        })
        .catch((failure: unknown) => {
          setError(messageOfFilesError(failure));
        })
        .finally(() => {
          setMoving(false);
        });
    },
  };
}
