import type { CalendarDateText, DayResponse } from "@lifeos/contracts";
import { useCallback, useMemo, useState } from "react";
import { fieldIssuesOf, isValidationError, useSaveDay } from "../../data";
import { AUTOSAVE_DELAY_MILLISECONDS } from "../autosave/autosave";
import { useAutosave } from "../autosave/use-autosave";
import { draftOf, toSentDay, type DayDraft, type SentDay } from "./day-draft";
import { toFieldErrors, type FieldErrors } from "./field-errors";
import { useWording } from "../../ui";

interface DaySave extends SentDay {
  readonly date: CalendarDateText;
}

export type SaveStatus = "idle" | "saving" | "saved" | "failed";

export interface DayEntry {
  readonly date: CalendarDateText | undefined;
  readonly draft: DayDraft | undefined;
  readonly status: SaveStatus;
  readonly canRetry: boolean;
  readonly fieldErrors: FieldErrors;
  readonly edit: (change: (draft: DayDraft) => DayDraft) => void;
  readonly retry: () => void;
  readonly flush: () => void;
}

export interface DayEntryOptions {
  readonly delayMilliseconds?: number;
}

const NO_FIELD_ERRORS: FieldErrors = {};

export function useDayEntry(
  day: DayResponse | undefined,
  { delayMilliseconds = AUTOSAVE_DELAY_MILLISECONDS }: DayEntryOptions = {},
): DayEntry {
  const wording = useWording();
  const saveDay = useSaveDay();
  const sendDay = useCallback(
    (payload: DaySave) => saveDay(payload.date, payload.input),
    [saveDay],
  );
  const [autosave, saveState] = useAutosave(sendDay, delayMilliseconds);
  const [drafts, setDrafts] = useState<ReadonlyMap<CalendarDateText, DayDraft>>(
    () => new Map(),
  );

  const date = day?.date;
  const draft = useMemo(
    () =>
      day === undefined
        ? undefined
        : (drafts.get(day.date) ?? draftOf(day, wording)),
    [day, drafts, wording],
  );

  const edit = useCallback(
    (change: (current: DayDraft) => DayDraft): void => {
      if (day === undefined || draft === undefined) {
        return;
      }
      const edited = change(draft);
      setDrafts((current) => new Map(current).set(day.date, edited));
      autosave.change(day.date, {
        date: day.date,
        ...toSentDay(edited),
      });
    },
    [autosave, day, draft],
  );

  const retry = useCallback((): void => {
    void autosave.retry();
  }, [autosave]);

  const flush = useCallback((): void => {
    void autosave.flush();
  }, [autosave]);

  const failures = [...saveState.failures.values()];
  const failureOfDay =
    date === undefined ? undefined : saveState.failures.get(date);

  return {
    date,
    draft,
    status: saveState.status,
    canRetry: failures.some((failure) => !isValidationError(failure.error)),
    fieldErrors:
      failureOfDay === undefined
        ? NO_FIELD_ERRORS
        : toFieldErrors(
            fieldIssuesOf(failureOfDay.error),
            failureOfDay.payload.lineKeys,
            failureOfDay.payload.outingKeys,
            wording,
          ),
    edit,
    retry,
    flush,
  };
}
