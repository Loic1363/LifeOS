import type { SettingsInput } from "@lifeos/contracts";
import { useCallback, useState } from "react";
import { useSaveSettings, useSettings } from "../../data";

export type SettingKey = "themeId" | "styleId";

const SETTING_NAMES: Readonly<Record<SettingKey, string>> = {
  themeId: "theme",
  styleId: "style",
};

export interface SettingChoice {
  readonly chosenId: string;
  readonly saving: boolean;
  readonly error: string | null;
  readonly choose: (id: string) => void;
}

function changeOf(key: SettingKey, id: string): SettingsInput {
  return key === "themeId" ? { themeId: id } : { styleId: id };
}

export function useSettingChoice(
  key: SettingKey,
  initialId: string,
  failure: string,
): SettingChoice {
  const stored = useSettings().data?.[key];
  const save = useSaveSettings();
  const [chosenId, setChosenId] = useState(initialId);
  const [reconciledWith, setReconciledWith] = useState<string | undefined>(
    undefined,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (stored !== undefined && stored !== reconciledWith && !saving) {
    setReconciledWith(stored);
    setChosenId(stored);
  }

  const choose = useCallback(
    (id: string): void => {
      const previous = chosenId;
      if (id === previous) {
        return;
      }
      setChosenId(id);
      setError(null);
      setSaving(true);
      save(changeOf(key, id))
        .then((saved) => {
          setReconciledWith(saved[key]);
          setChosenId(saved[key]);
        })
        .catch((reason: unknown) => {
          console.warn(`The ${SETTING_NAMES[key]} could not be saved`, reason);
          setChosenId(previous);
          setError(failure);
        })
        .finally(() => {
          setSaving(false);
        });
    },
    [chosenId, save, key, failure],
  );

  return { chosenId, saving, error, choose };
}
