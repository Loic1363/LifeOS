import type { ProfileInput, ProfileResponse } from "@lifeos/contracts";
import { useCallback, useMemo, useState } from "react";
import {
  brusselsMoment,
  fieldIssuesOf,
  isValidationError,
  useProfile,
  useSaveProfile,
} from "../../data";
import {
  AUTOSAVE_DELAY_MILLISECONDS,
  type AutosaveStatus,
} from "../autosave/autosave";
import { useAutosave } from "../autosave/use-autosave";
import {
  draftOfProfile,
  heldBackErrors,
  toProfileErrors,
  toProfileInput,
  type ProfileDraft,
  type ProfileErrors,
  type ProfileField,
} from "./profile-draft";
import { useWording } from "../../ui";

export interface ProfileEntry {
  readonly profile: ProfileResponse | undefined;
  readonly draft: ProfileDraft | undefined;
  readonly status: AutosaveStatus;
  readonly canRetry: boolean;
  readonly errors: ProfileErrors;
  readonly edit: (field: ProfileField, text: string) => void;
  readonly retry: () => void;
  readonly flush: () => void;
}

export interface ProfileEntryOptions {
  readonly delayMilliseconds?: number;
  readonly now?: () => Date;
}

const PROFILE_KEY = "profile";

const currentInstant = (): Date => new Date();

export function useProfileEntry({
  delayMilliseconds = AUTOSAVE_DELAY_MILLISECONDS,
  now = currentInstant,
}: ProfileEntryOptions = {}): ProfileEntry {
  const wording = useWording();
  const profile = useProfile().data;
  const [autosave, saveState] = useAutosave<ProfileInput>(
    useSaveProfile(),
    delayMilliseconds,
  );
  const [edited, setEdited] = useState<ProfileDraft | null>(null);

  const draft = useMemo(
    () =>
      edited ?? (profile === undefined ? undefined : draftOfProfile(profile)),
    [edited, profile],
  );

  const edit = useCallback(
    (field: ProfileField, text: string): void => {
      if (draft === undefined) {
        return;
      }
      const next = { ...draft, [field]: text };
      setEdited(next);
      const today = brusselsMoment(now()).date;
      if (Object.keys(heldBackErrors(next, today, wording)).length === 0) {
        autosave.change(PROFILE_KEY, toProfileInput(next));
      }
    },
    [autosave, draft, now, wording],
  );

  const retry = useCallback((): void => {
    void autosave.retry();
  }, [autosave]);

  const flush = useCallback((): void => {
    void autosave.flush();
  }, [autosave]);

  const failure = saveState.failures.get(PROFILE_KEY);

  return {
    profile,
    draft,
    status: saveState.status,
    canRetry: failure !== undefined && !isValidationError(failure.error),
    errors: {
      ...(failure === undefined
        ? {}
        : toProfileErrors(fieldIssuesOf(failure.error), wording)),
      ...(draft === undefined
        ? {}
        : heldBackErrors(draft, brusselsMoment(now()).date, wording)),
    },
    edit,
    retry,
    flush,
  };
}
