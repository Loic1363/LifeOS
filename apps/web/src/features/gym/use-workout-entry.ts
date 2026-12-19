import type {
  CalendarDateText,
  GymWorkout,
  GymWorkoutInput,
} from "@lifeos/contracts";
import { useCallback, useMemo, useRef, useState } from "react";
import { isValidationError, useGymActions } from "../../data";
import {
  AUTOSAVE_DELAY_MILLISECONDS,
  type AutosaveStatus,
} from "../autosave/autosave";
import { useAutosave } from "../autosave/use-autosave";
import {
  EMPTY_WORKOUT_DRAFT,
  draftOfWorkout,
  sentWorkout,
  type WorkoutDraft,
} from "./workout-draft";
import { useWording } from "../../ui";

export interface WorkoutEntry {
  readonly day: CalendarDateText;
  readonly draft: WorkoutDraft;
  readonly workoutId: number | null;
  readonly status: AutosaveStatus;
  readonly canRetry: boolean;
  readonly heldBack: string | null;
  readonly awaitsFirstSave: boolean;
  readonly invalidSets: ReadonlySet<string>;
  readonly load: (draft: WorkoutDraft) => void;
  readonly edit: (change: (draft: WorkoutDraft) => WorkoutDraft) => void;
  readonly moveTo: (day: CalendarDateText) => void;
  readonly retry: () => void;
  readonly flush: () => void;
  readonly save: () => void;
  readonly remove: () => Promise<void>;
}

export interface WorkoutEntryOptions {
  readonly day: CalendarDateText;
  readonly workout?: GymWorkout | null;
  readonly delayMilliseconds?: number;
}

const SAVE_KEY = "workout";
const NO_INVALID_SETS: ReadonlySet<string> = new Set();

export function useWorkoutEntry({
  day: firstDay,
  workout = null,
  delayMilliseconds = AUTOSAVE_DELAY_MILLISECONDS,
}: WorkoutEntryOptions): WorkoutEntry {
  const wording = useWording();
  const actions = useGymActions();
  const [day, setDay] = useState(workout?.day ?? firstDay);
  const [draft, setDraft] = useState<WorkoutDraft>(() =>
    workout === null ? EMPTY_WORKOUT_DRAFT : draftOfWorkout(workout, wording),
  );
  const [edited, setEdited] = useState(false);
  const [awaitsFirstSave, setAwaitsFirstSave] = useState(false);
  const [workoutId, setWorkoutId] = useState<number | null>(
    workout?.id ?? null,
  );
  const storedId = useRef<number | null>(workout?.id ?? null);

  const send = useCallback(
    async (input: GymWorkoutInput): Promise<void> => {
      if (storedId.current === null) {
        const saved = await actions.addWorkout(input);
        storedId.current = saved.id;
        setWorkoutId(saved.id);
      } else {
        await actions.updateWorkout(storedId.current, input);
      }
    },
    [actions],
  );
  const [autosave, saveState] = useAutosave(send, delayMilliseconds);

  const schedule = useCallback(
    (next: WorkoutDraft, onDay: CalendarDateText): void => {
      const sent = sentWorkout(next, onDay, wording);
      if (sent.ok) {
        autosave.change(SAVE_KEY, sent.input);
      }
    },
    [autosave, wording],
  );

  const load = useCallback((loaded: WorkoutDraft): void => {
    setDraft(loaded);
    setAwaitsFirstSave(storedId.current === null);
  }, []);

  const edit = useCallback(
    (change: (current: WorkoutDraft) => WorkoutDraft): void => {
      const next = change(draft);
      setDraft(next);
      setEdited(true);
      setAwaitsFirstSave(false);
      schedule(next, day);
    },
    [day, draft, schedule],
  );

  const moveTo = useCallback(
    (target: CalendarDateText): void => {
      setDay(target);
      setEdited(true);
      setAwaitsFirstSave(false);
      schedule(draft, target);
    },
    [draft, schedule],
  );

  const retry = useCallback((): void => {
    void autosave.retry();
  }, [autosave]);

  const flush = useCallback((): void => {
    void autosave.flush();
  }, [autosave]);

  const save = useCallback((): void => {
    if (awaitsFirstSave) {
      setAwaitsFirstSave(false);
      schedule(draft, day);
    }
    void autosave.flush();
  }, [autosave, awaitsFirstSave, day, draft, schedule]);

  const remove = useCallback(async (): Promise<void> => {
    await autosave.flush();
    if (storedId.current !== null) {
      await actions.removeWorkout(storedId.current);
      storedId.current = null;
      setWorkoutId(null);
    }
  }, [actions, autosave]);

  const sent = useMemo(
    () => sentWorkout(draft, day, wording),
    [day, draft, wording],
  );
  const failures = [...saveState.failures.values()];

  return {
    day,
    draft,
    workoutId,
    status: saveState.status,
    canRetry: failures.some((failure) => !isValidationError(failure.error)),
    heldBack: edited && !sent.ok ? sent.reason : null,
    awaitsFirstSave,
    invalidSets: edited && !sent.ok ? sent.invalidSets : NO_INVALID_SETS,
    load,
    edit,
    moveTo,
    retry,
    flush,
    save,
    remove,
  };
}
