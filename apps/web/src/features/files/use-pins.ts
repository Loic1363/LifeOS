import type { FilesPin } from "@lifeos/contracts";
import { useQuickAccess, useQuickAccessActions } from "../../data";
import { messageOfFilesError } from "./files-messages";

export interface Pins {
  readonly pins: readonly FilesPin[];
  readonly pinnedPaths: ReadonlySet<string>;
  readonly pinFolder: (path: string) => void;
  readonly unpin: (pin: FilesPin) => void;
  readonly unpinFolder: (path: string) => void;
  readonly reorder: (pinIds: readonly number[]) => void;
}

export function usePins(report: (problem: string | null) => void): Pins {
  const quickAccess = useQuickAccess();
  const quick = useQuickAccessActions();
  const pins = quickAccess.data?.pins ?? [];

  const changing = (change: () => Promise<unknown>): void => {
    report(null);
    change().catch((error: unknown) => {
      report(messageOfFilesError(error));
    });
  };

  const unpin = (pin: FilesPin): void => {
    changing(() => quick.unpin(pin.id));
  };

  return {
    pins,
    pinnedPaths: new Set(pins.map((pin) => pin.path)),
    unpin,
    pinFolder: (path) => {
      changing(() => quick.pin(path));
    },
    unpinFolder: (path) => {
      const pin = pins.find((each) => each.path === path);
      if (pin !== undefined) {
        unpin(pin);
      }
    },
    reorder: (pinIds) => {
      changing(() => quick.reorder(pinIds));
    },
  };
}
