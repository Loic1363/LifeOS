import { useEffect, useMemo, useState } from "react";
import { Autosave, idleAutosaveState, type AutosaveState } from "./autosave";

export function useAutosave<Payload>(
  save: (payload: Payload) => Promise<unknown>,
  delayMilliseconds: number,
): [Autosave<Payload>, AutosaveState<Payload>] {
  const [state, setState] = useState<AutosaveState<Payload>>(idleAutosaveState);
  const autosave = useMemo(
    () =>
      new Autosave<Payload>({ delayMilliseconds, save, onChange: setState }),
    [delayMilliseconds, save],
  );

  useEffect(() => {
    const flushWhenHidden = (): void => {
      if (document.visibilityState === "hidden") {
        void autosave.flush();
      }
    };
    const flushOnLeave = (): void => {
      void autosave.flush();
    };
    document.addEventListener("visibilitychange", flushWhenHidden);
    window.addEventListener("pagehide", flushOnLeave);
    return () => {
      document.removeEventListener("visibilitychange", flushWhenHidden);
      window.removeEventListener("pagehide", flushOnLeave);
      void autosave.flush();
      autosave.dispose();
    };
  }, [autosave]);

  return [autosave, state];
}
