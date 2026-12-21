import type { SettingsResponse } from "@lifeos/contracts";
import { useCallback, useState } from "react";
import { useSaveSettings, useSettings } from "../../data";

export type SettingKey = "themeId" | "styleId" | "language" | "drinksLayout";

const SETTING_NAMES: Readonly<Record<SettingKey, string>> = {
  themeId: "theme",
  styleId: "style",
  language: "language",
  drinksLayout: "layout of Drinks",
};

export interface SettingChoice<Key extends SettingKey> {
  readonly chosenId: SettingsResponse[Key];
  readonly saving: boolean;
  readonly failed: boolean;
  readonly choose: (id: SettingsResponse[Key]) => void;
}

export function useSettingChoice<Key extends SettingKey>(
  key: Key,
  initialId: SettingsResponse[Key],
): SettingChoice<Key> {
  const stored = useSettings().data?.[key];
  const save = useSaveSettings();
  const [chosenId, setChosenId] = useState<SettingsResponse[Key]>(initialId);
  const [reconciledWith, setReconciledWith] = useState<
    SettingsResponse[Key] | undefined
  >(undefined);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  if (stored !== undefined && stored !== reconciledWith && !saving) {
    setReconciledWith(stored);
    setChosenId(stored);
  }

  const choose = useCallback(
    (id: SettingsResponse[Key]): void => {
      const previous = chosenId;
      if (id === previous) {
        return;
      }
      setChosenId(id);
      setFailed(false);
      setSaving(true);
      save({ [key]: id })
        .then((saved) => {
          setReconciledWith(saved[key]);
          setChosenId(saved[key]);
        })
        .catch((reason: unknown) => {
          console.warn(`The ${SETTING_NAMES[key]} could not be saved`, reason);
          setChosenId(previous);
          setFailed(true);
        })
        .finally(() => {
          setSaving(false);
        });
    },
    [chosenId, save, key],
  );

  return { chosenId, saving, failed, choose };
}
