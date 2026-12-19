import { useCallback, useMemo, useState } from "react";
import {
  fieldIssuesOf,
  isValidationError,
  useGoals,
  useSaveGoals,
} from "../../data";
import {
  AUTOSAVE_DELAY_MILLISECONDS,
  type AutosaveStatus,
} from "../autosave/autosave";
import { useAutosave } from "../autosave/use-autosave";
import {
  draftOfGoals,
  heldBackErrors,
  toGoalErrors,
  toGoalsInput,
  type GoalErrors,
  type GoalField,
  type GoalsDraft,
} from "./goals-draft";
import { useWording } from "../../ui";

export interface GoalsEntry {
  readonly draft: GoalsDraft | undefined;
  readonly status: AutosaveStatus;
  readonly canRetry: boolean;
  readonly errors: GoalErrors;
  readonly edit: (field: GoalField, text: string) => void;
  readonly retry: () => void;
  readonly flush: () => void;
}

export interface GoalsEntryOptions {
  readonly delayMilliseconds?: number;
}

const GOALS_KEY = "goals";

export function useGoalsEntry({
  delayMilliseconds = AUTOSAVE_DELAY_MILLISECONDS,
}: GoalsEntryOptions = {}): GoalsEntry {
  const wording = useWording();
  const goals = useGoals().data;
  const [autosave, saveState] = useAutosave(useSaveGoals(), delayMilliseconds);
  const [edited, setEdited] = useState<GoalsDraft | null>(null);

  const draft = useMemo(
    () =>
      edited ??
      (goals === undefined ? undefined : draftOfGoals(goals, wording)),
    [edited, goals, wording],
  );

  const edit = useCallback(
    (field: GoalField, text: string): void => {
      if (draft === undefined) {
        return;
      }
      const next = { ...draft, [field]: text };
      setEdited(next);
      if (Object.keys(heldBackErrors(next, wording)).length === 0) {
        autosave.change(GOALS_KEY, toGoalsInput(next));
      }
    },
    [autosave, draft, wording],
  );

  const retry = useCallback((): void => {
    void autosave.retry();
  }, [autosave]);

  const flush = useCallback((): void => {
    void autosave.flush();
  }, [autosave]);

  const failure = saveState.failures.get(GOALS_KEY);

  return {
    draft,
    status: saveState.status,
    canRetry: failure !== undefined && !isValidationError(failure.error),
    errors: {
      ...(failure === undefined
        ? {}
        : toGoalErrors(fieldIssuesOf(failure.error), wording)),
      ...(draft === undefined ? {} : heldBackErrors(draft, wording)),
    },
    edit,
    retry,
    flush,
  };
}
