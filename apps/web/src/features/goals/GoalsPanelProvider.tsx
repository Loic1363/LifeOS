import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { GoalsPanel } from "./GoalsPanel";
import { useGoalsEntry } from "./use-goals-entry";

export type OpenGoals = () => void;

const GoalsPanelContext = createContext<OpenGoals | null>(null);

export interface GoalsPanelProviderProps {
  autosaveDelayMilliseconds?: number;
  children: ReactNode;
}

export function GoalsPanelProvider({
  autosaveDelayMilliseconds,
  children,
}: GoalsPanelProviderProps): ReactElement {
  const [open, setOpen] = useState(false);
  const entry = useGoalsEntry(
    autosaveDelayMilliseconds === undefined
      ? {}
      : { delayMilliseconds: autosaveDelayMilliseconds },
  );
  const { flush } = entry;

  const openGoals = useCallback((): void => {
    setOpen(true);
  }, []);

  const closeGoals = useCallback((): void => {
    flush();
    setOpen(false);
  }, [flush]);

  return (
    <GoalsPanelContext.Provider value={openGoals}>
      {children}
      <GoalsPanel open={open} entry={entry} onClose={closeGoals} />
    </GoalsPanelContext.Provider>
  );
}

export function useOpenGoals(): OpenGoals {
  const openGoals = useContext(GoalsPanelContext);
  if (openGoals === null) {
    throw new Error("The goals panel is only available inside its provider");
  }
  return openGoals;
}
